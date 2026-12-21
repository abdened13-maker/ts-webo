import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Send,
  ImagePlus,
  Trash2,
  X,
  Loader2,
  MessageSquare,
  Code2,
  Pin,
  PinOff,
  ChevronDown,
  ChevronUp,
  Users,
  Mic,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import type {
  ChatAuthor,
  ChatMessage,
  ChatReactionsMap,
  Profile,
  SiteSettings,
} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {supabase, uploadToStorageWithProgress} from '../../lib/supabase';
import {dispatchServerPush} from '../../lib/pushClient';
import {getRoleLabel, isManagerRole} from '../../lib/roles';
import {sanitizeText} from '../../lib/sanitize';
import {ChatProfilePopover} from './ChatProfilePopover';
import {ChatMessageItem, getMessagePreviewText} from './ChatMessageItem';
import {formatAudioSeconds} from './VoiceMessagePlayer';

interface GroupChatViewProps {
  currentUser: Profile;
  chatAuthors: ChatAuthor[];
  onlineUserIds: Set<string>;
  siteSettings: SiteSettings;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  onMessagesSeen: () => void;
}

const CODE_LANGUAGES = ['html', 'css', 'javascript', 'sql'] as const;
const CHAT_PAGE_SIZE = 30;
const RECORDING_WAVE_DELAYS = [0, 0.14, 0.28, 0.08, 0.22, 0.34, 0.16];

function pickSupportedAudioFormat(): {mimeType: string; contentType: string; ext: string} {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return {mimeType: '', contentType: 'audio/webm', ext: 'webm'};
  }
  const candidates = [
    {mimeType: 'audio/webm;codecs=opus', contentType: 'audio/webm', ext: 'webm'},
    {mimeType: 'audio/webm', contentType: 'audio/webm', ext: 'webm'},
    {mimeType: 'audio/mp4;codecs=mp4a.40.2', contentType: 'audio/mp4', ext: 'mp4'},
    {mimeType: 'audio/mp4', contentType: 'audio/mp4', ext: 'mp4'},
    {mimeType: 'audio/ogg;codecs=opus', contentType: 'audio/ogg', ext: 'ogg'},
    {mimeType: 'audio/ogg', contentType: 'audio/ogg', ext: 'ogg'},
    {mimeType: 'audio/aac', contentType: 'audio/aac', ext: 'aac'},
  ];
  for (const item of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) {
        return item;
      }
    } catch {
      // Ignore MIME probe errors in strict browsers
    }
  }
  return {mimeType: '', contentType: 'audio/webm', ext: 'webm'};
}

interface TypingPresencePayload {
  user_id?: string;
  display_name?: string;
  is_typing?: boolean;
}

