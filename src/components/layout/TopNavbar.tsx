import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  Bell,
  Check,
  CheckCheck,
  LogOut,
  Moon,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Trash2,
  UserCog,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppTabId,
  Language,
  NotificationItem,
  NotificationPreferences,
  Profile,
  SiteSettings,
  ThemeMode,
} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {type BrandAlertState, WebDGhazwetLogo} from '../ui/EmeraldGemLogo';
import {PWAInstallButton} from '../ui/PWAInstallButton';
import {
  formatExactNotifTime,
  formatRelativeNotifTime,
  getNotificationEventMeta,
} from '../../lib/notificationMeta';

interface TopNavbarProps {
  profile: Profile;
  siteSettings: SiteSettings;
  activeTab: AppTabId;
  notifications: NotificationItem[];
  unreadCount: number;
  notifPrefs: NotificationPreferences;
  brandAlert?: BrandAlertState | null;
  t: TranslationDict;
  onOpenSearch: () => void;
  onSelectNotification: (notif: NotificationItem) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onDeleteNotification: (id: string) => void;
  onLanguageChange: (lang: Language) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onToggleSoundQuick: () => void;
  onOpenSettings: (scrollToNotifications?: boolean) => void;
  onLogout: () => Promise<void>;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  profile,
  siteSettings,
  activeTab,
  notifications,
  unreadCount,
  notifPrefs,
  brandAlert = null,
  t,
  onOpenSearch,
  onSelectNotification,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDeleteNotification,
  onLanguageChange,
  onThemeChange,
  onToggleSoundQuick,
  onOpenSettings,
  onLogout,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (notifOpen && notifRef.current && target && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (settingsOpen && settingsRef.current && target && !settingsRef.current.contains(target)) {
        setSettingsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen, settingsOpen]);

  const filteredNotifs =
    notifFilter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  const brandTitle = siteSettings.platform_name || t.brandName;
  const brandSublabel = siteSettings.welcome_message?.trim() || 'Web D Ghazaouet';

