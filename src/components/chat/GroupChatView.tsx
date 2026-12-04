import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Send,
  ImagePlus,
  Reply,
  Trash2,
  X,
  Loader2,
  MessageSquare,
  Code2,
  Pencil,
  Pin,
  PinOff,
  Check,
  ChevronDown,
  ShieldCheck,
  GraduationCap,
  Users,
  SmilePlus,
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
import {sanitizeHttpUrl, sanitizeText} from '../../lib/sanitize';
import {MessageContentRenderer} from './ChatCodeBlock';
import {ChatProfilePopover} from './ChatProfilePopover';

interface GroupChatViewProps {
  currentUser: Profile;
  chatAuthors: ChatAuthor[];
  onlineUserIds: Set<string>;
  siteSettings: SiteSettings;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  onMessagesSeen: () => void;
}

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '💡', '👏'] as const;
const CODE_LANGUAGES = ['html', 'css', 'javascript', 'sql'] as const;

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
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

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

  const authorMap = useMemo(() => {
    const map = new Map<string, ChatAuthor>();
    chatAuthors.forEach((a) => map.set(a.id, a));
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
  }, [chatAuthors, currentUser]);

  const onlineParticipants = useMemo(
    () =>
      Array.from(onlineUserIds)
        .map((id) => authorMap.get(id))
        .filter((a): a is ChatAuthor => Boolean(a))
        .sort((a, b) => {
          if (a.role === 'teacher' && b.role !== 'teacher') return -1;
          if (a.role !== 'teacher' && b.role === 'teacher') return 1;
          return a.display_name.localeCompare(b.display_name);
        }),
    [onlineUserIds, authorMap],
  );

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.is_pinned),
    [messages],
  );

  const canUploadImages =
    currentUser.role === 'teacher' || siteSettings.allow_student_chat_images;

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

  // Load messages + subscribe to INSERT / UPDATE / DELETE + Realtime Typing Presence
  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      setLoading(true);
      const {data, error} = await supabase
        .from('messages')
        .select('*')
        .order('created_at', {ascending: true})
        .limit(180);

      if (!active) return;
      if (error) {
        onNotify('error', error.message);
      } else {
        setMessages((data || []) as ChatMessage[]);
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
      chatChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [currentUser.display_name, currentUser.id, onNotify, scrollToBottom]);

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

  const submitMessageContent = async (rawContent: string, imageUrl = '') => {
    const cleanText = sanitizeText(rawContent, 4000);
    if (!cleanText && !imageUrl) return false;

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
          reply_to_id: replyTo?.id || null,
        })
        .select('*')
        .single();

      if (error) throw error;
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data as ChatMessage],
        );
        setTimeout(() => scrollToBottom('smooth'), 40);
      }
      return true;
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to send message');
      return false;
    } finally {
      setSending(false);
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

  const handleToggleReaction = async (msg: ChatMessage, emoji: string) => {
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

    // Optimistic UI update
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
        // Fallback if RPC hasn't been executed in SQL editor yet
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
      // Rollback optimistic update on failure
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? {...m, reactions: previousReactions} : m)),
      );
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Run updated schema.sql to enable reactions',
      );
    }
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingMsgId(msg.id);
    setEditingText(msg.content);
    setActiveActionMsgId(null);
  };

  const handleSaveEdit = async (msg: ChatMessage) => {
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
  };

  const handleTogglePin = async (msg: ChatMessage) => {
    if (currentUser.role !== 'teacher') return;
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
  };

  const handleDeleteMessage = async (msgId: string) => {
    setActiveActionMsgId(null);
    try {
      const {error} = await supabase.from('messages').delete().eq('id', msgId);
      if (error) throw error;
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete message');
    }
  };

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
      className="relative flex flex-col h-[calc(100vh-11.25rem)] md:h-[calc(100vh-7.5rem)] rounded-3xl overflow-hidden bg-white/90 dark:bg-[#090D16]/95 backdrop-blur-2xl border border-slate-200/90 dark:border-white/10 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.16)] dark:shadow-[0_28px_70px_-16px_rgba(0,0,0,0.92)]"
    >
      {/* Drag-and-Drop Upload Overlay */}
      <AnimatePresence>
        {isDraggingOver && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="absolute inset-0 z-40 flex items-center justify-center bg-sky-50/90 dark:bg-[#090D16]/88 backdrop-blur-md border-2 border-dashed border-sky-500 dark:border-[#38BDF8] rounded-3xl p-6"
          >
            <div className="text-center space-y-3">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-sky-600 dark:text-[#38BDF8]">
                <ImagePlus className="h-8 w-8" />
              </div>
              <p className="text-base font-extrabold text-slate-900 dark:text-white">
                {t.dropImageHint}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Studio Highfield Chat Header */}
      <div className="relative z-20 px-4 sm:px-6 py-3.5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-[#0F172A]/80 backdrop-blur-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-[#38BDF8]/18 to-[#818CF8]/20 border border-[#38BDF8]/35 flex items-center justify-center text-sky-600 dark:text-[#38BDF8] shadow-[0_0_20px_-6px_rgba(56,189,248,0.45)] shrink-0">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {t.chatTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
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
                      className="h-7 w-7 rounded-full object-cover ring-2 ring-white dark:ring-[#0F172A]"
                    />
                  ) : (
                    <div className="h-7 w-7 rounded-full bg-[#38BDF8]/20 text-sky-700 dark:text-[#38BDF8] ring-2 ring-white dark:ring-[#0F172A] flex items-center justify-center text-[10px] font-bold">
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
            className="inline-flex items-center gap-2 rounded-2xl px-3 py-1.5 min-h-[38px] text-xs font-mono font-bold bg-emerald-500/10 hover:bg-emerald-500/18 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:border-emerald-400/60 transition-all cursor-pointer tabular-nums"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]" />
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
                className="absolute top-full end-0 mt-2.5 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl p-3 z-50"
              >
                <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-200/80 dark:border-white/10">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                    <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>{t.onlineUsersTitle}</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                      ({onlineParticipants.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlineDrawerOpen(false)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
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
                      className="w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors text-start cursor-pointer"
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
                            <div className="h-8 w-8 rounded-full bg-[#38BDF8]/15 text-sky-700 dark:text-[#38BDF8] flex items-center justify-center text-xs font-bold">
                              {member.display_name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="absolute bottom-0 end-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0F172A]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {member.display_name}
                          </p>
                          {member.username && (
                            <p dir="ltr" className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              @{member.username}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold shrink-0 ${
                          member.role === 'teacher'
                            ? 'text-sky-600 dark:text-[#38BDF8]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {member.role === 'teacher' ? t.roleTeacher : t.roleStudent}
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
            className="overflow-hidden border-b border-[#38BDF8]/25 bg-sky-50/80 dark:bg-[#0F172A]/90 backdrop-blur-md"
          >
            {pinnedMessages.slice(-2).map((pinned) => {
              const pinnedAuthor = authorMap.get(pinned.user_id);
              return (
                <div
                  key={pinned.id}
                  className="px-4 sm:px-6 py-2 flex items-center justify-between gap-3 border-b last:border-b-0 border-slate-200/60 dark:border-white/5"
                >
                  <button
                    type="button"
                    onClick={() => jumpToMessage(pinned.id)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-start group cursor-pointer"
                  >
                    <span className="h-6 w-6 rounded-lg bg-[#38BDF8]/15 text-sky-600 dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <Pin className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] font-extrabold text-sky-700 dark:text-[#38BDF8]">
                        {t.pinnedMessagesLabel} · {pinnedAuthor?.display_name || 'Member'}
                      </span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 truncate group-hover:text-sky-600 dark:group-hover:text-[#38BDF8] transition-colors">
                        {pinned.content.replace(/```[\s\S]*?```/g, '[Code]') || '[Image]'}
                      </p>
                    </div>
                  </button>
                  {currentUser.role === 'teacher' && (
                    <button
                      type="button"
                      onClick={() => handleTogglePin(pinned)}
                      title={t.unpinMessage}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                    >
                      <PinOff className="h-3.5 w-3.5" />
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
          className="h-full overflow-y-auto px-3.5 py-5 sm:px-6 space-y-1.5"
        >
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-16 w-2/3 rounded-2xl bg-slate-200/80 dark:bg-[#0F172A] ${
                    i % 2 === 0 ? 'ms-auto' : ''
                  }`}
                />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4">
              <div className="h-14 w-14 rounded-2xl bg-[#38BDF8]/12 border border-[#38BDF8]/30 flex items-center justify-center text-sky-600 dark:text-[#38BDF8] mb-4 shadow-[0_0_24px_-6px_rgba(56,189,248,0.45)]">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.noMessagesTitle}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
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
              const isOwn = msg.user_id === currentUser.id;
              const isTeacherSender = sender.role === 'teacher';
              const isOnline = onlineUserIds.has(msg.user_id);
              const canDelete = currentUser.role === 'teacher' || isOwn;
              const canEdit = isOwn && Boolean(msg.content);
              const canPin = currentUser.role === 'teacher';
              const parentMsg = msg.reply_to_id ? messageMap.get(msg.reply_to_id) : null;
              const parentSender = parentMsg ? authorMap.get(parentMsg.user_id) : null;
              const safeImgUrl = msg.image_url ? sanitizeHttpUrl(msg.image_url) : null;
              const reactionsEntries = Object.entries(msg.reactions || {}).filter(
                ([, users]) => Array.isArray(users) && users.length > 0,
              );

              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const msgDate = new Date(msg.created_at);
              const prevDate = prevMsg ? new Date(prevMsg.created_at) : null;
              const isNewDay =
                !prevDate || msgDate.toDateString() !== prevDate.toDateString();
              const isGrouped =
                !isNewDay &&
                prevMsg?.user_id === msg.user_id &&
                msgDate.getTime() - new Date(prevMsg.created_at).getTime() < 3 * 60 * 1000;

              const isHighlighted = highlightedMsgId === msg.id;
              const showActionToolbar = activeActionMsgId === msg.id;

              return (
                <React.Fragment key={msg.id}>
                  {isNewDay && (
                    <div className="flex items-center gap-3 py-3">
                      <div className="flex-1 h-px bg-slate-200/80 dark:bg-white/10" />
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                        {msgDate.toLocaleDateString()}
                      </span>
                      <div className="flex-1 h-px bg-slate-200/80 dark:bg-white/10" />
                    </div>
                  )}

                  <motion.div
                    ref={(el) => {
                      messageRefs.current[msg.id] = el;
                    }}
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                    className={`group relative flex items-end gap-2.5 ${
                      isOwn ? 'flex-row-reverse' : 'flex-row'
                    } ${isGrouped ? 'mt-0.5' : 'mt-3.5'}`}
                  >
                    {/* Clickable Avatar */}
                    <div className="relative h-9 w-9 shrink-0">
                      {!isGrouped && (
                        <button
                          type="button"
                          onClick={() => setSelectedAuthor(sender)}
                          className="relative h-9 w-9 rounded-full cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                        >
                          {sender.avatar_url ? (
                            <img
                              src={sender.avatar_url}
                              alt={sender.display_name}
                              referrerPolicy="no-referrer"
                              className={`h-9 w-9 rounded-full object-cover border ${
                                isTeacherSender
                                  ? 'border-[#38BDF8]/70 shadow-[0_0_12px_-2px_rgba(56,189,248,0.55)]'
                                  : 'border-slate-200 dark:border-white/15'
                              }`}
                            />
                          ) : (
                            <div
                              className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-extrabold border ${
                                isTeacherSender
                                  ? 'bg-[#38BDF8]/18 border-[#38BDF8]/50 text-sky-700 dark:text-[#38BDF8]'
                                  : 'bg-indigo-500/12 border-indigo-400/30 text-indigo-700 dark:text-[#818CF8]'
                              }`}
                            >
                              {(sender.display_name || 'U').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          {isOnline && (
                            <span
                              title={t.onlineNow}
                              className="absolute bottom-0 end-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#090D16]"
                            />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Message Bubble + Hover Action Dock */}
                    <div
                      className={`relative max-w-[84%] md:max-w-[68%] flex flex-col ${
                        isOwn ? 'items-end' : 'items-start'
                      }`}
                    >
                      {/* Floating Glass Action Bar (Hover on Desktop / Tap Trigger on Mobile) */}
                      <div
                        className={`mb-1 flex items-center gap-0.5 rounded-2xl px-1.5 py-1 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-slate-200/90 dark:border-white/15 shadow-lg transition-all duration-150 ${
                          showActionToolbar
                            ? 'opacity-100 pointer-events-auto translate-y-0'
                            : 'opacity-0 pointer-events-none translate-y-1 md:group-hover:opacity-100 md:group-hover:pointer-events-auto md:group-hover:translate-y-0'
                        }`}
                      >
                        {QUICK_EMOJIS.map((emoji) => {
                          const reacted = (msg.reactions?.[emoji] || []).includes(currentUser.id);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleToggleReaction(msg, emoji)}
                              className={`h-7 w-7 rounded-xl text-sm flex items-center justify-center transition-transform hover:scale-125 cursor-pointer ${
                                reacted ? 'bg-[#38BDF8]/20' : 'hover:bg-slate-100 dark:hover:bg-white/10'
                              }`}
                            >
                              {emoji}
                            </button>
                          );
                        })}

                        <span aria-hidden="true" className="mx-1 h-4 w-px bg-slate-200 dark:bg-white/15" />

                        <button
                          type="button"
                          onClick={() => {
                            setReplyTo(msg);
                            setActiveActionMsgId(null);
                            inputRef.current?.focus();
                          }}
                          title={t.replyTo}
                          className="h-7 px-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-[#38BDF8] hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(msg)}
                            title={t.editMessage}
                            className="h-7 px-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-[#818CF8] hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {canPin && (
                          <button
                            type="button"
                            onClick={() => handleTogglePin(msg)}
                            title={msg.is_pinned ? t.unpinMessage : t.pinMessage}
                            className={`h-7 px-2 rounded-xl flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                              msg.is_pinned
                                ? 'text-[#38BDF8] bg-[#38BDF8]/15'
                                : 'text-slate-600 dark:text-slate-300 hover:text-[#38BDF8] hover:bg-slate-100 dark:hover:bg-white/10'
                            }`}
                          >
                            {msg.is_pinned ? (
                              <PinOff className="h-3.5 w-3.5" />
                            ) : (
                              <Pin className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(msg.id)}
                            title={t.deleteMessage}
                            className="h-7 px-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Message Bubble Body */}
                      <div
                        onClick={() => {
                          if (window.innerWidth < 768) {
                            setActiveActionMsgId((cur) => (cur === msg.id ? null : msg.id));
                          }
                        }}
                        className={`w-full rounded-2xl px-4 py-2.5 space-y-1.5 backdrop-blur-xl transition-all duration-200 ${
                          isOwn
                            ? 'bg-gradient-to-br from-sky-50 to-indigo-50/80 dark:from-[#38BDF8]/14 dark:to-[#818CF8]/14 border border-sky-200/90 dark:border-[#38BDF8]/30 text-slate-900 dark:text-white shadow-sm'
                            : 'bg-slate-50/90 dark:bg-[#0F172A]/85 border border-slate-200/90 dark:border-white/10 text-slate-900 dark:text-slate-100 shadow-xs hover:border-slate-300 dark:hover:border-white/20'
                        } ${
                          isHighlighted
                            ? 'ring-2 ring-[#38BDF8] shadow-[0_0_28px_-4px_rgba(56,189,248,0.65)]'
                            : ''
                        }`}
                      >
                        {!isGrouped && (
                          <div className="flex items-center justify-between gap-4 text-[11px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedAuthor(sender);
                              }}
                              className="flex items-center gap-1.5 min-w-0 hover:underline cursor-pointer"
                            >
                              <span className="font-extrabold text-slate-900 dark:text-white truncate">
                                {sender.display_name}
                              </span>
                              {isTeacherSender ? (
                                <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold bg-gradient-to-r from-[#38BDF8]/20 to-[#818CF8]/25 text-sky-700 dark:text-[#38BDF8] border border-[#38BDF8]/35 shadow-[0_0_12px_-3px_rgba(56,189,248,0.5)] shrink-0">
                                  <ShieldCheck className="h-2.5 w-2.5" />
                                  <span>{t.roleTeacher}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 dark:text-[#818CF8] shrink-0">
                                  <GraduationCap className="h-2.5 w-2.5" />
                                  <span>{t.roleStudent}</span>
                                </span>
                              )}
                            </button>

                            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                              {msg.is_pinned && (
                                <Pin className="h-3 w-3 text-[#38BDF8]" />
                              )}
                              <span>
                                {msgDate.toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Clickable Quoted Reply Preview */}
                        {msg.reply_to_id && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (parentMsg) jumpToMessage(parentMsg.id);
                            }}
                            className="w-full text-start rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/[0.07] dark:hover:bg-white/[0.08] px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 border-s-2 border-[#38BDF8] transition-colors cursor-pointer"
                          >
                            <span className="font-bold text-sky-700 dark:text-[#38BDF8]">
                              {parentSender?.display_name || 'Member'}:{' '}
                            </span>
                            <span className="line-clamp-1">
                              {parentMsg
                                ? parentMsg.content.replace(/```[\s\S]*?```/g, '[Code]') || '[Image]'
                                : t.quotedMessageMissing}
                            </span>
                          </button>
                        )}

                        {/* Attached Image */}
                        {safeImgUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxUrl(safeImgUrl);
                            }}
                            className="block rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 hover:opacity-95 transition-opacity cursor-zoom-in"
                          >
                            <img
                              src={safeImgUrl}
                              alt="Chat attachment"
                              referrerPolicy="no-referrer"
                              className="max-h-64 object-cover"
                            />
                          </button>
                        )}

                        {/* Message Content OR Inline Editor */}
                        {editingMsgId === msg.id ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="space-y-2 pt-1"
                          >
                            <textarea
                              rows={3}
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') setEditingMsgId(null);
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSaveEdit(msg);
                                }
                              }}
                              className="w-full rounded-xl bg-white dark:bg-[#090D16] border border-[#38BDF8]/50 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingMsgId(null)}
                                className="rounded-lg px-3 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                              >
                                {t.cancel}
                              </button>
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => handleSaveEdit(msg)}
                                className="inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold bg-[#38BDF8] text-[#090D16] hover:brightness-110 cursor-pointer disabled:opacity-50"
                              >
                                {savingEdit ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                                <span>{t.save}</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          msg.content && (
                            <MessageContentRenderer
                              content={msg.content}
                              copyLabel={t.copyCode}
                              copiedLabel={t.copiedCode}
                            />
                          )
                        )}

                        {/* Footer row: Quick Mobile Action Toggle + Edited tag + Grouped Timestamp */}
                        <div className="flex items-center justify-between gap-3 pt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveActionMsgId((cur) => (cur === msg.id ? null : msg.id));
                              }}
                              aria-label={t.reactWithEmoji}
                              className="md:hidden inline-flex items-center gap-1 hover:text-[#38BDF8] transition-colors cursor-pointer"
                            >
                              <SmilePlus className="h-3.5 w-3.5" />
                            </button>
                            {msg.edited_at && (
                              <span className="italic opacity-80">({t.editedTag})</span>
                            )}
                          </div>

                          {isGrouped && (
                            <span className="font-mono tabular-nums">
                              {msgDate.toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Emoji Reaction Pills */}
                      {reactionsEntries.length > 0 && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1">
                          {reactionsEntries.map(([emoji, users]) => {
                            const hasReacted = users.includes(currentUser.id);
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => handleToggleReaction(msg, emoji)}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-mono font-bold border transition-all cursor-pointer tabular-nums ${
                                  hasReacted
                                    ? 'bg-[#38BDF8]/18 border-[#38BDF8]/55 text-sky-700 dark:text-[#38BDF8] shadow-[0_0_12px_-3px_rgba(56,189,248,0.45)]'
                                    : 'bg-white/90 dark:bg-[#0F172A]/90 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#38BDF8]/40'
                                }`}
                              >
                                <span>{emoji}</span>
                                <span className="text-[11px]">{users.length}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                </React.Fragment>
              );
            })
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Floating Scroll-to-Bottom Button with Unread Counter */}
        <AnimatePresence>
          {!isNearBottom && (
            <motion.button
              type="button"
              initial={{opacity: 0, y: 12, scale: 0.9}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.9}}
              transition={{duration: 0.18}}
              onClick={() => scrollToBottom('smooth')}
              aria-label={t.scrollToBottom}
              className="absolute bottom-4 end-4 z-20 inline-flex items-center gap-2 rounded-full h-10 px-3.5 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-[#38BDF8]/45 text-slate-900 dark:text-white shadow-[0_12px_28px_-6px_rgba(56,189,248,0.4)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <ChevronDown className="h-4 w-4 text-[#38BDF8]" />
              {unreadWhileScrolled > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-[#38BDF8] to-[#818CF8] text-[#090D16] font-mono text-[11px] font-extrabold flex items-center justify-center tabular-nums">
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
            className="overflow-hidden px-5 py-1.5 bg-slate-50/75 dark:bg-[#0F172A]/75 border-t border-slate-200/60 dark:border-white/5 flex items-center gap-2 text-xs text-sky-700 dark:text-[#38BDF8]"
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] animate-bounce [animation-delay:-0.25s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] animate-bounce [animation-delay:-0.12s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#818CF8] animate-bounce" />
            </span>
            <span className="font-semibold truncate">
              {typingUsers.length === 1
                ? `${typingUsers[0].name} ${t.typingSingle}`
                : `${typingUsers.map((u) => u.name).slice(0, 2).join(' · ')} ${t.typingMultiple}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="p-3 md:p-4 border-t border-slate-200/80 dark:border-white/10 space-y-2.5 bg-slate-50/90 dark:bg-[#0F172A]/90 backdrop-blur-xl"
      >
        {replyTo && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#38BDF8]/10 border border-[#38BDF8]/35 px-3.5 py-2 text-xs">
            <div className="min-w-0 flex items-center gap-2 border-s-2 border-[#38BDF8] ps-2.5">
              <span className="truncate text-slate-700 dark:text-slate-200">
                {t.replyTo}{' '}
                <strong className="text-sky-700 dark:text-[#38BDF8]">
                  {authorMap.get(replyTo.user_id)?.display_name || 'Member'}
                </strong>
                : {replyTo.content.replace(/```[\s\S]*?```/g, '[Code]') || '[Image]'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label={t.cancelReply}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
              className="h-20 w-20 rounded-xl object-cover border border-[#38BDF8]/60 shadow-md"
            />
            <button
              type="button"
              onClick={() => setPendingImageUrl(null)}
              className="absolute -top-2 -end-2 h-6 w-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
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
                disabled={uploadingImage}
                aria-label={t.uploadImage}
                title={t.uploadImage}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[#38BDF8]/60 hover:text-sky-600 dark:hover:text-[#38BDF8] transition-all cursor-pointer shrink-0"
              >
                {uploadingImage ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#38BDF8]" />
                ) : (
                  <ImagePlus className="h-5 w-5" />
                )}
              </button>
            </>
          )}

          {/* Code Snippet Sharing Button </> */}
          <button
            type="button"
            onClick={() => setCodeModalOpen(true)}
            aria-label={t.shareCodeSnippet}
            title={t.shareCodeSnippet}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/10 text-indigo-600 dark:text-[#818CF8] hover:border-[#818CF8]/70 hover:bg-indigo-50/70 dark:hover:bg-[#818CF8]/12 transition-all cursor-pointer shrink-0"
          >
            <Code2 className="h-5 w-5" />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => handleComposerTextChange(e.target.value)}
            onPaste={handlePaste}
            placeholder={t.messagePlaceholder}
            className="flex-1 min-h-[44px] rounded-2xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/10 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 dark:focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/20 focus:outline-none transition-all"
          />

          <button
            type="submit"
            disabled={sending || (!text.trim() && !pendingImageUrl)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl px-4 md:px-5 font-extrabold text-sm bg-gradient-to-r from-sky-500 to-indigo-600 dark:from-[#38BDF8] dark:to-[#818CF8] text-white dark:text-[#090D16] shadow-[0_10px_24px_-6px_rgba(56,189,248,0.45)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 cursor-pointer shrink-0"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4 rtl:rotate-180" />
            )}
            <span className="hidden sm:inline">{t.send}</span>
          </button>
        </div>
      </form>

      {/* Code Snippet Composer Modal */}
      <AnimatePresence>
        {codeModalOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D16]/75 backdrop-blur-sm p-4"
          >
            <motion.form
              initial={{opacity: 0, y: 14, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 10, scale: 0.96}}
              onSubmit={handleSendCodeSnippet}
              className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/15 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#818CF8]/15 border border-[#818CF8]/35 flex items-center justify-center text-indigo-600 dark:text-[#818CF8]">
                    <Code2 className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {t.shareCodeSnippet}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCodeModalOpen(false)}
                  className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.codeLanguageLabel}
                </label>
                <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-white/10">
                  {CODE_LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCodeLang(lang)}
                      className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold uppercase transition-all cursor-pointer ${
                        codeLang === lang
                          ? 'bg-gradient-to-r from-[#38BDF8] to-[#818CF8] text-[#090D16] shadow'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-slate-900 dark:text-white focus:border-[#38BDF8] focus:outline-none"
              />

              <textarea
                dir="ltr"
                required
                rows={8}
                value={codeBody}
                onChange={(e) => setCodeBody(e.target.value)}
                placeholder={t.codeContentPlaceholder}
                className="w-full rounded-2xl bg-[#090D16] border border-slate-700/70 p-3.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none leading-relaxed"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCodeModalOpen(false)}
                  className="min-h-[42px] rounded-xl px-4 text-xs font-bold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={sending || !codeBody.trim()}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-extrabold bg-gradient-to-r from-[#38BDF8] to-[#818CF8] text-[#090D16] hover:brightness-110 disabled:opacity-50 cursor-pointer"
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D16]/90 backdrop-blur-md p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label={t.close}
              className="fixed top-4 end-4 min-h-[42px] min-w-[42px] flex items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer"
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
