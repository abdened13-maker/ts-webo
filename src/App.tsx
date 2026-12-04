import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Award,
  BookOpen,
  Package,
  Code2,
  MessageSquare,
  Settings,
  FolderKanban,
  Megaphone,
  Users,
  Bell,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  Announcement,
  AppTabId,
  ChatAuthor,
  CodeSnippet,
  Folder,
  GradeRecord,
  Language,
  LastReadLesson,
  Lesson,
  NotificationItem,
  Profile,
  SiteSettings,
  ThemeMode,
  ToastItem,
} from './types';
import {translations} from './i18n/translations';
import {isSupabaseConfigured, supabase} from './lib/supabase';
import {LoginPage} from './components/auth/LoginPage';
import {StudentLessonsView} from './components/lessons/StudentLessonsView';
import {StudentGradesView} from './components/grades/StudentGradesView';
import {StudentAnnouncementsView} from './components/announcements/StudentAnnouncementsView';
import {PracticePlayground} from './components/practice/PracticePlayground';
import {GroupChatView} from './components/chat/GroupChatView';
import {SettingsView} from './components/settings/SettingsView';
import {LessonsManagerView} from './components/teacher/LessonsManagerView';
import {GradesManagerView} from './components/teacher/GradesManagerView';
import {AnnouncementsManagerView} from './components/teacher/AnnouncementsManagerView';
import {AccountsManagerView} from './components/teacher/AccountsManagerView';
import {ToastContainer} from './components/ui/ToastContainer';
import {CommandPalette} from './components/ui/CommandPalette';
import {OfflineBanner, PWAInstallButton} from './components/ui/PWAInstallButton';
import {EmeraldGemLogo} from './components/ui/EmeraldGemLogo';

