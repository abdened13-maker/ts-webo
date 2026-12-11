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
import type {ChatAuthor, ChatMessage, UserRole} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {getRoleLabel, isManagerRole} from '../../lib/roles';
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

function getBubbleCornerClasses(
  isOwn: boolean,
  isGroupStart: boolean,
  isGroupEnd: boolean,
): string {
  if (isGroupStart && isGroupEnd) {
    return 'rounded-[22px]';
  }
  if (isOwn) {
    if (isGroupStart) return 'rounded-[22px] rounded-ee-[7px]';
    if (isGroupEnd) return 'rounded-[22px] rounded-se-[7px]';
    return 'rounded-[22px] rounded-se-[7px] rounded-ee-[7px]';
  }
  if (isGroupStart) return 'rounded-[22px] rounded-es-[7px]';
  if (isGroupEnd) return 'rounded-[22px] rounded-ss-[7px]';
  return 'rounded-[22px] rounded-ss-[7px] rounded-es-[7px]';
}

interface ChatMessageItemProps {
  msg: ChatMessage;
  sender: ChatAuthor;
  parentMsg: ChatMessage | null;
  parentSender: ChatAuthor | null;
  currentUserId: string;
  currentUserRole: UserRole;
  isOnline: boolean;
  isNewDay: boolean;
  isGroupStart: boolean;
  isGroupEnd: boolean;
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
    isGroupStart,
    isGroupEnd,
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
    const isTeacherSender = isManagerRole(sender.role);
    const canDelete = isManagerRole(currentUserRole) || isOwn;
    const canEdit = isOwn && Boolean(msg.content);
    const canPin = isManagerRole(currentUserRole);
    const safeImgUrl = msg.image_url ? sanitizeHttpUrl(msg.image_url) : null;
    const safeAudioUrl = msg.audio_url ? sanitizeHttpUrl(msg.audio_url) : null;
    const reactionsEntries = Object.entries(msg.reactions || {}).filter(
      ([, users]) => Array.isArray(users) && users.length > 0,
    );
    const msgDate = new Date(msg.created_at);
    const formattedTime = msgDate.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const bubbleCorners = getBubbleCornerClasses(isOwn, isGroupStart, isGroupEnd);

