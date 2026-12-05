import React from 'react';
import {motion} from 'motion/react';
import {
  Check,
  GraduationCap,
  Loader2,
  Pencil,
  Pin,
  PinOff,
  Reply,
  ShieldCheck,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import type {ChatAuthor, ChatMessage} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {sanitizeHttpUrl} from '../../lib/sanitize';
import {MessageContentRenderer} from './ChatCodeBlock';
import {VoiceMessagePlayer} from './VoiceMessagePlayer';

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '💡', '👏'] as const;

export function getMessagePreviewText(
  msg: ChatMessage | null | undefined,
  t: TranslationDict,
): string {
  if (!msg) return t.quotedMessageMissing;
  const textPart = msg.content.replace(/```[\s\S]*?```/g, '[Code]').trim();
  if (textPart) return textPart;
  if (msg.audio_url) return `🎤 ${t.voiceMessageLabel}`;
  if (msg.image_url) return '[Image]';
  return t.quotedMessageMissing;
}

interface ChatMessageItemProps {
  msg: ChatMessage;
  sender: ChatAuthor;
  parentMsg: ChatMessage | null;
  parentSender: ChatAuthor | null;
  currentUserId: string;
  currentUserRole: 'teacher' | 'student';
  isOnline: boolean;
  isNewDay: boolean;
  isGrouped: boolean;
  isHighlighted: boolean;
  showActionToolbar: boolean;
  isEditing: boolean;
  editingText: string;
  savingEdit: boolean;
  t: TranslationDict;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
  onSelectAuthor: (author: ChatAuthor) => void;
  onJumpToMessage: (id: string) => void;
  onToggleReaction: (msg: ChatMessage, emoji: string) => void;
  onReply: (msg: ChatMessage) => void;
  onStartEdit: (msg: ChatMessage) => void;
  onEditingTextChange: (value: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (msg: ChatMessage) => void;
  onTogglePin: (msg: ChatMessage) => void;
  onDelete: (id: string) => void;
  onToggleActionToolbar: (id: string) => void;
  onOpenLightbox: (url: string) => void;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = React.memo(
  ({
    msg,
    sender,
    parentMsg,
    parentSender,
    currentUserId,
    currentUserRole,
    isOnline,
    isNewDay,
    isGrouped,
    isHighlighted,
    showActionToolbar,
    isEditing,
    editingText,
    savingEdit,
    t,
    registerRef,
    onSelectAuthor,
    onJumpToMessage,
    onToggleReaction,
    onReply,
    onStartEdit,
    onEditingTextChange,
    onCancelEdit,
    onSaveEdit,
    onTogglePin,
    onDelete,
    onToggleActionToolbar,
    onOpenLightbox,
  }) => {
    const isOwn = msg.user_id === currentUserId;
    const isTeacherSender = sender.role === 'teacher';
    const canDelete = currentUserRole === 'teacher' || isOwn;
    const canEdit = isOwn && Boolean(msg.content);
    const canPin = currentUserRole === 'teacher';
    const safeImgUrl = msg.image_url ? sanitizeHttpUrl(msg.image_url) : null;
    const safeAudioUrl = msg.audio_url ? sanitizeHttpUrl(msg.audio_url) : null;
    const reactionsEntries = Object.entries(msg.reactions || {}).filter(
      ([, users]) => Array.isArray(users) && users.length > 0,
    );
    const msgDate = new Date(msg.created_at);

    return (
      <>
        {isNewDay && (
          <div className="flex items-center gap-3 py-3">
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
            <span className="rounded-full px-3 py-1 bg-[#F7F7F7] dark:bg-[#171717] border border-black/10 dark:border-white/10 text-[11px] font-mono text-[#777777] dark:text-[#A3A3A3] tabular-nums">
              {msgDate.toLocaleDateString()}
            </span>
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
          </div>
        )}

        <motion.div
          ref={(el) => registerRef(msg.id, el)}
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
                onClick={() => onSelectAuthor(sender)}
                className="relative h-9 w-9 rounded-full cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C200] dark:focus-visible:ring-[#F5D900]"
              >
                {sender.avatar_url ? (
                  <img
                    src={sender.avatar_url}
                    alt={sender.display_name}
                    referrerPolicy="no-referrer"
                    className={`h-9 w-9 rounded-full object-cover border ${
                      isTeacherSender
                        ? 'border-[#E6C200] dark:border-[#F5D900]'
                        : 'border-black/10 dark:border-white/15'
                    }`}
                  />
                ) : (
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-extrabold border ${
                      isTeacherSender
                        ? 'bg-[#E6C200]/20 dark:bg-[#F5D900]/18 border-[#E6C200]/55 dark:border-[#F5D900]/45 text-[#171717] dark:text-[#F5D900]'
                        : 'bg-[#F7F7F7] dark:bg-[#171717] border-black/10 dark:border-white/15 text-[#171717] dark:text-white'
                    }`}
                  >
                    {(sender.display_name || 'U').slice(0, 2).toUpperCase()}
                  </div>
                )}
                {isOnline && (
                  <span
                    title={t.onlineNow}
                    className="absolute bottom-0 end-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-[#FFFFFF] dark:ring-[#090909]"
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
            {/* Floating Action Bar */}
            <div
              className={`ds-popover mb-1 flex items-center gap-0.5 rounded-2xl px-1.5 py-1 transition-all duration-150 ${
                showActionToolbar
                  ? 'opacity-100 pointer-events-auto translate-y-0'
                  : 'opacity-0 pointer-events-none translate-y-1 md:group-hover:opacity-100 md:group-hover:pointer-events-auto md:group-hover:translate-y-0'
              }`}
            >
              {QUICK_EMOJIS.map((emoji) => {
                const reacted = (msg.reactions?.[emoji] || []).includes(currentUserId);
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onToggleReaction(msg, emoji)}
                    className={`min-h-[34px] min-w-[34px] rounded-xl text-sm flex items-center justify-center transition-transform hover:scale-125 cursor-pointer ${
                      reacted
                        ? 'bg-[#E6C200]/25 dark:bg-[#F5D900]/25'
                        : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {emoji}
                  </button>
                );
              })}

              <span aria-hidden="true" className="mx-1 h-4 w-px bg-black/10 dark:bg-white/15" />

              <button
                type="button"
                onClick={() => onReply(msg)}
                title={t.replyTo}
                className="min-h-[34px] min-w-[34px] px-2 rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer"
              >
                <Reply className="h-3.5 w-3.5" />
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => onStartEdit(msg)}
                  title={t.editMessage}
                  className="min-h-[34px] min-w-[34px] px-2 rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}

              {canPin && (
                <button
                  type="button"
                  onClick={() => onTogglePin(msg)}
                  title={msg.is_pinned ? t.unpinMessage : t.pinMessage}
                  className={`min-h-[34px] min-w-[34px] px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
                    msg.is_pinned
                      ? 'text-[#B89B00] dark:text-[#F5D900] bg-[#E6C200]/18 dark:bg-[#F5D900]/16'
                      : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {msg.is_pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(msg.id)}
                  title={t.deleteMessage}
                  className="min-h-[34px] min-w-[34px] px-2 rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Message Bubble Body */}
            <div
              onClick={() => {
                if (window.innerWidth < 768) {
                  onToggleActionToolbar(msg.id);
                }
              }}
              className={`w-full rounded-2xl px-4 py-2.5 space-y-1.5 transition-all duration-200 ${
                isOwn
                  ? 'bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/45 dark:border-[#F5D900]/35 text-[#171717] dark:text-white shadow-xs'
                  : 'bg-[#F7F7F7] dark:bg-[#171717] border border-black/10 dark:border-white/10 text-[#171717] dark:text-white shadow-xs hover:border-black/20 dark:hover:border-white/20'
              } ${
                isHighlighted
                  ? 'ring-2 ring-[#E6C200] dark:ring-[#F5D900]'
                  : ''
              }`}
            >
              {!isGrouped && (
                <div className="flex items-center justify-between gap-4 text-[11px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAuthor(sender);
                    }}
                    className="flex items-center gap-1.5 min-w-0 hover:underline cursor-pointer"
                  >
                    <span className="font-extrabold text-[#171717] dark:text-white truncate">
                      {sender.display_name}
                    </span>
                    {isTeacherSender ? (
                      <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] shrink-0">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        <span>{t.roleTeacher}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#777777] dark:text-[#A3A3A3] shrink-0">
                        <GraduationCap className="h-2.5 w-2.5" />
                        <span>{t.roleStudent}</span>
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#777777] dark:text-[#A3A3A3] tabular-nums shrink-0">
                    {msg.is_pinned && <Pin className="h-3 w-3 text-[#B89B00] dark:text-[#F5D900]" />}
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
                    if (parentMsg) onJumpToMessage(parentMsg.id);
                  }}
                  className="w-full text-start rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] px-3 py-1.5 text-xs text-[#171717] dark:text-[#E5E5E5] border-s-2 border-[#E6C200] dark:border-[#F5D900] transition-colors cursor-pointer"
                >
                  <span className="font-bold text-[#B89B00] dark:text-[#F5D900]">
                    {parentSender?.display_name || 'Member'}:{' '}
                  </span>
                  <span className="line-clamp-1">{getMessagePreviewText(parentMsg, t)}</span>
                </button>
              )}

              {/* Attached Image */}
              {safeImgUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLightbox(safeImgUrl);
                  }}
                  className="block rounded-xl overflow-hidden border border-black/10 dark:border-white/10 hover:opacity-95 transition-opacity cursor-zoom-in"
                >
                  <img
                    src={safeImgUrl}
                    alt="Chat attachment"
                    referrerPolicy="no-referrer"
                    className="max-h-64 object-cover"
                  />
                </button>
              )}

              {/* Voice Message Player */}
              {safeAudioUrl && (
                <VoiceMessagePlayer
                  messageId={msg.id}
                  audioUrl={safeAudioUrl}
                  initialDuration={msg.audio_duration}
                  isOwn={isOwn}
                  label={t.voiceMessageLabel}
                />
              )}

              {/* Message Content OR Inline Editor */}
              {isEditing ? (
                <div onClick={(e) => e.stopPropagation()} className="space-y-2 pt-1">
                  <textarea
                    rows={3}
                    value={editingText}
                    onChange={(e) => onEditingTextChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') onCancelEdit();
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        onSaveEdit(msg);
                      }
                    }}
                    className="ds-input w-full rounded-xl px-3 py-2 text-base sm:text-sm"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={onCancelEdit}
                      className="liquid-btn liquid-btn-glass min-h-[40px] rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => onSaveEdit(msg)}
                      className="liquid-btn liquid-btn-primary min-h-[40px] inline-flex items-center gap-1 rounded-xl px-3.5 text-xs font-bold cursor-pointer disabled:opacity-50"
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
              <div className="flex items-center justify-between gap-3 pt-0.5 text-[10px] text-[#777777] dark:text-[#A3A3A3]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleActionToolbar(msg.id);
                    }}
                    aria-label={t.reactWithEmoji}
                    className="md:hidden min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:text-[#B89B00] dark:hover:text-[#F5D900] transition-colors cursor-pointer"
                  >
                    <SmilePlus className="h-4 w-4" />
                  </button>
                  {msg.edited_at && <span className="italic opacity-80">({t.editedTag})</span>}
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
                  const hasReacted = users.includes(currentUserId);
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onToggleReaction(msg, emoji)}
                      className={`min-h-[32px] inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-mono font-bold border transition-all cursor-pointer tabular-nums ${
                        hasReacted
                          ? 'bg-[#E6C200]/22 dark:bg-[#F5D900]/18 border-[#E6C200]/60 dark:border-[#F5D900]/55 text-[#171717] dark:text-[#F5D900]'
                          : 'bg-[#F7F7F7] dark:bg-[#171717] border-black/10 dark:border-white/10 text-[#171717] dark:text-[#E5E5E5] hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/45'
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
      </>
    );
  },
);

ChatMessageItem.displayName = 'ChatMessageItem';