export const GroupChatView: React.FC<GroupChatViewProps> = ({
  currentUser,
  chatAuthors,
  onlineUserIds,
  siteSettings,
  t,
  onNotify,
  onMessagesSeen,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [micBanner, setMicBanner] = useState<{
    title: string;
    hint?: string;
    showOpenTab?: boolean;
  } | null>(null);

  // Edit message state
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Code snippet modal state
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeLang, setCodeLang] = useState<(typeof CODE_LANGUAGES)[number]>('html');
  const [codeCaption, setCodeCaption] = useState('');
  const [codeBody, setCodeBody] = useState('');

  // Popovers & UI interactions
  const [selectedAuthor, setSelectedAuthor] = useState<ChatAuthor | null>(null);
  const [onlineDrawerOpen, setOnlineDrawerOpen] = useState(false);
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Scroll & Typing presence
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [unreadWhileScrolled, setUnreadWhileScrolled] = useState(0);
  const [typingUsers, setTypingUsers] = useState<Array<{id: string; name: string}>>([]);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const chatChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingActiveRef = useRef(false);
  const isNearBottomRef = useRef(true);
  const dragDepthRef = useRef(0);

  // Voice recorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartMsRef = useRef<number>(0);
  const cancelledRecordingRef = useRef(false);
  const recordingFormatRef = useRef<{mimeType: string; contentType: string; ext: string}>({
    mimeType: '',
    contentType: 'audio/webm',
    ext: 'webm',
  });
  const replyToIdRef = useRef<string | null>(null);
  replyToIdRef.current = replyTo?.id || null;
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [fallbackAuthors, setFallbackAuthors] = useState<ChatAuthor[]>([]);

  useEffect(() => {
    if (chatAuthors.length > 0) return;
    let cancelled = false;
    const loadAuthorsFallback = async () => {
      try {
        const {data: rpcAuthors} = await supabase.rpc('get_chat_authors');
        if (!cancelled && Array.isArray(rpcAuthors) && rpcAuthors.length > 0) {
          setFallbackAuthors(rpcAuthors as ChatAuthor[]);
          return;
        }
        if (isManagerRole(currentUser.role)) {
          const {data: profRows} = await supabase
            .from('profiles')
            .select('id, username, display_name, role, avatar_url, cover_url, section')
            .order('created_at', {ascending: true});
          if (!cancelled && Array.isArray(profRows) && profRows.length > 0) {
            setFallbackAuthors(profRows as ChatAuthor[]);
          }
        }
      } catch {
        // Keep silent fallback to currentUser author entry
      }
    };
    void loadAuthorsFallback();
    return () => {
      cancelled = true;
    };
  }, [chatAuthors.length, currentUser.role]);

  const authorMap = useMemo(() => {
    const map = new Map<string, ChatAuthor>();
    const sourceAuthors = chatAuthors.length > 0 ? chatAuthors : fallbackAuthors;
    sourceAuthors.forEach((a) => map.set(a.id, a));
    if (!map.has(currentUser.id)) {
      map.set(currentUser.id, {
        id: currentUser.id,
        username: currentUser.username,
        display_name: currentUser.display_name,
        role: currentUser.role,
        avatar_url: currentUser.avatar_url,
        cover_url: currentUser.cover_url,
        section: currentUser.section,
      });
    }
    return map;
  }, [chatAuthors, fallbackAuthors, currentUser]);

  const onlineParticipants = useMemo(
    () =>
      Array.from(onlineUserIds)
        .map((id) => authorMap.get(id))
        .filter((a): a is ChatAuthor => Boolean(a))
        .sort((a, b) => {
          const aMgr = isManagerRole(a.role);
          const bMgr = isManagerRole(b.role);
          if (aMgr && !bMgr) return -1;
          if (!aMgr && bMgr) return 1;
          return a.display_name.localeCompare(b.display_name);
        }),
    [onlineUserIds, authorMap],
  );

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.is_pinned),
    [messages],
  );

  const canUploadImages =
    isManagerRole(currentUser.role) || siteSettings.allow_student_chat_images;

  useEffect(() => {
    onMessagesSeen();
  }, [messages.length, onMessagesSeen]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    scrollEndRef.current?.scrollIntoView({behavior});
    setUnreadWhileScrolled(0);
    setIsNearBottom(true);
    isNearBottomRef.current = true;
  }, []);

  const jumpToMessage = useCallback((msgId: string) => {
    const el = messageRefs.current[msgId];
    if (!el) return;
    el.scrollIntoView({behavior: 'smooth', block: 'center'});
    setHighlightedMsgId(msgId);
    setTimeout(() => {
      setHighlightedMsgId((cur) => (cur === msgId ? null : cur));
    }, 1800);
  }, []);

  // Load latest 30 messages + subscribe to INSERT / UPDATE / DELETE + Realtime Typing Presence
  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      setLoading(true);
      const {data, error} = await supabase
        .from('messages')
        .select('*')
        .order('created_at', {ascending: false})
        .limit(CHAT_PAGE_SIZE);

      if (!active) return;
      if (error) {
        onNotify('error', error.message);
      } else {
        const list = ((data || []) as ChatMessage[]).slice().reverse();
        setMessages(list);
        setHasMoreOlder((data || []).length === CHAT_PAGE_SIZE);
        setTimeout(() => scrollToBottom('auto'), 60);
      }
      setLoading(false);
    };

    loadMessages();

    const channel = supabase
      .channel('tswebo-chat-room', {
        config: {presence: {key: currentUser.id}},
      })
      .on(
        'postgres_changes',
        {event: 'INSERT', schema: 'public', table: 'messages'},
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });

          if (incoming.user_id === currentUser.id || isNearBottomRef.current) {
            setTimeout(() => scrollToBottom('smooth'), 40);
          } else {
            setUnreadWhileScrolled((c) => c + 1);
          }
        },
      )
      .on(
        'postgres_changes',
        {event: 'UPDATE', schema: 'public', table: 'messages'},
        (payload) => {
          const updated = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? {...m, ...updated} : m)),
          );
        },
      )
      .on(
        'postgres_changes',
        {event: 'DELETE', schema: 'public', table: 'messages'},
        (payload) => {
          const deletedId = (payload.old as {id?: string})?.id;
          if (deletedId) {
            setMessages((prev) => prev.filter((m) => m.id !== deletedId));
          }
        },
      )
      .on('presence', {event: 'sync'}, () => {
        const state = channel.presenceState<TypingPresencePayload>();
        const activeTypers: Array<{id: string; name: string}> = [];
        Object.entries(state).forEach(([key, entries]) => {
          if (key === currentUser.id) return;
          const typingEntry = entries.find((e) => e.is_typing);
          if (typingEntry) {
            activeTypers.push({
              id: key,
              name: typingEntry.display_name || 'Member',
            });
          }
        });
        setTypingUsers(activeTypers);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: currentUser.id,
            display_name: currentUser.display_name,
            is_typing: false,
          });
        }
      });

    chatChannelRef.current = channel;

    return () => {
      active = false;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        cancelledRecordingRef.current = true;
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
        mediaStreamRef.current = null;
      }
      chatChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [currentUser.display_name, currentUser.id, onNotify, scrollToBottom]);

  const handleLoadOlderMessages = useCallback(async () => {
    if (loadingOlder || !hasMoreOlder || messages.length === 0) return;
    const oldestCreatedAt = messages[0].created_at;
    const feedEl = feedRef.current;
    const prevScrollHeight = feedEl?.scrollHeight || 0;
    const prevScrollTop = feedEl?.scrollTop || 0;

    setLoadingOlder(true);
    try {
      const {data, error} = await supabase
        .from('messages')
        .select('*')
        .lt('created_at', oldestCreatedAt)
        .order('created_at', {ascending: false})
        .limit(CHAT_PAGE_SIZE);

      if (error) throw error;
      const olderBatch = ((data || []) as ChatMessage[]).slice().reverse();
      setHasMoreOlder((data || []).length === CHAT_PAGE_SIZE);

      if (olderBatch.length > 0) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const uniqueOlder = olderBatch.filter((m) => !existingIds.has(m.id));
          return [...uniqueOlder, ...prev];
        });

        requestAnimationFrame(() => {
          if (feedEl) {
            const delta = feedEl.scrollHeight - prevScrollHeight;
            feedEl.scrollTop = prevScrollTop + delta;
          }
        });
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load older messages');
    } finally {
      setLoadingOlder(false);
    }
  }, [hasMoreOlder, loadingOlder, messages, onNotify]);

  const broadcastTyping = useCallback(
    (typing: boolean) => {
      const ch = chatChannelRef.current;
      if (!ch || isTypingActiveRef.current === typing) return;
      isTypingActiveRef.current = typing;
      ch.track({
        user_id: currentUser.id,
        display_name: currentUser.display_name,
        is_typing: typing,
      }).catch(() => {
        // non-blocking
      });
    },
    [currentUser.display_name, currentUser.id],
  );

  const handleComposerTextChange = (value: string) => {
    setText(value);
    if (value.trim().length > 0) {
      broadcastTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        broadcastTyping(false);
      }, 2200);
    } else {
      broadcastTyping(false);
    }
  };

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distanceFromBottom < 90;
    isNearBottomRef.current = near;
    setIsNearBottom(near);
    if (near && unreadWhileScrolled > 0) {
      setUnreadWhileScrolled(0);
    }
  };

  const uploadChatImageFile = useCallback(
    async (file: File) => {
      if (!canUploadImages) {
        onNotify('error', t.allowChatImagesLabel);
        return;
      }
      if (!file.type.startsWith('image/')) {
        onNotify('error', 'Please select an image file.');
        return;
      }

      setUploadingImage(true);
      try {
        const publicUrl = await uploadToStorageWithProgress({
          bucket: 'chat',
          folderPrefix: currentUser.id,
          file,
          fallbackExt: 'png',
        });
        setPendingImageUrl(publicUrl);
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to upload image.');
      } finally {
        setUploadingImage(false);
      }
    },
    [canUploadImages, currentUser.id, onNotify, t.allowChatImagesLabel],
  );

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadChatImageFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          await uploadChatImageFile(file);
          return;
        }
      }
    }
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!canUploadImages) return;
    if (Array.from(e.dataTransfer.types).includes('Files')) {
      dragDepthRef.current += 1;
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingOver(false);
    if (!canUploadImages) return;
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await uploadChatImageFile(file);
    }
  };

  const submitMessageContent = async (
    rawContent: string,
    imageUrl = '',
    audioUrl = '',
    audioDuration = 0,
  ) => {
    const cleanText = sanitizeText(rawContent, 4000);
    if (!cleanText && !imageUrl && !audioUrl) return false;

    setSending(true);
    broadcastTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      const {data, error} = await supabase
        .from('messages')
        .insert({
          user_id: currentUser.id,
          content: cleanText,
          image_url: imageUrl,
          audio_url: audioUrl,
          audio_duration: audioDuration,
          reply_to_id: replyToIdRef.current,
        })
        .select('*')
        .single();

      if (error) throw error;
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data as ChatMessage],
        );
        setTimeout(() => scrollToBottom('smooth'), 40);
        dispatchServerPush({type: 'message', targetId: String(data.id)});
      }
      return true;
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to send message');
      return false;
    } finally {
      setSending(false);
    }
  };

  const cleanupRecordingTracks = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => {
        try {
          tr.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  const handleStartRecording = async () => {
    if (isRecording || uploadingVoice || sending) return;
    setMicBanner(null);

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      onNotify('error', t.micInsecureContext);
      setMicBanner({title: t.micInsecureContext});
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      onNotify('error', t.micUnsupported);
      setMicBanner({title: t.micUnsupported});
      return;
    }

    cleanupRecordingTracks();

    let stream: MediaStream;
    try {
      // Trigger directly inside user click/tap gesture for Safari iOS, Android Chrome & Desktop
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
    } catch (err) {
      const errName =
        err instanceof DOMException
          ? err.name
          : typeof err === 'object' && err !== null && 'name' in err
            ? String((err as {name?: unknown}).name)
            : '';
      const inIframe =
        typeof window !== 'undefined' &&
        (() => {
          try {
            return window.self !== window.top;
          } catch {
            return true;
          }
        })();

      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errName === 'SecurityError'
      ) {
        onNotify('error', t.micPermissionDenied);
        setMicBanner({
          title: t.micPermissionDenied,
          hint: t.micIframeBlockedHint,
          showOpenTab: inIframe,
        });
      } else if (
        errName === 'NotFoundError' ||
        errName === 'DevicesNotFoundError' ||
        errName === 'NotReadableError' ||
        errName === 'TrackStartError'
      ) {
        onNotify('error', t.micNotFound);
        setMicBanner({title: t.micNotFound});
      } else {
        const msg = err instanceof Error && err.message ? err.message : t.micPermissionDenied;
        onNotify('error', msg);
        setMicBanner({
          title: msg,
          hint: t.micIframeBlockedHint,
          showOpenTab: inIframe,
        });
      }
      return;
    }

    if (!isMountedRef.current) {
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }

    const format = pickSupportedAudioFormat();
    recordingFormatRef.current = format;
    mediaStreamRef.current = stream;
    audioChunksRef.current = [];
    cancelledRecordingRef.current = false;

    let recorder: MediaRecorder;
    try {
      recorder = format.mimeType
        ? new MediaRecorder(stream, {mimeType: format.mimeType})
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((tr) => tr.stop());
        cleanupRecordingTracks();
        onNotify('error', t.micUnsupported);
        setMicBanner({title: t.micUnsupported});
        return;
      }
    }

    mediaRecorderRef.current = recorder;
    recordingStartMsRef.current = Date.now();
    setRecordingSeconds(0);
    setIsRecording(true);

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      cancelledRecordingRef.current = true;
      cleanupRecordingTracks();
      audioChunksRef.current = [];
      setIsRecording(false);
      setRecordingSeconds(0);
      onNotify('error', t.micUnsupported);
    };

    recorder.onstop = async () => {
      const wasCancelled = cancelledRecordingRef.current;
      const chunks = audioChunksRef.current.slice();
      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - recordingStartMsRef.current) / 1000),
      );
      cleanupRecordingTracks();
      audioChunksRef.current = [];
      setIsRecording(false);
      setRecordingSeconds(0);

      if (wasCancelled || chunks.length === 0) return;

      const chosen = recordingFormatRef.current;
      const rawType = recorder.mimeType || chosen.contentType || 'audio/webm';
      let baseType = rawType.split(';')[0].trim().toLowerCase() || chosen.contentType;
      if (baseType === 'video/mp4') {
        baseType = 'audio/mp4';
      }
      const ext = baseType.includes('mp4')
        ? 'mp4'
        : baseType.includes('aac')
          ? 'aac'
          : baseType.includes('ogg')
            ? 'ogg'
            : chosen.ext;

      const audioBlob = new Blob(chunks, {type: baseType});
      if (audioBlob.size === 0) return;

      const audioFile = new File([audioBlob], `voice_${Date.now()}.${ext}`, {
        type: baseType,
      });

      setUploadingVoice(true);
      try {
        const publicUrl = await uploadToStorageWithProgress({
          bucket: 'voice-messages',
          folderPrefix: currentUser.id,
          file: audioFile,
          fallbackExt: ext,
        });

        const {data, error} = await supabase
          .from('messages')
          .insert({
            user_id: currentUser.id,
            content: '',
            image_url: '',
            audio_url: publicUrl,
            audio_duration: elapsedSec,
            reply_to_id: replyToIdRef.current,
          })
          .select('*')
          .single();

        if (error) throw error;
        if (data) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.id) ? prev : [...prev, data as ChatMessage],
          );
          setReplyTo(null);
          setTimeout(() => scrollToBottom('smooth'), 40);
          dispatchServerPush({type: 'message', targetId: String(data.id)});
        }
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to upload voice message.');
      } finally {
        setUploadingVoice(false);
      }
    };

    recordingTimerRef.current = setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - recordingStartMsRef.current) / 1000));
    }, 300);

    const activeMime = (recorder.mimeType || format.contentType || '').toLowerCase();
    const isMp4OrAac = activeMime.includes('mp4') || activeMime.includes('aac');

    try {
      if (isMp4OrAac) {
        recorder.start();
      } else {
        recorder.start(500);
      }
    } catch {
      try {
        recorder.start();
      } catch {
        cleanupRecordingTracks();
        setIsRecording(false);
        setRecordingSeconds(0);
        onNotify('error', t.micUnsupported);
      }
    }
  };

  const handleCancelRecording = () => {
    cancelledRecordingRef.current = true;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      cleanupRecordingTracks();
      setIsRecording(false);
      setRecordingSeconds(0);
    }
  };

  const handleSendRecording = () => {
    cancelledRecordingRef.current = false;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await submitMessageContent(text, pendingImageUrl || '');
    if (ok) {
      setText('');
      setPendingImageUrl(null);
      setReplyTo(null);
    }
  };

  const handleSendCodeSnippet = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codeBody.replace(/\r\n/g, '\n').trim();
    if (!cleanCode) return;
    const cleanCaption = sanitizeText(codeCaption, 300);
    const formatted = `${cleanCaption ? `${cleanCaption}\n` : ''}\`\`\`${codeLang}\n${cleanCode}\n\`\`\``;

    const ok = await submitMessageContent(formatted, '');
    if (ok) {
      setCodeBody('');
      setCodeCaption('');
      setCodeModalOpen(false);
      setReplyTo(null);
    }
  };

  const handleToggleReaction = useCallback(
    async (msg: ChatMessage, emoji: string) => {
      const currentReactions: ChatReactionsMap = {...(msg.reactions || {})};
      const existingList = Array.isArray(currentReactions[emoji]) ? currentReactions[emoji] : [];
      const hasReacted = existingList.includes(currentUser.id);

      const updatedList = hasReacted
        ? existingList.filter((uid) => uid !== currentUser.id)
        : [...existingList, currentUser.id];

      if (updatedList.length === 0) {
        delete currentReactions[emoji];
      } else {
        currentReactions[emoji] = updatedList;
      }

      const previousReactions = msg.reactions;
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? {...m, reactions: currentReactions} : m)),
      );
      setActiveActionMsgId(null);

      try {
        const {data: rpcData, error: rpcErr} = await supabase.rpc('toggle_message_reaction', {
          msg_id: msg.id,
          emoji_key: emoji,
        });

        if (rpcErr) {
          const {error: updErr} = await supabase
            .from('messages')
            .update({reactions: currentReactions})
            .eq('id', msg.id);
          if (updErr) throw updErr;
        } else if (rpcData && typeof rpcData === 'object') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msg.id ? {...m, reactions: rpcData as ChatReactionsMap} : m,
            ),
          );
        }
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? {...m, reactions: previousReactions} : m)),
        );
        onNotify(
          'error',
          err instanceof Error ? err.message : 'Run updated schema.sql to enable reactions',
        );
      }
    },
    [currentUser.id, onNotify],
  );

  const handleReplyMessage = useCallback((msg: ChatMessage) => {
    setReplyTo(msg);
    setActiveActionMsgId(null);
    inputRef.current?.focus();
  }, []);

  const handleStartEdit = useCallback((msg: ChatMessage) => {
    setEditingMsgId(msg.id);
    setEditingText(msg.content);
    setActiveActionMsgId(null);
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingMsgId(null);
  }, []);

  const handleSaveEdit = useCallback(
    async (msg: ChatMessage) => {
      const clean = sanitizeText(editingText, 4000);
      if (!clean) return;
      if (clean === msg.content) {
        setEditingMsgId(null);
        return;
      }

      setSavingEdit(true);
      try {
        const nowIso = new Date().toISOString();
        const {data, error} = await supabase
          .from('messages')
          .update({content: clean, edited_at: nowIso})
          .eq('id', msg.id)
          .select('*')
          .single();

        if (error) throw error;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id
              ? {...m, ...(data as ChatMessage), content: clean, edited_at: nowIso}
              : m,
          ),
        );
        setEditingMsgId(null);
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to edit message');
      } finally {
        setSavingEdit(false);
      }
    },
    [editingText, onNotify],
  );

  const handleTogglePin = useCallback(
    async (msg: ChatMessage) => {
      if (!isManagerRole(currentUser.role)) return;
      const nextPinned = !msg.is_pinned;
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? {...m, is_pinned: nextPinned} : m)),
      );
      setActiveActionMsgId(null);

      try {
        const {error} = await supabase
          .from('messages')
          .update({is_pinned: nextPinned})
          .eq('id', msg.id);
        if (error) throw error;
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? {...m, is_pinned: !nextPinned} : m)),
        );
        onNotify('error', err instanceof Error ? err.message : 'Failed to pin message');
      }
    },
    [currentUser.role, onNotify],
  );

  const handleDeleteMessage = useCallback(
    async (msgId: string) => {
      setActiveActionMsgId(null);
      try {
        const {error} = await supabase.from('messages').delete().eq('id', msgId);
        if (error) throw error;
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to delete message');
      }
    },
    [onNotify],
  );

  const registerMessageRef = useCallback((id: string, el: HTMLDivElement | null) => {
    messageRefs.current[id] = el;
  }, []);

  const handleToggleActionToolbar = useCallback((id: string) => {
    setActiveActionMsgId((cur) => (cur === id ? null : id));
  }, []);

  const messageMap = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    messages.forEach((m) => map.set(m.id, m));
    return map;
  }, [messages]);

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="ios-chat-glass-stage relative flex flex-col min-w-0 w-full h-[calc(100dvh-11.25rem)] lg:h-[calc(100dvh-7.25rem)] min-h-[400px] rounded-3xl overflow-hidden"
    >
      {/* Subtle Ambient Multi-Color Refraction Wash Inside Glass Stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-75 dark:opacity-100"
        style={{
          background:
            'radial-gradient(52% 38% at 14% 10%, rgba(56, 189, 248, 0.08) 0%, transparent 70%), radial-gradient(48% 42% at 88% 18%, rgba(167, 139, 250, 0.07) 0%, transparent 72%), radial-gradient(55% 40% at 52% 94%, rgba(245, 217, 0, 0.06) 0%, transparent 72%)',
        }}
      />

      {/* Drag-and-Drop Upload Overlay */}
      <AnimatePresence>
        {isDraggingOver && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#FAFAFA]/86 dark:bg-[#0B0E18]/86 backdrop-blur-xl border-2 border-dashed border-[#E6C200] dark:border-[#F5D900] rounded-3xl p-6"
          >
            <div className="text-center space-y-3">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/16 border border-[#E6C200]/45 dark:border-[#F5D900]/45 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900]">
                <ImagePlus className="h-8 w-8" />
              </div>
              <p className="text-base font-extrabold text-[#171717] dark:text-white">
                {t.dropImageHint}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean iOS-Style Liquid Glass Chat Header (No Call Button) */}
      <div className="ios-chat-bar relative z-20 px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-black/[0.08] dark:border-white/[0.11] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-2xl bg-blue-500/14 dark:bg-blue-400/16 border border-blue-500/35 dark:border-blue-400/35 shadow-[0_0_18px_-4px_rgba(59,130,246,0.4)] flex items-center justify-center text-blue-600 dark:text-blue-300 shrink-0">
            <MessageSquare className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base md:text-lg font-extrabold tracking-tight text-[#141416] dark:text-white truncate">
              {t.chatTitle}
            </h1>
            <p className="text-[11px] sm:text-xs text-[#5C5C66] dark:text-[#B4BAC9] hidden sm:block truncate">
              {t.chatSubtitle}
            </p>
          </div>
        </div>

        {/* Clickable Online Members Pill + Avatar Stack */}
        <div className="relative flex items-center gap-2.5 shrink-0">
          {onlineParticipants.length > 0 && (
            <div className="hidden sm:flex items-center -space-x-2 rtl:space-x-reverse">
              {onlineParticipants.slice(0, 4).map((participant) => (
                <button
                  key={participant.id}
                  type="button"
                  onClick={() => setSelectedAuthor(participant)}
                  title={participant.display_name}
                  className="relative rounded-full transition-transform hover:scale-110 hover:z-10 cursor-pointer"
                >
                  {participant.avatar_url ? (
                    <img
                      src={participant.avatar_url}
                      alt={participant.display_name}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 rounded-full object-cover ring-2 ring-white/80 dark:ring-[#151A26]"
                    />
                  ) : (
                    <div className="h-7 w-7 rounded-full bg-blue-500/18 dark:bg-[#F5D900]/20 text-[#141416] dark:text-[#F5D900] ring-2 ring-white/80 dark:ring-[#151A26] flex items-center justify-center text-[10px] font-bold">
                      {participant.display_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setOnlineDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-3 py-1.5 min-h-[36px] text-xs font-mono font-bold bg-emerald-500/12 hover:bg-emerald-500/20 backdrop-blur-md text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:border-emerald-400/60 shadow-[0_0_16px_-6px_rgba(16,185,129,0.45)] active:scale-95 transition-all cursor-pointer tabular-nums whitespace-nowrap"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
            <span>
              {onlineUserIds.size} {t.onlineNow}
            </span>
          </button>

          {/* Online Users Drawer/Popover */}
          <AnimatePresence>
            {onlineDrawerOpen && (
              <motion.div
                initial={{opacity: 0, y: 8, scale: 0.96}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 6, scale: 0.96}}
                transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                className="ios-glass-menu absolute top-full end-0 mt-2.5 w-72 max-w-[calc(100vw-2rem)] p-3 z-50"
              >
                <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-black/10 dark:border-white/10">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#171717] dark:text-white">
                    <Users className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                    <span>{t.onlineUsersTitle}</span>
                    <span className="font-mono text-green-600 dark:text-green-400 tabular-nums">
                      ({onlineParticipants.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlineDrawerOpen(false)}
                    aria-label={t.close}
                    className="ds-icon-btn h-10 w-10 rounded-xl"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1">
                  {onlineParticipants.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        setOnlineDrawerOpen(false);
                        setSelectedAuthor(member);
                      }}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors text-start cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative h-8 w-8 shrink-0">
                          {member.avatar_url ? (
                            <img
                              src={member.avatar_url}
                              alt={member.display_name}
                              referrerPolicy="no-referrer"
                              className="h-8 w-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-[#E6C200]/18 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900] flex items-center justify-center text-xs font-bold">
                              {member.display_name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="absolute bottom-0 end-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-[#FFFFFF] dark:ring-[#171717]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#171717] dark:text-white truncate">
                            {member.display_name}
                          </p>
                          {member.username && (
                            <p dir="ltr" className="text-[10px] font-mono text-[#777777] dark:text-[#A3A3A3] truncate">
                              @{member.username}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold shrink-0 ${
                          isManagerRole(member.role)
                            ? 'text-[#B89B00] dark:text-[#F5D900]'
                            : 'text-[#777777] dark:text-[#A3A3A3]'
                        }`}
                      >
                        {getRoleLabel(member.role, t)}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Pinned Messages Banner (Moderation) */}
      <AnimatePresence>
        {pinnedMessages.length > 0 && (
          <motion.div
            initial={{height: 0, opacity: 0}}
            animate={{height: 'auto', opacity: 1}}
            exit={{height: 0, opacity: 0}}
            className="overflow-hidden border-b border-[#E6C200]/30 dark:border-[#F5D900]/25 bg-[#E6C200]/10 dark:bg-[#F5D900]/10 backdrop-blur-md"
          >
            {pinnedMessages.slice(-2).map((pinned) => {
              const pinnedAuthor = authorMap.get(pinned.user_id);
              return (
                <div
                  key={pinned.id}
                  className="px-4 sm:px-6 py-2 flex items-center justify-between gap-3 border-b last:border-b-0 border-black/8 dark:border-white/8"
                >
                  <button
                    type="button"
                    onClick={() => jumpToMessage(pinned.id)}
                    className="flex-1 min-w-0 min-h-[36px] flex items-center gap-2.5 text-start group cursor-pointer"
                  >
                    <span className="h-7 w-7 rounded-lg bg-[#E6C200]/20 dark:bg-[#F5D900]/20 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
                      <Pin className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] font-extrabold text-[#B89B00] dark:text-[#F5D900]">
                        {t.pinnedMessagesLabel} · {pinnedAuthor?.display_name || 'Member'}
                      </span>
                      <p className="text-xs text-[#171717] dark:text-[#E5E5E5] truncate group-hover:text-[#B89B00] dark:group-hover:text-[#F5D900] transition-colors">
                        {getMessagePreviewText(pinned, t)}
                      </p>
                    </div>
                  </button>
                  {isManagerRole(currentUser.role) && (
                    <button
                      type="button"
                      onClick={() => handleTogglePin(pinned)}
                      title={t.unpinMessage}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#777777] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                    >
                      <PinOff className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages Feed Container */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={feedRef}
          onScroll={handleFeedScroll}
          className="ios-scroll-area h-full overflow-y-auto overflow-x-hidden px-3 pt-11 pb-4 sm:px-5 space-y-0.5"
        >
          {!loading && hasMoreOlder && messages.length > 0 && (
            <div className="flex justify-center pb-3">
              <button
                type="button"
                disabled={loadingOlder}
                onClick={handleLoadOlderMessages}
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 min-h-[38px] text-xs font-bold bg-[#F7F7F7]/85 dark:bg-white/[0.06] backdrop-blur-md text-[#171717] dark:text-white border border-black/10 dark:border-white/12 hover:border-[#E6C200] dark:hover:border-[#F5D900] hover:text-[#B89B00] dark:hover:text-[#F5D900] transition-all cursor-pointer disabled:opacity-60"
              >
                {loadingOlder ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B89B00] dark:text-[#F5D900]" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                )}
                <span>{loadingOlder ? t.loadingOlderMessages : t.loadOlderMessages}</span>
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-14 w-2/3 rounded-[22px] backdrop-blur-md border border-black/5 dark:border-white/10 ${
                    i % 2 === 0
                      ? 'ms-auto bg-blue-500/25 dark:bg-blue-500/20'
                      : 'bg-white/60 dark:bg-white/[0.08]'
                  }`}
                />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4">
              <div className="h-14 w-14 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] mb-4">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-[#171717] dark:text-white">
                {t.noMessagesTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[#777777] dark:text-[#A3A3A3] max-w-sm leading-relaxed">
                {t.noMessagesDesc}
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const sender = authorMap.get(msg.user_id) || {
                id: msg.user_id,
                display_name: 'Member',
                role: 'student' as const,
                avatar_url: '',
              };
              const parentMsg = msg.reply_to_id ? messageMap.get(msg.reply_to_id) || null : null;
              const parentSender = parentMsg ? authorMap.get(parentMsg.user_id) || null : null;
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const nextMsg = idx < messages.length - 1 ? messages[idx + 1] : null;
              const msgDate = new Date(msg.created_at);
              const prevDate = prevMsg ? new Date(prevMsg.created_at) : null;
              const nextDate = nextMsg ? new Date(nextMsg.created_at) : null;
              const isNewDay =
                !prevDate || msgDate.toDateString() !== prevDate.toDateString();
              const sameAsPrev =
                !isNewDay &&
                prevMsg?.user_id === msg.user_id &&
                msgDate.getTime() - new Date(prevMsg.created_at).getTime() < 3 * 60 * 1000;
              const sameAsNext =
                Boolean(nextMsg && nextDate) &&
                msgDate.toDateString() === nextDate!.toDateString() &&
                nextMsg!.user_id === msg.user_id &&
                nextDate!.getTime() - msgDate.getTime() < 3 * 60 * 1000;
              const isGroupStart = !sameAsPrev;
              const isGroupEnd = !sameAsNext;
              const isEditing = editingMsgId === msg.id;

              return (
                <ChatMessageItem
                  key={msg.id}
                  msg={msg}
                  sender={sender}
                  parentMsg={parentMsg}
                  parentSender={parentSender}
                  currentUserId={currentUser.id}
                  currentUserRole={currentUser.role}
                  isOnline={onlineUserIds.has(msg.user_id)}
                  isNewDay={isNewDay}
                  isGroupStart={isGroupStart}
                  isGroupEnd={isGroupEnd}
                  isHighlighted={highlightedMsgId === msg.id}
                  showActionToolbar={activeActionMsgId === msg.id}
                  isEditing={isEditing}
                  editingText={isEditing ? editingText : ''}
                  savingEdit={isEditing ? savingEdit : false}
                  t={t}
                  registerRef={registerMessageRef}
                  onSelectAuthor={setSelectedAuthor}
                  onJumpToMessage={jumpToMessage}
                  onToggleReaction={handleToggleReaction}
                  onReply={handleReplyMessage}
                  onStartEdit={handleStartEdit}
                  onEditingTextChange={setEditingText}
                  onCancelEdit={handleCancelEdit}
                  onSaveEdit={handleSaveEdit}
                  onTogglePin={handleTogglePin}
                  onDelete={handleDeleteMessage}
                  onToggleActionToolbar={handleToggleActionToolbar}
                  onOpenLightbox={setLightboxUrl}
                />
              );
            })
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Floating iOS Glass Scroll-to-Bottom Button */}
        <AnimatePresence>
          {!isNearBottom && (
            <motion.button
              type="button"
              initial={{opacity: 0, y: 12, scale: 0.9}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.9}}
              transition={{type: 'spring', stiffness: 420, damping: 28}}
              onClick={() => scrollToBottom('smooth')}
              aria-label={t.scrollToBottom}
              className="ios-glass-menu absolute bottom-3.5 end-3.5 z-20 inline-flex items-center justify-center gap-1.5 rounded-full min-h-[40px] min-w-[40px] px-3 border border-[#E6C200]/45 dark:border-[#F5D900]/45 text-[#171717] dark:text-white hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <ChevronDown className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
              {unreadWhileScrolled > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] font-mono text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadWhileScrolled}
                </span>
              )}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Live Typing Indicator Bar */}
      <AnimatePresence>
        {typingUsers.length > 0 && (
          <motion.div
            initial={{height: 0, opacity: 0}}
            animate={{height: 'auto', opacity: 1}}
            exit={{height: 0, opacity: 0}}
            className="ios-chat-bar overflow-hidden px-4 sm:px-5 py-1.5 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center gap-2 text-xs text-[#B89B00] dark:text-[#F5D900]"
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E6C200] dark:bg-[#F5D900] animate-bounce [animation-delay:-0.25s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#E6C200] dark:bg-[#F5D900] animate-bounce [animation-delay:-0.12s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#E6C200] dark:bg-[#F5D900] animate-bounce" />
            </span>
            <span className="font-semibold truncate">
              {typingUsers.length === 1
                ? `${typingUsers[0].name} ${t.typingSingle}`
                : `${typingUsers.map((u) => u.name).slice(0, 2).join(' · ')} ${t.typingMultiple}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sleek Floating iOS Glass Composer with Prominent Glowing Mic */}
      <form
        onSubmit={handleSend}
        className="ios-chat-bar relative z-20 px-2.5 py-2 sm:px-4 sm:py-2.5 border-t border-black/[0.08] dark:border-white/[0.11] space-y-2"
      >
        <AnimatePresence>
          {micBanner && (
            <motion.div
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: 4}}
              className="flex items-start justify-between gap-2.5 rounded-2xl bg-red-500/12 dark:bg-red-500/16 backdrop-blur-md border border-red-500/40 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <p className="font-bold text-[#141416] dark:text-white leading-snug">
                    {micBanner.title}
                  </p>
                  {micBanner.hint && (
                    <p className="text-[11px] text-[#5C5C66] dark:text-[#D1D5DB] leading-relaxed">
                      {micBanner.hint}
                    </p>
                  )}
                  {micBanner.showOpenTab && typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-1 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/16 border border-black/10 dark:border-white/20 px-2.5 py-1 text-[11px] font-bold text-[#141416] dark:text-white transition-colors"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>{t.openInNewTab}</span>
                    </a>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMicBanner(null)}
                aria-label={t.close}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#5C5C66] hover:text-[#141416] dark:text-[#A4A4B0] dark:hover:text-white cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {replyTo && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-blue-500/12 dark:bg-blue-500/14 backdrop-blur-md border border-blue-500/35 dark:border-blue-400/35 px-3.5 py-2 text-xs">
            <div className="min-w-0 flex items-center gap-2 border-s-2 border-blue-500 dark:border-blue-400 ps-2.5">
              <span className="truncate text-[#141416] dark:text-[#E5E5E5]">
                {t.replyTo}{' '}
                <strong className="text-blue-600 dark:text-blue-300">
                  {authorMap.get(replyTo.user_id)?.display_name || 'Member'}
                </strong>
                : {getMessagePreviewText(replyTo, t)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label={t.cancelReply}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#5C5C66] hover:text-[#141416] dark:text-[#A4A4B0] dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {pendingImageUrl && (
          <div className="relative inline-block">
            <img
              src={pendingImageUrl}
              alt="Upload preview"
              referrerPolicy="no-referrer"
              className="h-20 w-20 rounded-xl object-cover border border-blue-500/60 dark:border-blue-400/60 shadow-md"
            />
            <button
              type="button"
              onClick={() => setPendingImageUrl(null)}
              aria-label={t.close}
              className="absolute -top-2 -end-2 h-7 w-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {isRecording ? (
          <div className="flex items-center gap-2.5 min-h-[48px] rounded-[26px] bg-red-500/12 dark:bg-red-500/16 backdrop-blur-xl border border-red-500/50 shadow-[0_0_24px_rgba(239,68,68,0.22)] px-2.5 py-1.5">
            <button
              type="button"
              onClick={handleCancelRecording}
              aria-label={t.cancelRecording}
              title={t.cancelRecording}
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-500/16 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </button>

            <div className="flex-1 min-w-0 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                <span className="font-mono text-sm font-extrabold text-[#141416] dark:text-white tabular-nums shrink-0">
                  {formatAudioSeconds(recordingSeconds)}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#5C5C66] dark:text-[#D1D5DB] truncate">
                  {t.recordingLabel}
                </span>
              </div>

              {/* Lightweight GPU-only animated audio wave bars */}
              <div aria-hidden="true" className="flex items-center gap-1 h-6 pe-1">
                {RECORDING_WAVE_DELAYS.map((delay, idx) => (
                  <motion.span
                    key={idx}
                    animate={{scaleY: [0.35, 1, 0.45, 0.85, 0.35]}}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay,
                    }}
                    className="w-1 h-5 rounded-full bg-[#E6C200] dark:bg-[#F5D900] origin-center"
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendRecording}
              aria-label={t.sendVoice}
              title={t.sendVoice}
              className="ios-chat-send-btn min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 font-extrabold text-xs sm:text-sm cursor-pointer shrink-0"
            >
              <Send className="h-4 w-4 rtl:rotate-180" />
              <span className="hidden sm:inline">{t.sendVoice}</span>
            </button>
          </div>
        ) : (
          <div className="ios-chat-composer rounded-[28px] p-1.5 flex items-center gap-1 sm:gap-1.5 min-w-0">
            {canUploadImages && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage || uploadingVoice}
                  aria-label={t.uploadImage}
                  title={t.uploadImage}
                  className="min-h-[40px] min-w-[38px] sm:min-w-[40px] rounded-full flex items-center justify-center text-[#5C5C66] dark:text-[#B4BAC9] hover:text-[#141416] dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.1] active:scale-90 transition-all disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {uploadingImage ? (
                    <Loader2 className="h-4.5 w-4.5 sm:h-5 sm:w-5 animate-spin text-[#B89B00] dark:text-[#F5D900]" />
                  ) : (
                    <ImagePlus className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  )}
                </button>
              </>
            )}

            {/* Code Snippet Sharing Button </> */}
            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              disabled={uploadingVoice}
              aria-label={t.shareCodeSnippet}
              title={t.shareCodeSnippet}
              className="min-h-[40px] min-w-[38px] sm:min-w-[40px] rounded-full flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] hover:bg-[#E6C200]/16 dark:hover:bg-[#F5D900]/16 active:scale-90 transition-all disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Code2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={text}
              disabled={uploadingVoice}
              onChange={(e) => handleComposerTextChange(e.target.value)}
              onPaste={handlePaste}
              placeholder={uploadingVoice ? t.uploadingVoice : t.messagePlaceholder}
              className="flex-1 min-w-0 min-h-[40px] bg-transparent px-1.5 sm:px-2 text-base sm:text-sm text-[#141416] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none disabled:opacity-70"
            />

            {/* Prominent Glowing Microphone Button */}
            <button
              type="button"
              onClick={handleStartRecording}
              disabled={uploadingVoice || sending}
              aria-label={t.recordVoice}
              title={t.recordVoice}
              className="ios-chat-mic-glow min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full font-extrabold text-sm disabled:opacity-60 cursor-pointer shrink-0"
            >
              {uploadingVoice ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mic className="h-4.5 w-4.5" />
              )}
            </button>

            {/* Crisp iOS Send Button */}
            <button
              type="submit"
              disabled={(!text.trim() && !pendingImageUrl) || sending || uploadingVoice}
              aria-label={t.send}
              title={t.send}
              className="ios-chat-send-btn min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 font-extrabold text-xs sm:text-sm disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4 rtl:rotate-180" />
              )}
              <span className="hidden sm:inline">{t.send}</span>
            </button>
          </div>
        )}
      </form>

      {/* Code Snippet Composer Modal */}
      <AnimatePresence>
        {codeModalOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 backdrop-blur-sm p-4"
          >
            <motion.form
              initial={{opacity: 0, y: 14, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 10, scale: 0.96}}
              onSubmit={handleSendCodeSnippet}
              className="ds-popover w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900]">
                    <Code2 className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
                    {t.shareCodeSnippet}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCodeModalOpen(false)}
                  aria-label={t.close}
                  className="ds-icon-btn h-10 w-10 rounded-xl"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                  {t.codeLanguageLabel}
                </label>
                <div className="flex items-center gap-2 p-1 rounded-xl bg-[#F7F7F7] dark:bg-[#090909] border border-black/10 dark:border-white/10">
                  {CODE_LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCodeLang(lang)}
                      className={`flex-1 min-h-[36px] py-1.5 rounded-lg font-mono text-xs font-bold uppercase transition-all cursor-pointer ${
                        codeLang === lang
                          ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] shadow-xs'
                          : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                      }`}
                    >
                      {lang === 'javascript' ? 'JS' : lang}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={codeCaption}
                onChange={(e) => setCodeCaption(e.target.value)}
                placeholder={t.codeCaptionPlaceholder}
                className="ds-input w-full min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm"
              />

              <textarea
                dir="ltr"
                required
                rows={8}
                value={codeBody}
                onChange={(e) => setCodeBody(e.target.value)}
                placeholder={t.codeContentPlaceholder}
                className="w-full rounded-2xl bg-[#090909] border border-white/15 p-3.5 font-mono text-xs text-white placeholder:text-[#777777] focus:border-[#F5D900] focus:outline-none leading-relaxed"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCodeModalOpen(false)}
                  className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-bold cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={sending || !codeBody.trim()}
                  className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 rtl:rotate-180" />
                  )}
                  <span>{t.sendCodeSnippet}</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clickable Mini User Profile Popover Card */}
      <ChatProfilePopover
        author={selectedAuthor}
        isOnline={selectedAuthor ? onlineUserIds.has(selectedAuthor.id) : false}
        onClose={() => setSelectedAuthor(null)}
        t={t}
      />

      {/* Full-Screen Image Lightbox Modal */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label={t.close}
              className="fixed top-4 end-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <motion.img
              initial={{scale: 0.94, opacity: 0}}
              animate={{scale: 1, opacity: 1}}
              exit={{scale: 0.95, opacity: 0}}
              src={lightboxUrl}
              alt="Attachment preview"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86vh] max-w-[92vw] rounded-2xl object-contain border border-white/15 shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
