import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {X} from 'lucide-react';
import type {NotificationItem} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {
  formatExactNotifTime,
  formatRelativeNotifTime,
  getNotificationEventMeta,
} from '../../lib/notificationMeta';

interface NotificationToastStackProps {
  items: NotificationItem[];
  t: TranslationDict;
  onDismiss: (id: string) => void;
  onSelect: (item: NotificationItem) => void;
}

export const NotificationToastStack: React.FC<NotificationToastStackProps> = ({
  items,
  t,
  onDismiss,
  onSelect,
}) => {
  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-20 end-3 sm:end-6 z-50 w-[min(360px,calc(100vw-1.5rem))] flex flex-col gap-2.5 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => {
          const meta = getNotificationEventMeta(item.type, t);
          const EventIcon = meta.Icon;
          const relTime = formatRelativeNotifTime(item.created_at, t);
          const exactTime = formatExactNotifTime(item.created_at);

          return (
            <motion.div
              key={item.id}
              initial={{opacity: 0, x: 24, scale: 0.96}}
              animate={{opacity: 1, x: 0, scale: 1}}
              exit={{opacity: 0, x: 24, scale: 0.95}}
              transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
              className={`ds-popover pointer-events-auto group relative overflow-hidden rounded-2xl border ${meta.glowClass}`}
            >
              {/* Subtle brand yellow accent hairline */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[2px] bg-[#E6C200] dark:bg-[#F5D900]"
              />

              <div className="p-3.5 flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex-1 min-w-0 flex items-start gap-3 text-start cursor-pointer"
                >
                  {/* Sender avatar or event icon */}
                  <div className="relative shrink-0">
                    {item.actor_avatar ? (
                      <img
                        src={item.actor_avatar}
                        alt={item.actor_name || meta.label}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-xl object-cover border border-black/10 dark:border-white/15"
                      />
                    ) : (
                      <div
                        className={`h-10 w-10 rounded-xl border flex items-center justify-center ${meta.badgeClass}`}
                      >
                        <EventIcon className="h-4.5 w-4.5" />
                      </div>
                    )}
                    <span
                      className={`absolute -bottom-1 -end-1 h-5 w-5 rounded-lg border flex items-center justify-center bg-[#FFFFFF] dark:bg-[#090909] ${meta.badgeClass}`}
                    >
                      <EventIcon className="h-2.5 w-2.5" />
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B89B00] dark:text-[#F5D900] truncate">
                        {meta.label}
                      </span>
                      <span
                        title={exactTime}
                        className="text-[10px] font-mono text-[#777777] dark:text-[#A3A3A3] shrink-0"
                      >
                        {relTime}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-extrabold text-[#171717] dark:text-white truncate">
                      {item.title}
                    </p>
                    {item.body && (
                      <p className="mt-0.5 text-[11px] text-[#777777] dark:text-[#A3A3A3] line-clamp-2 leading-relaxed">
                        {item.body}
                      </p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDismiss(item.id)}
                  aria-label={t.close}
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#777777] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
