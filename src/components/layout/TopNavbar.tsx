import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Globe,
  Loader2,
  LogOut,
  Menu,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type {Language, NotificationItem, Profile} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {
  formatExactNotifTime,
  formatRelativeNotifTime,
  getNotificationEventMeta,
} from '../../lib/notificationMeta';
import {getRoleLabel, isManagerRole} from '../../lib/roles';
import {sanitizeHttpUrl} from '../../lib/sanitize';

interface TopNavbarProps {
  profile: Profile;
  userEmail: string;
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
  onChangeLanguage: (lang: Language) => void;
  onLogout: () => Promise<void>;
  onOpenMobileMenu?: () => void;
}

const LANGUAGE_CHOICES: Array<{code: Language; label: string}> = [
  {code: 'ar', label: 'AR'},
  {code: 'fr', label: 'FR'},
  {code: 'en', label: 'EN'},
];

function getProfileInitials(displayName: string, username: string): string {
  const source = (displayName || username || 'TS').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  profile,
  userEmail,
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
  onChangeLanguage,
  onLogout,
  onOpenMobileMenu,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [coverLoadError, setCoverLoadError] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileContainerRef = useRef<HTMLDivElement | null>(null);
  const popoverDir = language === 'ar' ? 'rtl' : 'ltr';

  const safeAvatarUrl = profile.avatar_url ? sanitizeHttpUrl(profile.avatar_url) : null;
  const safeCoverUrl = profile.cover_url ? sanitizeHttpUrl(profile.cover_url) : null;
  const hasCoverPhoto = Boolean(safeCoverUrl && !coverLoadError);
  const initials = getProfileInitials(profile.display_name, profile.username);
  const roleLabel = getRoleLabel(profile.role, t, profile.username);
  const isStaff = isManagerRole(profile.role, profile.username);
  const displayTitle = profile.display_name || profile.username;
  const displayEmail = userEmail || `@${profile.username}`;

  useEffect(() => {
    setAvatarLoadError(false);
  }, [profile.id, profile.avatar_url]);

  useEffect(() => {
    setCoverLoadError(false);
  }, [profile.id, profile.cover_url]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (notifOpen && notifRef.current && target && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (
        profileMenuOpen &&
        profileContainerRef.current &&
        target &&
        !profileContainerRef.current.contains(target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, {passive: true});
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen, profileMenuOpen]);

  const filteredNotifs =
    notifFilter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  const handleQuickLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      setProfileMenuOpen(false);
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <div className="sticky top-0 z-30 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 sm:px-4 md:px-6 flex items-center justify-between lg:justify-end gap-2.5 sm:gap-3 pointer-events-none">
        {/* Mobile & Tablet (< lg) Menu Button to Open Slide-Over Sidebar Drawer */}
        {onOpenMobileMenu ? (
          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setProfileMenuOpen(false);
              onOpenMobileMenu();
            }}
            aria-label={t.tabLessons}
            title={t.tabLessons}
            className="lg:hidden floating-white-glow-btn pointer-events-auto h-11 w-11 rounded-full inline-flex items-center justify-center text-white cursor-pointer active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D900]/80"
          >
            <Menu className="h-[19px] w-[19px]" />
          </button>
        ) : (
          <span className="lg:hidden" aria-hidden="true" />
        )}

        <div className="flex items-center gap-2.5 sm:gap-3 pointer-events-none shrink-0">
        {/* Mobile-Only Floating Circular Profile Avatar Button (Glow iOS Liquid Glass) */}
        <div ref={profileContainerRef} className="relative pointer-events-auto shrink-0 md:hidden">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setProfileMenuOpen((v) => !v);
            }}
            title={displayTitle}
            aria-label={t.profileSection}
            aria-expanded={profileMenuOpen}
            className={`ios-liquid-glass-btn relative h-11 w-11 rounded-full p-[2px] inline-flex items-center justify-center overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D900]/80 ${
              profileMenuOpen
                ? 'border-[#F5D900]/85 ring-2 ring-[#F5D900]/45 shadow-[0_0_24px_rgba(245,217,0,0.48)]'
                : 'ring-1 ring-white/15'
            }`}
          >
            {safeAvatarUrl && !avatarLoadError ? (
              <img
                src={safeAvatarUrl}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                onError={() => setAvatarLoadError(true)}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <span className="w-full h-full rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(245,217,0,0.28),rgba(20,21,28,0.92)_68%)] text-[#F5D900] font-extrabold text-xs tracking-wide flex items-center justify-center select-none shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                {initials}
              </span>
            )}
          </button>

          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                dir={popoverDir}
                initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 8, scale: 0.96}}
                animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0, scale: 1}}
                exit={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 6, scale: 0.96}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="ios-liquid-glass-popover fixed inset-x-3 top-[max(4.5rem,calc(env(safe-area-inset-top)+3.75rem))] mx-auto w-[min(352px,calc(100vw-1.5rem))] max-h-[min(85dvh,calc(100dvh-5.5rem))] overflow-y-auto overflow-x-hidden overscroll-contain sm:inset-x-auto sm:end-4 z-50 md:hidden will-change-transform"
              >
                {/* Subtle Liquid Glass Top Refraction Sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
                />

                {/* 1. Compact User Summary Header with Per-Account Cover Photo */}
                <div className="relative overflow-hidden px-4 py-4 border-b border-white/[0.1] flex items-center gap-3.5">
                  {hasCoverPhoto && safeCoverUrl ? (
                    <>
                      <img
                        src={safeCoverUrl}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        onError={() => setCoverLoadError(true)}
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0e14]/90 via-[#0b0e14]/50 to-[#0b0e14]/20"
                      />
                    </>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-[#121622]/75 to-[#0b0e14]/90"
                    />
                  )}

                  <div className="relative z-10 flex items-center gap-3.5 w-full min-w-0">
                    <div className="relative h-12 w-12 rounded-full p-[2px] border border-[#F5D900]/65 bg-[#12141B] shrink-0 overflow-hidden shadow-[0_0_20px_-4px_rgba(245,217,0,0.48),inset_0_1px_0_rgba(255,255,255,0.24)]">
                      {safeAvatarUrl && !avatarLoadError ? (
                        <img
                          src={safeAvatarUrl}
                          alt={displayTitle}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarLoadError(true)}
                          className="w-full h-full object-cover rounded-full"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(245,217,0,0.28),rgba(16,17,24,0.95)_70%)] text-[#F5D900] font-extrabold text-sm tracking-wide flex items-center justify-center select-none">
                          {initials}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="text-[15px] font-extrabold text-white truncate drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
                          {displayTitle}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 backdrop-blur-md ${
                            isStaff
                              ? 'bg-[#F5D900]/18 text-[#F5D900] border border-[#F5D900]/45 shadow-[0_0_12px_-4px_rgba(245,217,0,0.45)]'
                              : 'bg-white/[0.1] text-white/90 border border-white/[0.16]'
                          }`}
                        >
                          {roleLabel}
                        </span>
                      </div>
                      <p
                        className="text-xs font-mono text-white/75 truncate mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                        dir="ltr"
                      >
                        {displayEmail}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 space-y-1.5">
                  {/* 2. Settings Row */}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenSettings(false);
                    }}
                    className="w-full min-h-[46px] px-3 rounded-2xl flex items-center justify-between gap-3 text-start text-white bg-white/[0.025] border border-white/[0.06] hover:bg-white/[0.08] hover:border-white/[0.14] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="h-8 w-8 rounded-xl bg-white/[0.08] border border-white/[0.14] text-white/90 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                        <Settings className="h-4 w-4" />
                      </span>
                      <span className="text-[13px] font-bold truncate">
                        {t.tabSettings}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-white/45 rtl:rotate-180 shrink-0" />
                  </button>

                  {/* 3. Interface Language Pill Switcher (AR / FR / EN) */}
                  <div className="px-3 py-2 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white/80 min-w-0">
                      <Globe className="h-3.5 w-3.5 text-[#F5D900] shrink-0" />
                      <span className="truncate">{t.languageLabel}</span>
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-black/45 border border-white/[0.1] shrink-0">
                      {LANGUAGE_CHOICES.map((item) => {
                        const active = language === item.code;
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => onChangeLanguage(item.code)}
                            className={`min-h-[34px] min-w-[38px] px-2 rounded-lg font-mono text-[11px] font-extrabold transition-all active:scale-95 cursor-pointer ${
                              active
                                ? 'bg-[#F5D900] text-[#090909] shadow-[0_0_14px_rgba(245,217,0,0.42)]'
                                : 'text-white/65 hover:text-white'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Sign Out Button (Red Glow iOS Liquid Glass) */}
                  <div className="pt-1.5 border-t border-white/[0.08]">
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleQuickLogout}
                      className="ios-liquid-glass-red-btn group w-full min-h-[46px] px-3.5 rounded-2xl flex items-center justify-center gap-2.5 text-[13px] font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {loggingOut ? (
                        <Loader2 className="h-4 w-4 animate-spin drop-shadow-[0_0_8px_rgba(255,107,107,0.6)]" />
                      ) : (
                        <LogOut className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 drop-shadow-[0_0_8px_rgba(255,107,107,0.6)]" />
                      )}
                      <span>{t.logout}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Standalone Floating Notification Bell Button */}
        <div ref={notifRef} className="relative pointer-events-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen(false);
              setNotifOpen((v) => !v);
            }}
            title={t.notifications}
            aria-label={t.notifications}
            aria-expanded={notifOpen}
            className={`floating-white-glow-btn group h-11 w-11 rounded-full inline-flex items-center justify-center cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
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
                className="ios-glass-menu fixed sm:absolute inset-x-3 sm:inset-x-auto sm:end-0 top-[70px] sm:top-auto sm:mt-2.5 sm:w-[376px] max-w-[calc(100vw-1.5rem)] max-h-[min(85dvh,calc(100dvh-5.5rem))] flex flex-col overflow-hidden z-50"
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
          className="floating-white-glow-btn group pointer-events-auto h-11 w-11 rounded-full inline-flex items-center justify-center text-white cursor-pointer active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <Search className="h-[19px] w-[19px] transition-transform duration-150 group-hover:scale-110" />
        </button>
        </div>
      </div>
    </>
  );
};
