import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  Bell,
  Check,
  CheckCheck,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type {Language, NotificationItem} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {
  formatExactNotifTime,
  formatRelativeNotifTime,
  getNotificationEventMeta,
} from '../../lib/notificationMeta';

interface TopNavbarProps {
  notifications: NotificationItem[];
  unreadCount: number;
  language: Language;
  t: TranslationDict;
  onOpenSearch: () => void;
  onSelectNotification: (notif: NotificationItem) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onDeleteNotification: (id: string) => void;
  onOpenSettings: (scrollToNotifications?: boolean) => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  notifications,
  unreadCount,
  language,
  t,
  onOpenSearch,
  onSelectNotification,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDeleteNotification,
  onOpenSettings,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  const notifRef = useRef<HTMLDivElement | null>(null);
  const popoverDir = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (notifOpen && notifRef.current && target && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const filteredNotifs =
    notifFilter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <div className="sticky top-0 z-30 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 sm:px-4 md:px-6 flex items-center justify-end gap-2.5 sm:gap-3 pointer-events-none">
      {/* Standalone Floating Notification Bell Button */}
      <div ref={notifRef} className="relative pointer-events-auto shrink-0">
        <button
          type="button"
          onClick={() => setNotifOpen((v) => !v)}
          title={t.notifications}
          aria-label={t.notifications}
          aria-expanded={notifOpen}
          className={`floating-white-glow-btn group h-11 w-11 rounded-full inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
            notifOpen ? 'border-white/60 text-white' : 'text-white'
          }`}
        >
          <Bell className="h-[19px] w-[19px] transition-transform duration-150 group-hover:-rotate-12" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -end-1 z-20 min-w-[19px] h-[19px] px-1 rounded-full bg-white text-[#090A0F] ring-2 ring-[#090A0F] font-mono text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-[0_0_10px_rgba(255,255,255,0.55)] pointer-events-none">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        <AnimatePresence>
          {notifOpen && (
            <motion.div
              dir={popoverDir}
              initial={{opacity: 0, y: 8, scale: 0.97}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 6, scale: 0.97}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              className="ios-glass-menu fixed sm:absolute inset-x-3 sm:inset-x-auto sm:end-0 top-[70px] sm:top-auto sm:mt-2.5 sm:w-[376px] max-w-[calc(100vw-1.5rem)] overflow-hidden z-50"
            >
              {/* Dropdown Header */}
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-white/[0.03]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-extrabold text-white truncate">
                    {t.notifications}
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#F5D900] text-[#090909] px-2 py-0.5 font-mono text-[10px] font-extrabold tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setNotifFilter((prev) => (prev === 'all' ? 'unread' : 'all'))
                    }
                    className={`min-h-[36px] rounded-xl px-2.5 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
                      notifFilter === 'unread'
                        ? 'bg-[#F5D900]/18 text-[#F5D900] border border-[#F5D900]/35'
                        : 'text-[#A3A3A3] hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {notifFilter === 'unread' ? t.filterUnread : t.filterAll}
                  </button>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold text-[#F5D900] hover:bg-[#F5D900]/14 active:scale-95 transition-all cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>{t.markAllRead}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Notifications List */}
              {filteredNotifs.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2.5">
                  <div className="mx-auto h-11 w-11 rounded-2xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-[#A3A3A3]">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-[#A3A3A3]">{t.noNotifications}</p>
                </div>
              ) : (
                <div className="ios-scroll-area max-h-[min(360px,calc(100dvh-13rem))] overflow-y-auto overflow-x-hidden divide-y divide-white/[0.06]">
                  <AnimatePresence initial={false}>
                    {filteredNotifs.map((n) => {
                      const meta = getNotificationEventMeta(n.type, t);
                      const EventIcon = meta.Icon;
                      const relTime = formatRelativeNotifTime(n.created_at, t);
                      const exactTime = formatExactNotifTime(n.created_at);
                      const unread = !n.is_read;
                      const isChatOrSupport =
                        n.type === 'message' ||
                        n.type === 'comment' ||
                        n.type === 'contact' ||
                        n.type === 'support';

                      return (
                        <motion.div
                          key={n.id}
                          layout={!prefersReducedMotion}
                          initial={prefersReducedMotion ? false : {opacity: 0, y: 4}}
                          animate={{opacity: 1, y: 0, x: 0}}
                          exit={
                            prefersReducedMotion
                              ? {opacity: 0}
                              : {opacity: 0, height: 0, x: -24, transition: {duration: 0.18}}
                          }
                          drag={prefersReducedMotion ? false : 'x'}
                          dragConstraints={{left: 0, right: 0}}
                          dragElastic={0.35}
                          onDragEnd={(_, info) => {
                            if (
                              Math.abs(info.offset.x) > 85 ||
                              Math.abs(info.velocity.x) > 450
                            ) {
                              onDeleteNotification(n.id);
                            }
                          }}
                          className={`group flex items-center gap-2 px-3 py-2.5 transition-colors select-none ${
                            unread
                              ? 'bg-[#F5D900]/[0.07] hover:bg-[#F5D900]/[0.12]'
                              : 'hover:bg-white/[0.045]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              onSelectNotification(n);
                            }}
                            className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-start cursor-pointer active:scale-[0.99] transition-transform"
                          >
                            <div className="relative shrink-0">
                              {n.actor_avatar ? (
                                <img
                                  src={n.actor_avatar}
                                  alt={n.actor_name || meta.label}
                                  referrerPolicy="no-referrer"
                                  className="h-9 w-9 rounded-xl object-cover border border-white/15"
                                />
                              ) : (
                                <div className="h-9 w-9 rounded-xl border border-[#F5D900]/35 bg-[#F5D900]/14 text-[#F5D900] flex items-center justify-center">
                                  <EventIcon className="h-4 w-4" />
                                </div>
                              )}
                              {unread && (
                                <span className="absolute -top-1 -start-1 h-2.5 w-2.5 rounded-full bg-[#F5D900] ring-2 ring-[#0A0F1C]" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 min-w-0">
                                <span className="text-[10px] font-bold text-[#F5D900]/90 truncate">
                                  {isChatOrSupport && n.actor_name
                                    ? `${meta.label} · ${n.actor_name}`
                                    : meta.label}
                                </span>
                                <span
                                  title={exactTime}
                                  className="text-[10px] font-mono text-[#A3A3A3] shrink-0 whitespace-nowrap"
                                >
                                  {relTime}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[13px] font-bold text-white truncate leading-snug">
                                {n.title}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0">
                            {unread && (
                              <button
                                type="button"
                                onClick={() => onMarkNotificationRead(n.id)}
                                title={t.markRead}
                                aria-label={t.markRead}
                                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#F5D900] hover:bg-[#F5D900]/16 active:scale-90 transition-all cursor-pointer"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteNotification(n.id)}
                              title={t.deleteNotif}
                              aria-label={t.deleteNotif}
                              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#A3A3A3] hover:text-red-400 hover:bg-red-500/12 active:scale-90 transition-all cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}

              {/* Dropdown Footer */}
              <div className="px-3 py-2 border-t border-white/[0.08] bg-white/[0.02] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onOpenSettings(true);
                  }}
                  className="min-h-[40px] w-full px-2.5 rounded-xl inline-flex items-center gap-2 text-xs font-bold text-[#E4E4E7] hover:text-[#F5D900] hover:bg-white/[0.05] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#F5D900]" />
                  <span>{t.openNotifSettings}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Standalone Floating Search Button */}
      <button
        type="button"
        onClick={onOpenSearch}
        title={`${t.searchPlaceholder} (${t.searchShortcutHint})`}
        aria-label={t.searchPlaceholder}
        className="floating-white-glow-btn group pointer-events-auto h-11 w-11 rounded-full inline-flex items-center justify-center text-white cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <Search className="h-[19px] w-[19px] transition-transform duration-150 group-hover:scale-110" />
      </button>
    </div>
  );
};