interface NavTabItem {
  id: AppTabId;
  label: string;
  icon: React.FC<{className?: string}>;
  badge?: number;
}

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  platform_name: 'TS Webo',
  welcome_message: '',
  allow_student_chat_images: true,
  default_language: 'ar',
  updated_at: new Date().toISOString(),
};

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('tswebo_lang') as Language | null;
    return saved && ['ar', 'en', 'fr'].includes(saved) ? saved : 'ar';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('tswebo_theme') as ThemeMode | null;
    return saved === 'light' ? 'light' : 'dark';
  });

  const [activeTab, setActiveTab] = useState<AppTabId>('lessons');
  const [dataLoading, setDataLoading] = useState(false);

  const [folders, setFolders] = useState<Folder[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [chatAuthors, setChatAuthors] = useState<ChatAuthor[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [lastRead, setLastRead] = useState<LastReadLesson | null>(null);

  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [codeSnippets, setCodeSnippets] = useState<CodeSnippet[]>([]);
  const [pendingSnippet, setPendingSnippet] = useState<CodeSnippet | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const t = translations[language];

  // Apply RTL/LTR and Dark/Light classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('tswebo_lang', language);
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('tswebo_theme', theme);
  }, [theme]);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), {id, type, message}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Load workspace data
  const fetchWorkspaceData = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setDataLoading(true);
    try {
      const [
        foldersRes,
        lessonsRes,
        gradesRes,
        annRes,
        profilesRes,
        authorsRes,
        siteRes,
        notifRes,
      ] = await Promise.all([
        supabase.from('folders').select('*').order('sort_order', {ascending: true}),
        supabase.from('lessons').select('*').order('sort_order', {ascending: true}),
        supabase.from('grades').select('*').order('created_at', {ascending: false}),
        supabase.from('announcements').select('*').order('created_at', {ascending: false}),
        supabase.from('profiles').select('*').order('created_at', {ascending: true}),
        supabase.rpc('get_chat_authors'),
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('notifications').select('*').order('created_at', {ascending: false}).limit(20),
      ]);

      if (foldersRes.data) setFolders(foldersRes.data as Folder[]);
      if (lessonsRes.data) setLessons(lessonsRes.data as Lesson[]);
      if (gradesRes.data) setGrades(gradesRes.data as GradeRecord[]);
      if (annRes.data) setAnnouncements(annRes.data as Announcement[]);
      if (profilesRes.data) setProfiles(profilesRes.data as Profile[]);
      if (authorsRes.data && Array.isArray(authorsRes.data)) {
        setChatAuthors(authorsRes.data as ChatAuthor[]);
      } else if (profilesRes.data) {
        setChatAuthors(
          (profilesRes.data as Profile[]).map((p) => ({
            id: p.id,
            username: p.username,
            display_name: p.display_name,
            role: p.role,
            avatar_url: p.avatar_url,
            cover_url: p.cover_url,
            section: p.section,
          })),
        );
      }
      if (siteRes.data) setSiteSettings(siteRes.data as SiteSettings);
      if (notifRes.data) setNotifications(notifRes.data as NotificationItem[]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setDataLoading(false);
    }
  }, [notify]);

  const loadSessionProfile = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setProfile(null);
      setAuthLoading(false);
      return;
    }

    try {
      const {data: sessionData} = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      let {data: prof, error} = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (!error && !prof) {
        const {data: ensured, error: ensureErr} = await supabase.rpc('ensure_own_profile');
        if (!ensureErr && ensured) {
          prof = ensured;
        }
      }

      if (error || !prof || prof.is_active === false) {
        await supabase.auth.signOut();
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      const typedProfile = prof as Profile;
      setProfile(typedProfile);
      setLanguage(typedProfile.language || 'ar');
      setTheme(typedProfile.theme || 'dark');
      setActiveTab(typedProfile.role === 'teacher' ? 'lessons_manager' : 'lessons');

      try {
        const savedLastRead = localStorage.getItem(`tswebo_last_read_${typedProfile.id}`);
        if (savedLastRead) setLastRead(JSON.parse(savedLastRead));
      } catch {
        // ignore
      }

      // Load saved code snippets (Supabase primary, localStorage fallback)
      try {
        let loadedSnippets: CodeSnippet[] = [];
        const {data: snippetRows, error: snippetErr} = await supabase
          .from('code_snippets')
          .select('id, name, html, css, js, updated_at')
          .eq('user_id', typedProfile.id)
          .order('updated_at', {ascending: false});

        if (!snippetErr && Array.isArray(snippetRows) && snippetRows.length > 0) {
          loadedSnippets = snippetRows.map((row) => ({
            id: String(row.id),
            name: String(row.name || 'Snippet'),
            html: String(row.html ?? ''),
            css: String(row.css ?? ''),
            js: String(row.js ?? ''),
            updatedAt: String(row.updated_at || new Date().toISOString()),
          }));
        } else {
          const localRaw = localStorage.getItem(`tswebo_snippets_${typedProfile.id}`);
          if (localRaw) loadedSnippets = JSON.parse(localRaw) as CodeSnippet[];
        }
        setCodeSnippets(loadedSnippets);
      } catch {
        // fallback cleanly
      }

      await fetchWorkspaceData();
    } catch {
      setProfile(null);
    } finally {
      setAuthLoading(false);
    }
  }, [fetchWorkspaceData]);

  useEffect(() => {
    loadSessionProfile();
    if (!isSupabaseConfigured) return;

    const {data: authSub} = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setProfile(null);
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [loadSessionProfile]);

  // Global Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && profile) {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [profile]);

  // Supabase Realtime + Presence + last_seen heartbeat
  useEffect(() => {
    if (!profile || !isSupabaseConfigured) return;

    const updateLastSeen = async () => {
      await supabase
        .from('profiles')
        .update({last_seen: new Date().toISOString()})
        .eq('id', profile.id);
    };

    updateLastSeen();
    const heartbeat = setInterval(updateLastSeen, 60_000);

    const presenceChannel = supabase.channel('tswebo-presence', {
      config: {presence: {key: profile.id}},
    });

    presenceChannel
      .on('presence', {event: 'sync'}, () => {
        const state = presenceChannel.presenceState();
        setOnlineUserIds(new Set(Object.keys(state)));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: profile.id,
            username: profile.username,
            role: profile.role,
            online_at: new Date().toISOString(),
          });
        }
      });

    const dataChannel = supabase
      .channel('tswebo-live-updates')
      .on(
        'postgres_changes',
        {event: '*', schema: 'public', table: 'folders'},
        () => fetchWorkspaceData(),
      )
      .on(
        'postgres_changes',
        {event: '*', schema: 'public', table: 'lessons'},
        () => fetchWorkspaceData(),
      )
      .on(
        'postgres_changes',
        {event: '*', schema: 'public', table: 'grades'},
        () => fetchWorkspaceData(),
      )
      .on(
        'postgres_changes',
        {event: '*', schema: 'public', table: 'announcements'},
        () => fetchWorkspaceData(),
      )
      .on(
        'postgres_changes',
        {event: 'INSERT', schema: 'public', table: 'notifications'},
        (payload) => {
          const item = payload.new as NotificationItem;
          if (item.target_user_id && item.target_user_id !== profile.id && profile.role !== 'teacher') {
            return;
          }
          setNotifications((prev) => [item, ...prev.slice(0, 19)]);
          setUnreadNotifs((c) => c + 1);
          notify('info', item.title);
        },
      )
      .on(
        'postgres_changes',
        {event: 'INSERT', schema: 'public', table: 'messages'},
        (payload) => {
          const msg = payload.new as {user_id?: string};
          if (msg.user_id !== profile.id) {
            setUnreadChatCount((prev) => prev + 1);
          }
        },
      )
      .subscribe();

    return () => {
      clearInterval(heartbeat);
      supabase.removeChannel(presenceChannel);
      supabase.removeChannel(dataChannel);
    };
  }, [profile, fetchWorkspaceData, notify]);

  // Role guard: ensure students never access teacher-only tabs
  useEffect(() => {
    if (!profile) return;
    if (
      profile.role === 'student' &&
      (activeTab === 'lessons_manager' ||
        activeTab === 'grades_manager' ||
        activeTab === 'announcements_manager' ||
        activeTab === 'accounts')
    ) {
      setActiveTab('lessons');
    }
  }, [profile, activeTab]);

  // Clear unread chat count when viewing chat
  useEffect(() => {
    if (activeTab === 'chat' && unreadChatCount > 0) {
      setUnreadChatCount(0);
    }
  }, [activeTab, unreadChatCount]);

  const handleLanguageChange = async (lang: Language) => {
    setLanguage(lang);
    setProfile((prev) => (prev ? {...prev, language: lang} : prev));
    if (profile && isSupabaseConfigured) {
      const {data} = await supabase
        .from('profiles')
        .update({language: lang})
        .eq('id', profile.id)
        .select('*')
        .single();
      if (data) setProfile(data as Profile);
    }
  };

  const handleThemeChange = async (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    setProfile((prev) => (prev ? {...prev, theme: nextTheme} : prev));
    if (profile && isSupabaseConfigured) {
      const {data} = await supabase
        .from('profiles')
        .update({theme: nextTheme})
        .eq('id', profile.id)
        .select('*')
        .single();
      if (data) setProfile(data as Profile);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const handleOpenLesson = useCallback(
    async (lesson: Lesson, folderTitle: string) => {
      setSelectedLessonId(lesson.id);
      if (profile) {
        const entry: LastReadLesson = {
          lessonId: lesson.id,
          folderId: lesson.folder_id,
          title: lesson.title,
          folderTitle,
          openedAt: new Date().toISOString(),
        };
        setLastRead(entry);
        try {
          localStorage.setItem(`tswebo_last_read_${profile.id}`, JSON.stringify(entry));
        } catch {
          // ignore
        }
      }
      // Increment view counter safely via RPC
      try {
        await supabase.rpc('increment_lesson_view', {lesson_uuid: lesson.id});
        setLessons((prev) =>
          prev.map((l) => (l.id === lesson.id ? {...l, view_count: (l.view_count || 0) + 1} : l)),
        );
      } catch {
        // non-blocking
      }
    },
    [profile],
  );

  const navItems: NavTabItem[] = useMemo(() => {
    if (!profile) return [];
    if (profile.role === 'teacher') {
      return [
        {id: 'lessons_manager', label: t.tabLessonsManager, icon: FolderKanban},
        {id: 'grades_manager', label: t.tabGradesManager, icon: Award},
        {id: 'announcements_manager', label: t.tabAnnouncementsManager, icon: Megaphone},
        {id: 'accounts', label: t.tabAccounts, icon: Users},
        {id: 'chat', label: t.tabChat, icon: MessageSquare, badge: unreadChatCount},
        {id: 'practice', label: t.tabPractice, icon: Code2},
      ];
    }
    return [
      {id: 'lessons', label: t.tabLessons, icon: BookOpen},
      {id: 'grades', label: t.tabGrades, icon: Award},
      {id: 'announcements', label: t.tabAnnouncements, icon: Package},
      {id: 'practice', label: t.tabPractice, icon: Code2},
      {id: 'chat', label: t.tabChat, icon: MessageSquare, badge: unreadChatCount},
    ];
  }, [profile, t, unreadChatCount]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center text-[#F5D900] font-mono text-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-2 border-[#F5D900] border-t-transparent animate-spin" />
          <span>TS Webo</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <>
        <OfflineBanner t={t} />
        <LoginPage
          language={language}
          onChangeLanguage={handleLanguageChange}
          t={t}
          onLoggedIn={loadSessionProfile}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] dark:bg-[#090909] text-[#171717] dark:text-[#FFFFFF] flex">
      <OfflineBanner t={t} />

      {/* Desktop Floating Soft UI Sidebar */}
      <aside className="hidden md:flex md:w-68 md:flex-col md:fixed md:inset-y-3 md:start-3 z-30 liquid-glass-panel rounded-3xl overflow-hidden">
        <div className="px-5 py-4 flex items-center gap-3.5 border-b border-black/[0.08] dark:border-white/10">
          <EmeraldGemLogo
            size="md"
            alt={siteSettings.platform_name || t.brandName}
          />
          <span className="text-lg font-extrabold tracking-tight text-[#171717] dark:text-[#FFFFFF] truncate">
            {siteSettings.platform_name || t.brandName}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`group relative w-full min-h-[46px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'text-[#171717] dark:text-[#FFFFFF]'
                    : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-[#FFFFFF] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sidebarActiveTab"
                    transition={{type: 'spring', stiffness: 400, damping: 30}}
                    className="absolute inset-0 rounded-2xl liquid-nav-active"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <span
                    className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                      active
                        ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] shadow-sm'
                        : 'bg-black/[0.05] dark:bg-white/[0.06] text-[#777777] dark:text-[#A3A3A3] group-hover:text-[#171717] dark:group-hover:text-[#F5D900]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="relative z-10 min-w-[22px] h-5 px-1.5 rounded-full bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] font-mono text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-black/[0.08] dark:border-white/10 space-y-2.5 bg-black/[0.02] dark:bg-black/25">
          <PWAInstallButton t={t} />
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label={t.tabSettings}
            className={`relative w-full flex items-center justify-between gap-3 rounded-2xl p-2.5 transition-all text-start ${
              activeTab === 'settings'
                ? 'liquid-nav-active'
                : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover border border-white/25 shrink-0"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-[#E6C200]/20 dark:bg-[#F5D900]/20 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/50 dark:border-[#F5D900]/40 flex items-center justify-center text-xs font-extrabold shrink-0">
                  {profile.display_name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#171717] dark:text-[#FFFFFF] truncate">
                  {profile.display_name}
                </p>
                <p className="text-[11px] font-mono text-[#777777] dark:text-[#A3A3A3] truncate">
                  @{profile.username}
                </p>
              </div>
            </div>
            <Settings
              className={`h-4 w-4 shrink-0 transition-colors ${
                activeTab === 'settings'
                  ? 'text-[#171717] dark:text-[#F5D900]'
                  : 'text-[#777777] dark:text-[#A3A3A3]'
              }`}
            />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:ps-72 flex flex-col min-w-0">
        {/* Top Floating Soft UI Header */}
        <header className="sticky top-2 md:top-3 z-20 mx-3 md:mx-6 mt-2 md:mt-3 h-14 liquid-glass-panel rounded-2xl px-3.5 md:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden flex items-center gap-2.5 min-w-0">
              <EmeraldGemLogo
                size="sm"
                alt={siteSettings.platform_name || t.brandName}
              />
              <span className="text-sm font-extrabold tracking-tight text-[#111315] dark:text-[#f7f7f8] whitespace-nowrap truncate">
                {siteSettings.platform_name || t.brandName}
              </span>
            </div>
            {siteSettings.welcome_message && (
              <p className="hidden lg:block text-xs text-slate-600 dark:text-zinc-300 truncate">
                {siteSettings.welcome_message}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.searchPlaceholder}
              className="liquid-btn liquid-btn-glass min-h-[38px] min-w-[38px] inline-flex items-center justify-center gap-2 rounded-xl px-2.5 sm:px-3.5 py-1.5 text-xs"
            >
              <Search className="h-4 w-4 text-[#171717] dark:text-[#F5D900] relative z-10" />
              <span className="hidden sm:inline relative z-10 text-[#777777] dark:text-[#A3A3A3]">
                {t.searchPlaceholder}
              </span>
              <span className="hidden md:inline font-mono text-[11px] text-[#777777] dark:text-[#A3A3A3] relative z-10">
                {t.searchShortcutHint}
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUnreadNotifs(0);
                }}
                aria-label={t.notifications}
                className="liquid-btn liquid-btn-glass relative min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl"
              >
                <Bell className="h-4 w-4 relative z-10" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1.5 end-1.5 h-2 w-2 rounded-full bg-[#E6C200] dark:bg-[#F5D900] z-10" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{opacity: 0, y: 8, scale: 0.97}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, y: 6, scale: 0.97}}
                    transition={{duration: 0.16}}
                    className="absolute end-0 mt-2.5 w-80 max-w-[calc(100vw-2rem)] liquid-glass-panel rounded-2xl p-3 space-y-2 z-40"
                  >
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-black/[0.08] dark:border-white/10">
                      <span className="text-xs font-bold text-[#171717] dark:text-[#FFFFFF]">
                        {t.notifications}
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#171717] dark:text-[#F5D900] font-semibold hover:underline"
                      >
                        {t.close}
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#777777] dark:text-[#A3A3A3]">
                        {t.noNotifications}
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-1">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.type === 'lesson') {
                                setActiveTab(profile.role === 'teacher' ? 'lessons_manager' : 'lessons');
                              } else if (n.type === 'grade') {
                                setActiveTab(profile.role === 'teacher' ? 'grades_manager' : 'grades');
                                if (n.target_id) setSelectedGradeId(n.target_id);
                              } else if (n.type === 'announcement') {
                                setActiveTab(
                                  profile.role === 'teacher'
                                    ? 'announcements_manager'
                                    : 'announcements',
                                );
                              }
                            }}
                            className="w-full text-start rounded-xl px-3 py-2.5 hover:bg-[#E6C200]/15 dark:hover:bg-[#F5D900]/15 border border-transparent hover:border-[#E6C200]/30 dark:hover:border-[#F5D900]/30 transition-all"
                          >
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#171717] dark:text-[#F5D900]">
                              <Sparkles className="h-3 w-3" />
                              <span>
                                {n.type === 'lesson'
                                  ? t.newLessonNotif
                                  : n.type === 'grade'
                                    ? t.newGradeNotif
                                    : t.newAnnouncementNotif}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#171717] dark:text-[#FFFFFF] truncate mt-0.5">
                              {n.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Settings & Profile Trigger (keeps floating bottom pill dock clean) */}
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label={t.tabSettings}
              className={`md:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl transition-all ${
                activeTab === 'settings'
                  ? 'liquid-btn liquid-btn-primary'
                  : 'liquid-btn liquid-btn-glass'
              }`}
            >
              <Settings className="h-4 w-4 relative z-10" />
            </button>
          </div>
        </header>

        {/* Page Viewport with Smooth Transitions */}
        <main className="flex-1 p-4 md:p-8 pb-28 md:pb-10 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{opacity: 0, y: 10, filter: 'blur(4px)'}}
              animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
              exit={{opacity: 0, y: -8, filter: 'blur(4px)'}}
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            >
              {activeTab === 'lessons' && (
                <StudentLessonsView
                  folders={folders}
                  lessons={lessons}
                  loading={dataLoading}
                  selectedFolderId={selectedFolderId}
                  selectedLessonId={selectedLessonId}
                  onSelectFolder={(fid) => {
                    setSelectedFolderId(fid);
                    setSelectedLessonId(null);
                  }}
                  onOpenLesson={handleOpenLesson}
                  lastRead={lastRead}
                  t={t}
                />
              )}

              {activeTab === 'grades' && (
                <StudentGradesView
                  grades={grades}
                  loading={dataLoading}
                  selectedGradeId={selectedGradeId}
                  onSelectGrade={(gid) => setSelectedGradeId(gid)}
                  t={t}
                />
              )}

              {activeTab === 'announcements' && (
                <StudentAnnouncementsView
                  announcements={announcements}
                  loading={dataLoading}
                  t={t}
                />
              )}

              {activeTab === 'practice' && (
                <PracticePlayground
                  userId={profile.id}
                  theme={theme}
                  t={t}
                  onNotify={notify}
                  snippets={codeSnippets}
                  onSnippetsChange={setCodeSnippets}
                  externalSnippet={pendingSnippet}
                  onConsumeExternalSnippet={() => setPendingSnippet(null)}
                />
              )}

              {activeTab === 'chat' && (
                <GroupChatView
                  currentUser={profile}
                  chatAuthors={chatAuthors}
                  onlineUserIds={onlineUserIds}
                  siteSettings={siteSettings}
                  t={t}
                  onNotify={notify}
                  onMessagesSeen={() => setUnreadChatCount(0)}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  profile={profile}
                  siteSettings={siteSettings}
                  onProfileUpdated={(updated) => setProfile(updated)}
                  onSiteSettingsUpdated={(updated) => setSiteSettings(updated)}
                  onLanguageChange={handleLanguageChange}
                  onThemeChange={handleThemeChange}
                  onLogout={handleLogout}
                  t={t}
                  onNotify={notify}
                />
              )}

              {activeTab === 'lessons_manager' && profile.role === 'teacher' && (
                <LessonsManagerView
                  currentUser={profile}
                  folders={folders}
                  lessons={lessons}
                  onRefresh={fetchWorkspaceData}
                  t={t}
                  onNotify={notify}
                />
              )}

              {activeTab === 'grades_manager' && profile.role === 'teacher' && (
                <GradesManagerView
                  currentUser={profile}
                  grades={grades}
                  profiles={profiles}
                  onRefresh={fetchWorkspaceData}
                  t={t}
                  onNotify={notify}
                />
              )}

              {activeTab === 'announcements_manager' && profile.role === 'teacher' && (
                <AnnouncementsManagerView
                  currentUser={profile}
                  announcements={announcements}
                  onRefresh={fetchWorkspaceData}
                  t={t}
                  onNotify={notify}
                />
              )}

              {activeTab === 'accounts' && profile.role === 'teacher' && (
                <AccountsManagerView
                  currentUser={profile}
                  profiles={profiles}
                  onlineUserIds={onlineUserIds}
                  totalLessons={lessons.length}
                  onRefreshProfiles={fetchWorkspaceData}
                  t={t}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Centered Floating Glassmorphic Pill Dock + Detached Quick Search Action */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-6 inset-x-3 z-30 flex items-center justify-center gap-2.5 sm:gap-3 pointer-events-none pb-safe"
      >
        <div className="pointer-events-auto floating-glass-dock rounded-full p-1.5 flex items-center gap-0.5 sm:gap-1.5 max-w-[calc(100vw-4.75rem)] overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                layout
                transition={{type: 'spring', stiffness: 420, damping: 32}}
                onClick={() => setActiveTab(item.id)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={`group relative flex items-center justify-center shrink-0 rounded-full transition-colors duration-200 focus:outline-none ${
                  active
                    ? 'h-10 sm:h-11 px-3 sm:px-4 gap-2 bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] shadow-[0_6px_18px_-4px_rgba(230,194,0,0.45)] dark:shadow-[0_6px_18px_-4px_rgba(245,217,0,0.4)]'
                    : 'h-9 w-9 sm:h-11 sm:w-11 text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-[#FFFFFF] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                }`}
              >
                <span className="relative flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`absolute -top-1.5 -end-2 min-w-[16px] h-4 rounded-full text-[10px] font-extrabold font-mono flex items-center justify-center px-1 tabular-nums ${
                        active
                          ? 'bg-[#171717] text-[#F5D900] dark:bg-[#090909] dark:text-[#F5D900]'
                          : 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </span>

                {active ? (
                  <motion.span
                    initial={{opacity: 0, width: 0}}
                    animate={{opacity: 1, width: 'auto'}}
                    transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                    className="text-xs font-extrabold whitespace-nowrap overflow-hidden"
                  >
                    {item.label}
                  </motion.span>
                ) : (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute -top-10 start-1/2 -translate-x-1/2 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap bg-[#171717] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#090909] shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 hidden sm:block"
                  >
                    {item.label}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Detached Floating Circular Quick Action Button (Search) */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={t.searchPlaceholder}
          title={t.searchPlaceholder}
          className="group relative pointer-events-auto floating-glass-dock h-12 w-12 sm:h-[54px] sm:w-[54px] rounded-full flex items-center justify-center text-[#171717] dark:text-[#FFFFFF] hover:border-[#E6C200] dark:hover:border-[#F5D900] active:scale-92 transition-all duration-200 shrink-0"
        >
          <Search className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
          <span
            role="tooltip"
            className="pointer-events-none absolute -top-10 start-1/2 -translate-x-1/2 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap bg-[#171717] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#090909] shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 hidden sm:block"
          >
            {t.searchPlaceholder}
          </span>
        </button>
      </nav>

      {/* Global Search Command Palette */}
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        folders={folders}
        lessons={lessons}
        grades={grades}
        announcements={announcements}
        snippets={codeSnippets}
        onSelectFolder={(fid) => {
          setActiveTab(profile.role === 'teacher' ? 'lessons_manager' : 'lessons');
          setSelectedFolderId(fid);
          setSelectedLessonId(null);
        }}
        onSelectLesson={(lesson) => {
          const folderTitle =
            folders.find((f) => f.id === lesson.folder_id)?.title || t.tabLessons;
          setActiveTab('lessons');
          setSelectedFolderId(lesson.folder_id);
          handleOpenLesson(lesson, folderTitle);
        }}
        onSelectGrade={(grade) => {
          setActiveTab(profile.role === 'teacher' ? 'grades_manager' : 'grades');
          setSelectedGradeId(grade.id);
        }}
        onSelectAnnouncement={() => {
          setActiveTab(
            profile.role === 'teacher' ? 'announcements_manager' : 'announcements',
          );
        }}
        onSelectSnippet={(snippet) => {
          setPendingSnippet(snippet);
          setActiveTab('practice');
        }}
        t={t}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