    return (
      <>
        {isNewDay && (
          <div className="flex items-center justify-center gap-3 py-3.5">
            <div className="flex-1 h-px bg-black/[0.08] dark:bg-white/[0.1]" />
            <span className="rounded-full px-3.5 py-1 bg-white/75 dark:bg-white/[0.08] backdrop-blur-md border border-black/[0.08] dark:border-white/[0.12] text-[11px] font-mono text-[#5C5C66] dark:text-[#B4BAC9] tabular-nums shadow-xs">
              {msgDate.toLocaleDateString()}
            </span>
            <div className="flex-1 h-px bg-black/[0.08] dark:bg-white/[0.1]" />
          </div>
        )}

        <motion.div
          ref={(el) => registerRef(msg.id, el)}
          initial={{opacity: 0, y: 8, scale: 0.985}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{type: 'spring', stiffness: 460, damping: 34, mass: 0.85}}
          className={`group relative flex items-end gap-2 ${
            isOwn ? 'flex-row-reverse' : 'flex-row'
          } ${isGroupStart ? 'mt-3.5' : 'mt-0.5'}`}
        >
          {/* Instagram-style Bottom-Aligned Avatar on Last Message of Streak */}
          {!isOwn && (
            <div className="relative h-8 w-8 shrink-0">
              {isGroupEnd && (
                <button
                  type="button"
                  onClick={() => onSelectAuthor(sender)}
                  aria-label={sender.display_name}
                  className="relative h-8 w-8 rounded-full cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C200] dark:focus-visible:ring-[#F5D900]"
                >
                  {sender.avatar_url ? (
                    <img
                      src={sender.avatar_url}
                      alt={sender.display_name}
                      referrerPolicy="no-referrer"
                      className={`h-8 w-8 rounded-full object-cover border ${
                        isTeacherSender
                          ? 'border-[#E6C200] dark:border-[#F5D900]'
                          : 'border-black/10 dark:border-white/15'
                      }`}
                    />
                  ) : (
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-extrabold border ${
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
          )}

          {/* Message Stack + Subtle Sender Label + Bubble + Reactions */}
          <div
            className={`relative max-w-[85%] sm:max-w-[74%] md:max-w-[66%] min-w-0 flex flex-col ${
              isOwn ? 'items-end' : 'items-start'
            }`}
          >
            {/* Quiet Unboxed Sender Name + Role on Group Start (Instagram Group DM Style) */}
            {!isOwn && isGroupStart && (
              <div className="flex items-center gap-1.5 px-2.5 pb-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => onSelectAuthor(sender)}
                  className="inline-flex items-center gap-1.5 min-w-0 hover:underline cursor-pointer"
                >
                  <span className="font-bold text-[#171717] dark:text-[#E5E5E5] truncate max-w-[160px]">
                    {sender.display_name}
                  </span>
                  {isTeacherSender ? (
                    <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] shrink-0">
                      <ShieldCheck className="h-2.5 w-2.5" />
                      <span>{getRoleLabel(sender.role, t)}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#777777] dark:text-[#A3A3A3] shrink-0">
                      <GraduationCap className="h-2.5 w-2.5" />
                      <span>{t.roleStudent}</span>
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* Floating Frosted Glass Action Dock (Zero-Jitter Overlay) */}
            <div
              className={`ios-glass-menu absolute -top-10 ${
                isOwn ? 'end-0' : 'start-0'
              } z-30 flex items-center gap-0.5 rounded-2xl px-1.5 py-1 transition-all duration-150 ${
                showActionToolbar
                  ? 'opacity-100 pointer-events-auto translate-y-0 scale-100'
                  : 'opacity-0 pointer-events-none translate-y-1 scale-95 md:group-hover:opacity-100 md:group-hover:pointer-events-auto md:group-hover:translate-y-0 md:group-hover:scale-100'
              }`}
            >
              {QUICK_EMOJIS.map((emoji) => {
                const reacted = (msg.reactions?.[emoji] || []).includes(currentUserId);
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onToggleReaction(msg, emoji)}
                    className={`min-h-[34px] min-w-[34px] rounded-xl text-sm flex items-center justify-center transition-transform hover:scale-125 active:scale-95 cursor-pointer ${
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
                aria-label={t.replyTo}
                className="min-h-[34px] min-w-[34px] px-2 rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <Reply className="h-3.5 w-3.5" />
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => onStartEdit(msg)}
                  title={t.editMessage}
                  aria-label={t.editMessage}
                  className="min-h-[34px] min-w-[34px] px-2 rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}

              {canPin && (
                <button
                  type="button"
                  onClick={() => onTogglePin(msg)}
                  title={msg.is_pinned ? t.unpinMessage : t.pinMessage}
                  aria-label={msg.is_pinned ? t.unpinMessage : t.pinMessage}
                  className={`min-h-[34px] min-w-[34px] px-2 rounded-xl flex items-center justify-center cursor-pointer ${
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
                  aria-label={t.deleteMessage}
                  className="min-h-[34px] min-w-[34px] px-2 rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Frosted Liquid Glass Bubble */}
            <div
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  onToggleActionToolbar(msg.id);
                }
              }}
              className={`max-w-full ${bubbleCorners} px-3.5 py-2.5 space-y-1.5 transition-all duration-200 ${
                isOwn
                  ? 'ios-chat-bubble-own text-white'
                  : 'ios-chat-bubble-other text-[#141416] dark:text-white'
              } ${isHighlighted ? 'ring-2 ring-[#E6C200] dark:ring-[#F5D900]' : ''}`}
            >
              {/* Clickable Quoted Reply Preview */}
              {msg.reply_to_id && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (parentMsg) onJumpToMessage(parentMsg.id);
                  }}
                  className={`w-full text-start rounded-xl px-2.5 py-1.5 text-xs border-s-2 transition-colors cursor-pointer ${
                    isOwn
                      ? 'bg-white/16 hover:bg-white/24 text-white border-white/80'
                      : 'bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.07] dark:hover:bg-white/[0.11] text-[#141416] dark:text-[#E5E5E5] border-[#E6C200] dark:border-[#F5D900]'
                  }`}
                >
                  <span
                    className={`font-bold ${
                      isOwn ? 'text-blue-100' : 'text-[#B89B00] dark:text-[#F5D900]'
                    }`}
                  >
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
                  className="block max-w-full rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 hover:opacity-95 transition-opacity cursor-zoom-in"
                >
                  <img
                    src={safeImgUrl}
                    alt="Chat attachment"
                    referrerPolicy="no-referrer"
                    className="max-h-64 w-auto max-w-full object-cover"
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
                <div onClick={(e) => e.stopPropagation()} className="space-y-2 pt-1 min-w-[220px]">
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
                      className="liquid-btn liquid-btn-glass min-h-[38px] rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => onSaveEdit(msg)}
                      className="liquid-btn liquid-btn-primary min-h-[38px] inline-flex items-center gap-1 rounded-xl px-3.5 text-xs font-bold cursor-pointer disabled:opacity-50"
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

              {/* Compact Footer Metadata Row (Quiet Time + Pin/Edited + Mobile Quick Reaction) */}
              <div
                className={`flex items-center justify-between gap-3 pt-0.5 text-[10px] ${
                  isOwn ? 'text-blue-100/90' : 'text-[#5C5C66] dark:text-[#A4A4B0]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleActionToolbar(msg.id);
                    }}
                    aria-label={t.reactWithEmoji}
                    className={`md:hidden min-h-[28px] min-w-[28px] -ms-1 inline-flex items-center justify-center rounded-lg active:scale-90 transition-all cursor-pointer ${
                      isOwn
                        ? 'text-blue-100 hover:text-white'
                        : 'text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#B89B00] dark:hover:text-[#F5D900]'
                    }`}
                  >
                    <SmilePlus className="h-3.5 w-3.5" />
                  </button>
                  {msg.is_pinned && (
                    <Pin
                      className={`h-3 w-3 ${
                        isOwn ? 'text-yellow-300' : 'text-[#B89B00] dark:text-[#F5D900]'
                      }`}
                    />
                  )}
                  {msg.edited_at && <span className="italic opacity-85">({t.editedTag})</span>}
                </div>

                {(isGroupEnd || msg.is_pinned || showActionToolbar) && (
                  <span className="font-mono tabular-nums opacity-90 ms-auto">{formattedTime}</span>
                )}
              </div>
            </div>

            {/* Instagram-Style Frosted Reaction Pills */}
            {reactionsEntries.length > 0 && (
              <div className="-mt-1.5 relative z-10 flex flex-wrap items-center gap-1 px-2">
                {reactionsEntries.map(([emoji, users]) => {
                  const hasReacted = users.includes(currentUserId);
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onToggleReaction(msg, emoji)}
                      className={`min-h-[26px] inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-mono font-bold backdrop-blur-md border shadow-xs transition-transform hover:scale-105 active:scale-95 cursor-pointer tabular-nums ${
                        hasReacted
                          ? 'bg-[#E6C200]/26 dark:bg-[#F5D900]/22 border-[#E6C200]/70 dark:border-[#F5D900]/55 text-[#141416] dark:text-[#F5D900]'
                          : 'bg-white/85 dark:bg-[#191F2E]/82 border-black/10 dark:border-white/16 text-[#141416] dark:text-[#E5E5E5] hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/45'
                      }`}
                    >
                      <span>{emoji}</span>
                      {users.length > 1 && <span className="text-[10px]">{users.length}</span>}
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
