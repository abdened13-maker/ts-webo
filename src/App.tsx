import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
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
  Puzzle,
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
  NotificationPreferences,
  Profile,
  PushConfigStatus,
  SiteSettings,
  ThemeMode,
  ToastItem,
} from './types';
import {translations} from './i18n/translations';
import {isSupabaseConfigured, supabase} from './lib/supabase';
import {bindAudioUnlockListener, playNotificationSound} from './lib/notificationSounds';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  fetchPushConfig,
  getBrowserPushState,
  loadNotificationPreferences,
  saveNotificationPreferences,
  type BrowserPushState,
} from './lib/pushClient';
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
import {ExtensionsView} from './components/extensions/ExtensionsView';
import {ToastContainer} from './components/ui/ToastContainer';
import {CommandPalette} from './components/ui/CommandPalette';
import {OfflineBanner, PWAInstallButton} from './components/ui/PWAInstallButton';
import {type BrandAlertState, type BrandAlertType, WebDGhazwetLogo} from './components/ui/EmeraldGemLogo';
import {TopNavbar} from './components/layout/TopNavbar';
import {NotificationToastStack} from './components/notifications/NotificationToastStack';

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
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [realtimeAlertQueue, setRealtimeAlertQueue] = useState<NotificationItem[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [pushConfig, setPushConfig] = useState<PushConfigStatus>({
    configured: false,
    publicKey: '',
    hasServiceRole: false,
  });
  const [browserPush, setBrowserPush] = useState<BrowserPushState>({
    supported: false,
    permission: 'default',
    serviceWorkerReady: false,
    subscribed: false,
    endpoint: null,
  });
  const [scrollToNotifSettings, setScrollToNotifSettings] = useState(false);
  const [brandAlert, setBrandAlert] = useState<BrandAlertState | null>(null);

  const prefersReducedMotion = useReducedMotion();
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const brandAlertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBrandAlertAtRef = useRef<number>(0);
  const notifPrefsRef = useRef<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  notifPrefsRef.current = notifPrefs;
  const profileRef = useRef<Profile | null>(null);
  profileRef.current = profile;

  const t = translations[language];

  const triggerBrandAlert = useCallback((type: BrandAlertType) => {
    const now = Date.now();
    if (now - lastBrandAlertAtRef.current < 650) return;
    lastBrandAlertAtRef.current = now;
    if (brandAlertTimerRef.current) {
      clearTimeout(brandAlertTimerRef.current);
    }
    setBrandAlert((prev) => ({
      type,
      key: (prev?.key ?? 0) + 1,
    }));
    brandAlertTimerRef.current = setTimeout(() => {
      setBrandAlert(null);
      brandAlertTimerRef.current = null;
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (brandAlertTimerRef.current) {
        clearTimeout(brandAlertTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    bindAudioUnlockListener();
  }, []);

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

  const refreshPushStatus = useCallback(async () => {
    const [cfg, state] = await Promise.all([fetchPushConfig(), getBrowserPushState()]);
    setPushConfig(cfg);
    setBrowserPush(state);
  }, []);

  // Load workspace data
  const fetchWorkspaceData = useCallback(
    async (explicitProfile?: Profile | null) => {
      if (!isSupabaseConfigured) return;
      const activeProf = explicitProfile ?? profileRef.current;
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
          notifStatesRes,
        ] = await Promise.all([
          supabase.from('folders').select('*').order('sort_order', {ascending: true}),
          supabase.from('lessons').select('*').order('sort_order', {ascending: true}),
          supabase.from('grades').select('*').order('created_at', {ascending: false}),
          supabase.from('announcements').select('*').order('created_at', {ascending: false}),
          supabase.from('profiles').select('*').order('created_at', {ascending: true}),
          supabase.rpc('get_chat_authors'),
          supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
          supabase.from('notifications').select('*').order('created_at', {ascending: false}).limit(40),
          supabase.from('notification_states').select('notification_id, is_read, is_deleted'),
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

        if (notifRes.data) {
          const stateMap = new Map<string, {is_read: boolean; is_deleted: boolean}>();
          if (!notifStatesRes.error && Array.isArray(notifStatesRes.data)) {
            (
              notifStatesRes.data as Array<{
                notification_id: string;
                is_read: boolean;
                is_deleted: boolean;
              }>
            ).forEach((s) => {
              stateMap.set(s.notification_id, {
                is_read: Boolean(s.is_read),
                is_deleted: Boolean(s.is_deleted),
              });
            });
          } else if (activeProf) {
            try {
              const rawLocal = localStorage.getItem(`tswebo_notif_local_${activeProf.id}`);
              if (rawLocal) {
                const parsed = JSON.parse(rawLocal) as Record<
                  string,
                  {is_read?: boolean; is_deleted?: boolean}
                >;
                Object.entries(parsed).forEach(([k, v]) => {
                  stateMap.set(k, {
                    is_read: Boolean(v?.is_read),
                    is_deleted: Boolean(v?.is_deleted),
                  });
                });
              }
            } catch {
              // ignore local parse issues
            }
          }

          const rawList = notifRes.data as NotificationItem[];
          const filtered = rawList
            .filter((n) => {
              const st = stateMap.get(n.id);
              if (st?.is_deleted) return false;
              if (activeProf) {
                if (n.actor_id && n.actor_id === activeProf.id) return false;
                if (n.recipient_role === 'teacher' && activeProf.role !== 'teacher') return false;
                if (n.recipient_role === 'student' && activeProf.role !== 'student') return false;
                if (
                  n.target_user_id &&
                  n.target_user_id !== activeProf.id &&
                  activeProf.role !== 'teacher'
                ) {
                  return false;
                }
              }
              return true;
            })
            .map((n) => ({
              ...n,
              is_read: Boolean(stateMap.get(n.id)?.is_read),
            }));

          filtered.forEach((n) => seenNotifIdsRef.current.add(n.id));
          setNotifications(filtered);
          setUnreadNotifs(filtered.filter((n) => !n.is_read).length);
        }
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setDataLoading(false);
      }
    },
    [notify],
  );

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

      const params = new URLSearchParams(window.location.search);
      const deepTab = params.get('tab') as AppTabId | null;
      const deepTargetId = params.get('targetId');
      if (deepTab) {
        setActiveTab(deepTab);
        if (deepTab === 'grades' || deepTab === 'grades_manager') {
          if (deepTargetId) setSelectedGradeId(deepTargetId);
        }
        window.history.replaceState({}, '', window.location.pathname);
      } else {
        setActiveTab(typedProfile.role === 'teacher' ? 'lessons_manager' : 'lessons');
      }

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

      const [loadedPrefs] = await Promise.all([
        loadNotificationPreferences(typedProfile.id),
        refreshPushStatus(),
        fetchWorkspaceData(typedProfile),
      ]);
      setNotifPrefs(loadedPrefs);
    } catch {
      setProfile(null);
    } finally {
      setAuthLoading(false);
    }
  }, [fetchWorkspaceData, refreshPushStatus]);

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
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const createdBy = (payload.new as {created_by?: string | null})?.created_by;
            if (!createdBy || createdBy !== profile.id) {
              triggerBrandAlert('lesson');
            }
          }
          fetchWorkspaceData();
        },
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
          const raw = payload.new as NotificationItem;
          // Exclude own actions & deduplicate
          if (raw.actor_id && raw.actor_id === profile.id) return;
          if (seenNotifIdsRef.current.has(raw.id)) return;
          // Role & target user filtering
          if (raw.recipient_role === 'teacher' && profile.role !== 'teacher') return;
          if (raw.recipient_role === 'student' && profile.role !== 'student') return;
          if (
            raw.target_user_id &&
            raw.target_user_id !== profile.id &&
            profile.role !== 'teacher'
          ) {
            return;
          }

          seenNotifIdsRef.current.add(raw.id);
          const item: NotificationItem = {...raw, is_read: false};
          setNotifications((prev) => [item, ...prev.slice(0, 39)]);
          setUnreadNotifs((c) => c + 1);

          if (item.type === 'message' || item.type === 'lesson') {
            triggerBrandAlert(item.type);
          }

          const curPrefs = notifPrefsRef.current;
          if (curPrefs.enabled && curPrefs.eventToggles[item.type] !== false) {
            setRealtimeAlertQueue((prev) => [item, ...prev].slice(0, 3));
            setTimeout(() => {
              setRealtimeAlertQueue((prev) => prev.filter((x) => x.id !== item.id));
            }, 6500);

            if (curPrefs.soundEnabled) {
              const preset = curPrefs.soundMap[item.type] || 'pulse';
              playNotificationSound(preset, curPrefs.volume, item.id);
            }
          }
        },
      )
      .on(
        'postgres_changes',
        {event: 'INSERT', schema: 'public', table: 'messages'},
        (payload) => {
          const msg = payload.new as {user_id?: string};
          if (msg.user_id !== profile.id) {
            setUnreadChatCount((prev) => prev + 1);
            triggerBrandAlert('message');
          }
        },
      )
      .subscribe();

    return () => {
      clearInterval(heartbeat);
      supabase.removeChannel(presenceChannel);
      supabase.removeChannel(dataChannel);
    };
  }, [profile, fetchWorkspaceData, triggerBrandAlert]);

  // Listen for Service Worker notification click deep-links
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !profile) return;
    const handleSwMessage = (event: MessageEvent) => {
      const payload = event.data as {
        type?: string;
        data?: {tab?: AppTabId; targetId?: string; notificationId?: string};
      } | null;
      if (payload?.type !== 'OPEN_NOTIFICATION' || !payload.data) return;
      const {tab, targetId} = payload.data;
      if (tab) {
        setActiveTab(tab);
        if ((tab === 'grades' || tab === 'grades_manager') && targetId) {
          setSelectedGradeId(targetId);
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleSwMessage);
  }, [profile]);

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

  // Clear unread chat count and matching brand alert when viewing chat or lessons
  useEffect(() => {
    if (activeTab === 'chat') {
      if (unreadChatCount > 0) setUnreadChatCount(0);
      if (brandAlert?.type === 'message') setBrandAlert(null);
    } else if (
      (activeTab === 'lessons' || activeTab === 'lessons_manager') &&
      brandAlert?.type === 'lesson'
    ) {
      setBrandAlert(null);
    }
  }, [activeTab, unreadChatCount, brandAlert]);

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

  const persistLocalNotifState = useCallback(
    (updater: (prev: Record<string, {is_read?: boolean; is_deleted?: boolean}>) => void) => {
      if (!profileRef.current) return;
      const key = `tswebo_notif_local_${profileRef.current.id}`;
      try {
        const raw = localStorage.getItem(key);
        const obj = raw
          ? (JSON.parse(raw) as Record<string, {is_read?: boolean; is_deleted?: boolean}>)
          : {};
        updater(obj);
        localStorage.setItem(key, JSON.stringify(obj));
      } catch {
        // ignore storage quota errors
      }
    },
    [],
  );

  const handleMarkNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? {...n, is_read: true} : n));
        setUnreadNotifs(next.filter((n) => !n.is_read).length);
        return next;
      });
      persistLocalNotifState((obj) => {
        obj[id] = {...obj[id], is_read: true};
      });
      if (isSupabaseConfigured) {
        try {
          await supabase.rpc('mark_notification_read', {notif_id: id});
        } catch {
          // graceful fallback if SQL migration not run yet
        }
      }
    },
    [persistLocalNotifState],
  );

  const handleMarkAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => {
      persistLocalNotifState((obj) => {
        prev.forEach((n) => {
          obj[n.id] = {...obj[n.id], is_read: true};
        });
      });
      return prev.map((n) => ({...n, is_read: true}));
    });
    setUnreadNotifs(0);
    if (isSupabaseConfigured) {
      try {
        await supabase.rpc('mark_all_notifications_read');
      } catch {
        // ignore if migration pending
      }
    }
  }, [persistLocalNotifState]);

  const handleDeleteNotification = useCallback(
    async (id: string) => {
      setRealtimeAlertQueue((prev) => prev.filter((x) => x.id !== id));
      setNotifications((prev) => {
        const next = prev.filter((n) => n.id !== id);
        setUnreadNotifs(next.filter((n) => !n.is_read).length);
        return next;
      });
      persistLocalNotifState((obj) => {
        obj[id] = {...obj[id], is_deleted: true};
      });
      if (isSupabaseConfigured) {
        try {
          await supabase.rpc('dismiss_notification', {notif_id: id});
        } catch {
          // ignore if migration pending
        }
      }
    },
    [persistLocalNotifState],
  );

  const handleSelectNotification = useCallback(
    (n: NotificationItem) => {
      handleMarkNotificationRead(n.id);
      setRealtimeAlertQueue((prev) => prev.filter((x) => x.id !== n.id));
      const role = profileRef.current?.role;

      if (n.type === 'message' || n.type === 'comment') {
        setActiveTab('chat');
      } else if (n.type === 'lesson') {
        setActiveTab(role === 'teacher' ? 'lessons_manager' : 'lessons');
      } else if (n.type === 'grade') {
        setActiveTab(role === 'teacher' ? 'grades_manager' : 'grades');
        if (n.target_id) setSelectedGradeId(n.target_id);
      } else if (n.type === 'announcement') {
        setActiveTab(role === 'teacher' ? 'announcements_manager' : 'announcements');
      } else if (n.type === 'registration' && role === 'teacher') {
        setActiveTab('accounts');
      } else if (n.type === 'contact' || n.type === 'support') {
        setActiveTab('settings');
      } else if (n.target_tab) {
        setActiveTab(n.target_tab as AppTabId);
      }
    },
    [handleMarkNotificationRead],
  );

  const handleChangeNotifPrefs = useCallback((next: NotificationPreferences) => {
    setNotifPrefs(next);
    if (profileRef.current) {
      saveNotificationPreferences(profileRef.current.id, next);
    }
  }, []);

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
        {id: 'extensions', label: t.tabExtensions, icon: Puzzle},
      ];
    }
    return [
      {id: 'lessons', label: t.tabLessons, icon: BookOpen},
      {id: 'grades', label: t.tabGrades, icon: Award},
      {id: 'announcements', label: t.tabAnnouncements, icon: Package},
      {id: 'practice', label: t.tabPractice, icon: Code2},
      {id: 'chat', label: t.tabChat, icon: MessageSquare, badge: unreadChatCount},
      {id: 'extensions', label: t.tabExtensions, icon: Puzzle},
    ];
  }, [profile, t, unreadChatCount]);

  const mobileNavItems: NavTabItem[] = useMemo(() => {
    if (!profile) return [];
    if (profile.role === 'teacher') {
      return [
        {id: 'lessons_manager', label: t.tabShortLessons, icon: FolderKanban},
        {id: 'chat', label: t.tabShortChat, icon: MessageSquare, badge: unreadChatCount},
        {id: 'practice', label: t.tabShortPractice, icon: Code2},
        {id: 'accounts', label: t.tabShortAccounts, icon: Users},
        {id: 'announcements_manager', label: t.tabShortAnnouncements, icon: Megaphone},
        {id: 'extensions', label: t.tabShortExtensions, icon: Puzzle},
        {id: 'settings', label: t.tabShortSettings, icon: Settings},
      ];
    }
    return [
      {id: 'lessons', label: t.tabShortLessons, icon: BookOpen},
      {id: 'grades', label: t.tabShortGrades, icon: Award},
      {id: 'announcements', label: t.tabShortTools, icon: Package},
      {id: 'practice', label: t.tabShortPractice, icon: Code2},
      {id: 'chat', label: t.tabShortChat, icon: MessageSquare, badge: unreadChatCount},
      {id: 'extensions', label: t.tabShortExtensions, icon: Puzzle},
    ];
  }, [profile, t, unreadChatCount]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center text-[#FFFFFF] font-mono text-sm">
        <div className="flex flex-col items-center gap-4">
          <WebDGhazwetLogo size="lg" alt="Web D Ghazwet" />
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#F5D900]">
            <span className="h-2 w-2 rounded-full bg-[#F5D900]" />
            <span>Web D Ghazwet</span>
          </div>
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
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
      className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-[#141416] dark:text-[#F8F8FA] flex"
    >
      <OfflineBanner t={t} />

      {/* Desktop Floating Soft UI Sidebar */}
      <aside className="hidden md:flex md:w-68 md:flex-col md:fixed md:inset-y-3 md:start-3 z-30 liquid-glass-panel rounded-3xl overflow-hidden">
        <div className="px-5 py-4 flex items-center gap-3 border-b border-black/[0.08] dark:border-white/10">
          <WebDGhazwetLogo
            size="md"
            alt={siteSettings.platform_name || 'Web D Ghazwet'}
            alertEvent={brandAlert}
          />
          <motion.span
            key={brandAlert ? `sidebar-brand-${brandAlert.key}` : 'sidebar-brand-idle'}
            animate={
              brandAlert && !prefersReducedMotion
                ? {scale: [1, 1.03, 1]}
                : undefined
            }
            transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
            className="text-lg font-extrabold tracking-tight text-[#171717] dark:text-[#FFFFFF] truncate"
          >
            {siteSettings.platform_name || t.brandName}
          </motion.span>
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
                className={`group relative w-full min-h-[46px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-all duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[#141416] dark:text-[#F8F8FA]'
                    : 'text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#141416] dark:hover:text-[#F8F8FA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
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
                  className="h-9 w-9 rounded-full object-cover border border-[#E6C200] dark:border-[#F5D900] shrink-0"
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
        <TopNavbar
          profile={profile}
          siteSettings={siteSettings}
          activeTab={activeTab}
          notifications={notifications}
          unreadCount={unreadNotifs}
          notifPrefs={notifPrefs}
          brandAlert={brandAlert}
          t={t}
          onOpenSearch={() => setSearchOpen(true)}
          onSelectNotification={handleSelectNotification}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onDeleteNotification={handleDeleteNotification}
          onLanguageChange={handleLanguageChange}
          onThemeChange={handleThemeChange}
          onToggleSoundQuick={() =>
            handleChangeNotifPrefs({
              ...notifPrefs,
              soundEnabled: !notifPrefs.soundEnabled,
            })
          }
          onOpenSettings={(scrollToNotifs) => {
            setActiveTab('settings');
            setScrollToNotifSettings(Boolean(scrollToNotifs));
          }}
          onLogout={handleLogout}
        />

        {/* Page Viewport with Smooth GPU Transitions & Safe Top/Bottom Clearance */}
        <main className="flex-1 px-3.5 sm:px-4 md:px-6 pt-5 sm:pt-6 md:pt-7 pb-[calc(6.75rem+env(safe-area-inset-bottom,0px))] md:pb-10 max-w-7xl w-full mx-auto min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 8}}
              animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0}}
              exit={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: -6}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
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

              {activeTab === 'extensions' && (
                <ExtensionsView
                  userId={profile.id}
                  uiLanguage={language}
                  t={t}
                  onNotify={notify}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  profile={profile}
                  siteSettings={siteSettings}
                  notifPrefs={notifPrefs}
                  onChangeNotifPrefs={handleChangeNotifPrefs}
                  pushConfig={pushConfig}
                  browserPush={browserPush}
                  onRefreshPushState={refreshPushStatus}
                  scrollToNotifSettings={scrollToNotifSettings}
                  onResetScrollToNotifSettings={() => setScrollToNotifSettings(false)}
                  onProfileUpdated={(updated) => setProfile(updated)}
                  onSiteSettingsUpdated={(updated) => setSiteSettings(updated)}
                  onLanguageChange={handleLanguageChange}
                  onThemeChange={handleThemeChange}
                  onLogout={handleLogout}
                  onOpenTab={(tab) => setActiveTab(tab)}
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

      {/* Mobile-Only Floating Glassmorphic Bottom Navigation Bar */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 mx-3 mb-3 pb-safe pointer-events-none"
      >
        <div
          className={`pointer-events-auto floating-glass-dock mx-auto w-full max-w-md rounded-2xl p-1.5 grid items-center gap-1 overflow-hidden ${
            mobileNavItems.length >= 7
              ? 'grid-cols-7'
              : mobileNavItems.length === 6
                ? 'grid-cols-6'
                : 'grid-cols-5'
          }`}
        >
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={`group relative min-h-[46px] min-w-0 w-full flex items-center justify-center rounded-xl transition-transform duration-150 active:scale-[0.92] cursor-pointer select-none ${
                  active
                    ? 'text-[#F5D900]'
                    : 'text-[#B8B8B8] hover:text-[#FFFFFF] hover:bg-white/[0.06]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobileBottomNavActive"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    aria-hidden="true"
                    className="floating-glass-dock-active absolute inset-0.5 rounded-xl pointer-events-none"
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <Icon
                    className={`h-5 w-5 transition-transform duration-200 ${
                      active ? 'scale-110' : 'group-hover:scale-105'
                    }`}
                  />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -end-2 min-w-[16px] h-4 rounded-full bg-[#F5D900] text-[#090909] ring-2 ring-[#141416] text-[10px] font-extrabold font-mono flex items-center justify-center px-1 tabular-nums leading-none">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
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

      <NotificationToastStack
        items={realtimeAlertQueue}
        t={t}
        onDismiss={(id) =>
          setRealtimeAlertQueue((prev) => prev.filter((item) => item.id !== id))
        }
        onSelect={handleSelectNotification}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </motion.div>
  );
}