  return (
    <header className="ds-topbar sticky top-2 md:top-3 z-30 mx-2.5 sm:mx-3 md:mx-6 mt-2 md:mt-3 min-h-[60px] rounded-[24px] px-2.5 sm:px-3.5 md:px-5 flex items-center justify-between gap-2 sm:gap-3">
      {/* Native Glass Specular Rim Highlight (clipped cleanly inside rounded capsule without clipping dropdowns) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden"
      >
        <span
          className="absolute inset-x-6 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 30%, rgba(245,217,0,0.26) 50%, rgba(255,255,255,0.28) 70%, transparent 100%)',
          }}
        />
      </span>

      {/* Start: Vertically centered TS Webo + Web D Ghazaouet brand lockup across mobile and desktop */}
      <div className="relative z-10 flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <WebDGhazwetLogo
          size="sm"
          alt={brandTitle}
          alertEvent={brandAlert}
        />
        <div className="min-w-0 flex flex-col justify-center">
          <div className="flex items-center gap-2 min-w-0">
            <motion.span
              key={brandAlert ? `brand-${brandAlert.key}` : 'brand-idle'}
              animate={
                brandAlert && !prefersReducedMotion
                  ? {scale: [1, 1.04, 1], color: ['#FFFFFF', '#F5D900', '#FFFFFF']}
                  : undefined
              }
              transition={{duration: 0.65, ease: [0.16, 1, 0.3, 1]}}
              className="text-[13.5px] sm:text-[15px] font-extrabold tracking-tight text-white whitespace-nowrap truncate leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
            >
              {brandTitle}
            </motion.span>
            <span
              aria-hidden="true"
              className="hidden lg:inline text-white/25 text-xs select-none leading-none"
            >
              ·
            </span>
            <span className="hidden lg:inline text-xs font-semibold text-[#D4D4D8] whitespace-nowrap truncate max-w-[260px] leading-none">
              {brandSublabel}
            </span>
          </div>
          <span className="lg:hidden mt-0.5 text-[10.5px] sm:text-[11px] font-medium text-[#A4A4B0] whitespace-nowrap truncate leading-tight">
            {brandSublabel}
          </span>
        </div>
      </div>

      {/* End: Tactile Native Glass Controls (PWA Install + Search + Notifications + Avatar/Settings) */}
      <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="md:hidden">
          <PWAInstallButton t={t} compact />
        </div>

        {/* Search Control (circular 40x40 on mobile, balanced capsule on sm+) */}
        <button
          type="button"
          onClick={onOpenSearch}
          title={`${t.searchPlaceholder} (${t.searchShortcutHint})`}
          aria-label={t.searchPlaceholder}
          className="ios-glass-pill group h-10 w-10 sm:w-48 md:w-52 lg:w-60 sm:px-3.5 rounded-full inline-flex items-center justify-center sm:justify-start gap-2 cursor-pointer"
        >
          <span aria-hidden="true" className="ios-glass-sheen" />
          <Search className="relative z-10 h-4 w-4 text-[#F5D900] shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span className="relative z-10 hidden sm:inline text-xs font-medium text-[#D4D4D8] group-hover:text-white truncate flex-1 text-start transition-colors">
            {t.searchPlaceholder}
          </span>
          <kbd className="ios-glass-kbd relative z-10 hidden lg:inline-flex items-center justify-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold leading-none shrink-0">
            {t.searchShortcutHint}
          </kbd>
        </button>

        {/* Notification Bell & Dropdown */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setNotifOpen((v) => !v);
            }}
            title={t.notifications}
            aria-label={t.notifications}
            aria-expanded={notifOpen}
            className={`ios-glass-pill group relative h-10 w-10 rounded-full inline-flex items-center justify-center cursor-pointer ${
              notifOpen
                ? 'ios-glass-pill-active text-[#F5D900]'
                : 'text-[#E4E4E7] hover:text-white'
            }`}
          >
            <span aria-hidden="true" className="ios-glass-sheen" />
            <Bell
              className={`relative z-10 h-4 w-4 transition-transform duration-200 group-hover:-rotate-12 ${
                unreadCount > 0 ? 'text-[#F5D900]' : ''
              }`}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -end-1 z-20 min-w-[19px] h-[19px] px-1 rounded-full bg-[#F5D900] text-[#090909] ring-2 ring-[#131317] font-mono text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-sm pointer-events-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{opacity: 0, y: 8, scale: 0.97}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 6, scale: 0.97}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="ios-glass-menu fixed sm:absolute inset-x-3 sm:inset-x-auto sm:end-0 top-[76px] sm:top-auto sm:mt-2.5 sm:w-[376px] max-w-[calc(100vw-1.5rem)] overflow-hidden z-50"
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

                {/* Notifications List — Smooth isolated scroll + concise swipeable rows */}
                {filteredNotifs.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2.5">
                    <div className="mx-auto h-11 w-11 rounded-2xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-[#A3A3A3]">
                      <Bell className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-medium text-[#A3A3A3]">
                      {t.noNotifications}
                    </p>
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
                              if (Math.abs(info.offset.x) > 85 || Math.abs(info.velocity.x) > 450) {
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
                                  <div className="h-9 w-9 rounded-xl border border-[#F5D900]/30 bg-[#F5D900]/14 text-[#F5D900] flex items-center justify-center">
                                    <EventIcon className="h-4 w-4" />
                                  </div>
                                )}
                                {unread && (
                                  <span className="absolute -top-1 -start-1 h-2.5 w-2.5 rounded-full bg-[#F5D900] ring-2 ring-[#141418]" />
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

        {/* Settings & Quick Controls Dropdown */}
        <div ref={settingsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setSettingsOpen((v) => !v);
            }}
            title={t.tabSettings}
            aria-label={t.tabSettings}
            aria-expanded={settingsOpen}
            className={`ios-glass-pill group h-10 rounded-full inline-flex items-center gap-1.5 sm:gap-2 ps-1.5 pe-3 cursor-pointer ${
              settingsOpen || activeTab === 'settings'
                ? 'ios-glass-pill-active text-white'
                : 'text-white'
            }`}
          >
            <span aria-hidden="true" className="ios-glass-sheen" />
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                referrerPolicy="no-referrer"
                className="relative z-10 h-7 w-7 rounded-full object-cover ring-1 ring-white/25 shrink-0"
              />
            ) : (
              <span className="relative z-10 h-7 w-7 rounded-full bg-[#F5D900] text-[#090909] text-[10px] font-extrabold flex items-center justify-center ring-1 ring-white/25 shrink-0">
                {profile.display_name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <Settings
              className={`relative z-10 h-4 w-4 transition-[transform,color] duration-250 ease-out ${
                settingsOpen
                  ? 'text-[#F5D900] rotate-45'
                  : 'text-[#D4D4D8] group-hover:text-[#F5D900] group-hover:rotate-45'
              }`}
            />
          </button>

          <AnimatePresence>
            {settingsOpen && (
              <motion.div
                initial={{opacity: 0, y: 8, scale: 0.97}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 6, scale: 0.97}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="ios-glass-menu fixed sm:absolute inset-x-3 sm:inset-x-auto sm:end-0 top-[76px] sm:top-auto sm:mt-2.5 sm:w-[300px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-6rem)] overflow-y-auto overflow-x-hidden z-50 p-2.5 space-y-2.5"
              >
                {/* Dynamic User Profile Header Card */}
                <div className="rounded-2xl bg-white/[0.045] border border-white/[0.09] px-3 py-3 flex items-center gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-[#F5D900]/75 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[#F5D900] flex items-center justify-center text-xs font-extrabold text-[#090909] ring-2 ring-white/20 shrink-0">
                      {profile.display_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-start">
                    <p className="text-sm font-extrabold text-white truncate leading-tight">
                      {profile.display_name}
                    </p>
                    <p className="mt-0.5 text-[11px] font-mono text-[#A3A3A3] truncate">
                      @{profile.username}
                    </p>
                  </div>
                </div>

                {/* Grouped Quick Preferences Card (Language + Theme + Sound) */}
                <div className="rounded-2xl bg-white/[0.035] border border-white/[0.08] p-1.5 space-y-1">
                  {/* Language Switcher Row */}
                  <div className="min-h-[48px] px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#A3A3A3] truncate">
                      {t.languageLabel}
                    </span>
                    <div className="inline-flex rounded-xl bg-black/40 p-1 border border-white/[0.09] shrink-0">
                      {(['ar', 'en', 'fr'] as Language[]).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => onLanguageChange(lang)}
                          className={`min-h-[34px] min-w-[36px] px-2.5 rounded-lg text-[10px] font-extrabold uppercase transition-all active:scale-95 cursor-pointer ${
                            profile.language === lang
                              ? 'bg-[#F5D900] text-[#090909] shadow-sm'
                              : 'text-[#A3A3A3] hover:text-white'
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-white/[0.07] mx-2" />

                  {/* Quick Theme Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      onThemeChange(profile.theme === 'dark' ? 'light' : 'dark')
                    }
                    className="w-full min-h-[48px] flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs font-bold text-white hover:bg-white/[0.06] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="h-8 w-8 rounded-xl bg-[#F5D900]/12 border border-[#F5D900]/25 flex items-center justify-center shrink-0">
                        {profile.theme === 'dark' ? (
                          <Moon className="h-4 w-4 text-[#F5D900]" />
                        ) : (
                          <Sun className="h-4 w-4 text-[#F5D900]" />
                        )}
                      </span>
                      <span className="truncate">
                        {profile.theme === 'dark' ? t.darkMode : t.lightMode}
                      </span>
                    </span>
                  </button>

                  {/* Quick Sound Mute / Unmute */}
                  <button
                    type="button"
                    onClick={onToggleSoundQuick}
                    className="w-full min-h-[48px] flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs font-bold text-white hover:bg-white/[0.06] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 ${
                          notifPrefs.soundEnabled
                            ? 'bg-[#F5D900]/12 border-[#F5D900]/25'
                            : 'bg-white/[0.05] border-white/[0.09]'
                        }`}
                      >
                        {notifPrefs.soundEnabled ? (
                          <Volume2 className="h-4 w-4 text-[#F5D900]" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-[#A3A3A3]" />
                        )}
                      </span>
                      <span className="truncate">
                        {notifPrefs.soundEnabled
                          ? t.muteSoundsQuick
                          : t.unmuteSoundsQuick}
                      </span>
                    </span>
                  </button>
                </div>

                {/* Grouped Settings Navigation Card */}
                <div className="rounded-2xl bg-white/[0.035] border border-white/[0.08] p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onOpenSettings(true);
                    }}
                    className="group w-full min-h-[48px] flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-bold text-white hover:bg-white/[0.06] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="h-8 w-8 rounded-xl bg-white/[0.05] border border-white/[0.09] flex items-center justify-center shrink-0 transition-colors group-hover:border-[#F5D900]/30">
                      <Bell className="h-4 w-4 text-[#A3A3A3] group-hover:text-white transition-colors" />
                    </span>
                    <span className="truncate text-start">{t.openNotifSettings}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onOpenSettings(false);
                    }}
                    className="group w-full min-h-[48px] flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-bold text-white hover:bg-white/[0.06] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="h-8 w-8 rounded-xl bg-white/[0.05] border border-white/[0.09] flex items-center justify-center shrink-0 transition-colors group-hover:border-[#F5D900]/30">
                      <UserCog className="h-4 w-4 text-[#A3A3A3] group-hover:text-white transition-colors" />
                    </span>
                    <span className="truncate text-start">{t.openAccountSettings}</span>
                  </button>
                </div>

                {/* Sign-Out Action Card */}
                <div className="rounded-2xl bg-red-500/[0.07] border border-red-500/20 p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onLogout();
                    }}
                    className="w-full min-h-[48px] flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-extrabold text-red-400 hover:bg-red-500/15 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="h-8 w-8 rounded-xl bg-red-500/15 border border-red-500/25 flex items-center justify-center shrink-0">
                      <LogOut className="h-4 w-4 text-red-400" />
                    </span>
                    <span className="truncate text-start">{t.logout}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
