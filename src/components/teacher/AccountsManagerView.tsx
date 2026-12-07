import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  UserPlus,
  Search,
  KeyRound,
  Ban,
  CheckCircle2,
  Trash2,
  X,
  Loader2,
  Users,
  Activity,
  BookOpen,
  Eye,
  EyeOff,
} from 'lucide-react';
import type {Profile, UserRole} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {supabase} from '../../lib/supabase';
import {normalizeUsername, sanitizeText} from '../../lib/sanitize';

interface AccountsManagerViewProps {
  currentUser: Profile;
  profiles: Profile[];
  onlineUserIds: Set<string>;
  totalLessons: number;
  onRefreshProfiles: () => Promise<void>;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type StatusFilter = 'all' | 'active' | 'inactive';

const DEFAULT_SECTIONS = [
  'TS Webo - G1',
  'TS Webo - G2',
  'Web Dev A',
  'Web Dev B',
  'Full-Stack A',
  'Full-Stack B',
];

export const AccountsManagerView: React.FC<AccountsManagerViewProps> = ({
  currentUser,
  profiles,
  onlineUserIds,
  totalLessons,
  onRefreshProfiles,
  t,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');

  const allowedSections = useMemo(() => {
    const raw = currentUser.allowed_sections;
    return Array.isArray(raw) && raw.length > 0 ? raw : ['*'];
  }, [currentUser.allowed_sections]);

  const isFullScopeTeacher = allowedSections.includes('*');

  const sectionOptions = useMemo(() => {
    if (!isFullScopeTeacher) {
      return allowedSections.filter((s) => s && s !== '*');
    }
    const merged = new Set<string>(DEFAULT_SECTIONS);
    profiles.forEach((p) => {
      if (p.section && p.section.trim()) merged.add(p.section.trim());
    });
    return Array.from(merged);
  }, [isFullScopeTeacher, allowedSections, profiles]);

  // Create Account Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>('student');
  const [selectedSection, setSelectedSection] = useState<string>(
    () => sectionOptions[0] || DEFAULT_SECTIONS[0],
  );
  const [customSection, setCustomSection] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<Profile | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  const stats = useMemo(() => {
    const studentCount = profiles.filter((p) => p.role === 'student').length;
    const now = Date.now();
    const activeToday = profiles.filter((p) => {
      if (onlineUserIds.has(p.id)) return true;
      const seenMs = new Date(p.last_seen).getTime();
      return Number.isFinite(seenMs) && now - seenMs <= 24 * 60 * 60 * 1000;
    }).length;
    return {studentCount, activeToday, totalLessons};
  }, [profiles, onlineUserIds, totalLessons]);

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'inactive' && p.is_active) return false;
      if (sectionFilter !== 'all' && (p.section || '') !== sectionFilter) return false;
      if (!q) return true;
      return (
        p.username.toLowerCase().includes(q) ||
        p.display_name.toLowerCase().includes(q) ||
        (p.section || '').toLowerCase().includes(q)
      );
    });
  }, [profiles, search, statusFilter, sectionFilter]);

  const getTokenHeader = async () => {
    const {data} = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Missing active session token');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  /**
   * Invokes the Supabase Edge Function `manage-accounts` first.
   * Falls back to `/api/admin/users` ONLY if the Edge Function has not been deployed yet (404 / fetch error).
   * Never exposes or uses SUPABASE_SERVICE_ROLE_KEY in client code.
   */
  const callAccountAdminApi = async (
    edgePayload: Record<string, unknown>,
    fallbackUrl: string,
    fallbackMethod: 'POST' | 'PATCH' | 'DELETE',
    fallbackBody?: Record<string, unknown>,
  ) => {
    const {data: rawData, error} = await supabase.functions.invoke('manage-accounts', {
      body: edgePayload,
    });

    if (!error) {
      let parsed: Record<string, unknown> | null = null;
      if (typeof rawData === 'string') {
        try {
          parsed = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          parsed = null;
        }
      } else if (rawData && typeof rawData === 'object') {
        parsed = rawData as Record<string, unknown>;
      }

      if (parsed && 'error' in parsed && parsed.error) {
        throw new Error(String(parsed.error));
      }
      if (parsed) {
        return parsed;
      }
      throw new Error(
        'Edge Function "manage-accounts" returned an empty or invalid response. Make sure the latest supabase/functions/manage-accounts/index.ts is deployed.',
      );
    }

    // Read real error message if Edge Function responded with HTTP 4xx/5xx
    let edgeStatus: number | undefined;
    let edgeMessage = error.message || 'Edge Function error';
    const ctx = (error as {context?: Response}).context;
    if (ctx && typeof ctx.status === 'number') {
      edgeStatus = ctx.status;
      try {
        const cloned = ctx.clone();
        const errJson = (await cloned.json()) as {error?: string};
        if (errJson?.error) edgeMessage = errJson.error;
      } catch {
        // non-JSON response
      }
    }

    const shouldFallbackToServer =
      edgeStatus === 404 ||
      edgeStatus === 503 ||
      error.name === 'FunctionsFetchError' ||
      edgeMessage.includes('Failed to send a request');

    if (!shouldFallbackToServer) {
      throw new Error(edgeMessage);
    }

    const headers = await getTokenHeader();
    const res = await fetch(fallbackUrl, {
      method: fallbackMethod,
      headers,
      body: fallbackBody ? JSON.stringify(fallbackBody) : undefined,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        'Edge Function "manage-accounts" is not deployed in Supabase yet, and this host does not expose the Express /api/admin/users backend. Deploy supabase/functions/manage-accounts and set SUPABASE_SERVICE_ROLE_KEY in Supabase Edge Function secrets.',
      );
    }

    const json = (await res.json()) as {error?: string; [k: string]: unknown};
    if (!res.ok) {
      throw new Error(json?.error || edgeMessage);
    }
    return json;
  };

  const openCreateModal = () => {
    setNewUsername('');
    setNewDisplayName('');
    setNewPassword('');
    setShowNewPassword(false);
    setNewRole('student');
    setSelectedSection(sectionOptions[0] || (isFullScopeTeacher ? '__custom__' : ''));
    setCustomSection('');
    setCreateOpen(true);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = normalizeUsername(newUsername);
    const cleanName = sanitizeText(newDisplayName, 80);
    const resolvedSection =
      selectedSection === '__custom__'
        ? sanitizeText(customSection, 64)
        : sanitizeText(selectedSection, 64);

    if (!cleanName) {
      onNotify('error', `${t.displayName} required`);
      return;
    }
    if (cleanUser.length < 3 || newPassword.length < 6) {
      onNotify('error', 'Username >= 3 chars and password >= 6 chars.');
      return;
    }
    if (newRole === 'student' && !resolvedSection) {
      onNotify('error', t.sectionRequiredError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        action: 'create',
        username: cleanUser,
        displayName: cleanName,
        password: newPassword,
        role: isFullScopeTeacher ? newRole : 'student',
        section: resolvedSection,
      };

      const result = (await callAccountAdminApi(
        payload,
        '/api/admin/users',
        'POST',
        payload,
      )) as {user?: Profile};

      if (!result?.user?.id) {
        throw new Error(
          'Account endpoint succeeded without returning a saved profile record (user.id). Check that manage-accounts Edge Function matches the latest version.',
        );
      }

      await onRefreshProfiles();
      setCreateOpen(false);
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
      setCustomSection('');
      onNotify('success', `${t.accountCreatedSuccess}: @${cleanUser}`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPasswordVal.length < 6) {
      onNotify('error', t.passwordTooShort);
      return;
    }

    setSubmitting(true);
    try {
      await callAccountAdminApi(
        {action: 'reset-password', userId: resetTarget.id, password: resetPasswordVal},
        `/api/admin/users/${resetTarget.id}/password`,
        'PATCH',
        {password: resetPasswordVal},
      );

      setResetTarget(null);
      setResetPasswordVal('');
      onNotify('success', t.resetPassword);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (target: Profile) => {
    try {
      await callAccountAdminApi(
        {action: 'set-status', userId: target.id, isActive: !target.is_active},
        `/api/admin/users/${target.id}/status`,
        'PATCH',
        {isActive: !target.is_active},
      );
      await onRefreshProfiles();
      onNotify('success', target.is_active ? t.disableAccount : t.enableAccount);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDeleteUser = async (target: Profile) => {
    try {
      await callAccountAdminApi(
        {action: 'delete', userId: target.id},
        `/api/admin/users/${target.id}`,
        'DELETE',
      );
      await onRefreshProfiles();
      onNotify('success', t.deleteAccount);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#171717] dark:text-white">
            {t.accountsTitle}
          </h1>
          <p className="mt-1 text-sm text-[#777777] dark:text-[#A3A3A3]">
            {t.accountsSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
        >
          <UserPlus className="h-4 w-4 relative z-10" />
          <span className="relative z-10">{t.addAccount}</span>
        </button>
      </div>

      {/* Stats Strip (computed directly from real Supabase rows + presence) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-3xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
              {t.totalStudents}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-white">
              {stats.studentCount}
            </p>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
              {t.activeToday}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-white">
              {stats.activeToday}
            </p>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-green-500/15 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
              {t.totalLessonsStat}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-white">
              {stats.totalLessons}
            </p>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-toolbar rounded-3xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[#777777] dark:text-[#A3A3A3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchUsersPlaceholder}
            className="ds-input w-full min-h-[42px] rounded-xl ps-10 pe-4 text-base sm:text-sm"
          />
        </div>

        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          aria-label={t.classSection}
          className="ds-input min-h-[42px] rounded-xl px-3 text-xs font-semibold"
        >
          <option value="all">{t.allSectionsFilter}</option>
          {sectionOptions.map((sec) => (
            <option key={sec} value={sec}>
              {sec}
            </option>
          ))}
        </select>

        <div className="w-full sm:w-auto overflow-x-auto pb-0.5 sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="liquid-segmented inline-flex items-center gap-1 p-1 rounded-xl flex-nowrap min-w-max">
            {(['all', 'active', 'inactive'] as StatusFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-[0.98] cursor-pointer ${
                  statusFilter === f
                    ? 'liquid-btn liquid-btn-primary'
                    : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                {f === 'all' ? t.filterAll : f === 'active' ? t.filterActive : t.filterInactive}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filteredProfiles.map((user) => {
          const isOnline = onlineUserIds.has(user.id);
          const isSelf = user.id === currentUser.id;
          return (
            <div key={user.id} className="glass-card rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.display_name}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full object-cover border border-black/10 dark:border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[#E6C200]/18 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/45 dark:border-[#F5D900]/40 flex items-center justify-center text-xs font-bold shrink-0">
                      {user.display_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#171717] dark:text-white truncate">
                      {user.display_name}
                    </p>
                    <p className="text-xs font-mono text-[#777777] dark:text-[#A3A3A3] truncate">
                      @{user.username}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
                    user.is_active
                      ? 'bg-green-500/15 text-green-700 dark:text-green-400'
                      : 'bg-red-500/15 text-red-600 dark:text-red-400'
                  }`}
                >
                  {user.is_active ? t.statusActive : t.statusDisabled}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-black/8 dark:border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
                      user.role === 'teacher'
                        ? 'bg-[#E6C200]/18 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900]'
                        : 'bg-black/5 dark:bg-white/10 text-[#777777] dark:text-[#A3A3A3]'
                    }`}
                  >
                    {user.role === 'teacher' ? t.roleTeacher : t.roleStudent}
                  </span>
                  {user.section && (
                    <span className="text-[#777777] dark:text-[#A3A3A3] font-medium">
                      {user.section}
                    </span>
                  )}
                  {isOnline && (
                    <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 font-semibold">
                      <span className="h-2 w-2 rounded-full bg-green-500" />
                      {t.onlineNow}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(user);
                      setResetPasswordVal('');
                    }}
                    title={t.resetPassword}
                    aria-label={t.resetPassword}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                  {!isSelf && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(user)}
                        title={user.is_active ? t.disableAccount : t.enableAccount}
                        aria-label={user.is_active ? t.disableAccount : t.enableAccount}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-amber-500 hover:bg-amber-500/10 transition-colors"
                      >
                        {user.is_active ? (
                          <Ban className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user)}
                        title={t.deleteAccount}
                        aria-label={t.deleteAccount}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Users Table (>= md) */}
      <div className="hidden md:block glass-surface rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-black/10 dark:border-white/10 text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
                <th className="py-3.5 px-4 text-start">{t.displayName}</th>
                <th className="py-3.5 px-4 text-start">{t.classSection}</th>
                <th className="py-3.5 px-4 text-start">{t.accountRole}</th>
                <th className="py-3.5 px-4 text-start">{t.onlineNow}</th>
                <th className="py-3.5 px-4 text-end">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/8 dark:divide-white/10 text-sm">
              {filteredProfiles.map((user) => {
                const isOnline = onlineUserIds.has(user.id);
                const isSelf = user.id === currentUser.id;
                return (
                  <tr
                    key={user.id}
                    className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.display_name}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 rounded-full object-cover border border-black/10 dark:border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-[#E6C200]/18 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/45 dark:border-[#F5D900]/40 flex items-center justify-center text-xs font-bold shrink-0">
                            {user.display_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#171717] dark:text-white truncate">
                            {user.display_name}
                          </p>
                          <p className="text-xs font-mono text-[#777777] dark:text-[#A3A3A3]">
                            @{user.username}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs font-medium text-[#171717] dark:text-[#A3A3A3]">
                      {user.section || '—'}
                    </td>

                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 ${
                            user.role === 'teacher'
                              ? 'bg-[#E6C200]/18 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900]'
                              : 'bg-black/5 dark:bg-white/10 text-[#777777] dark:text-[#A3A3A3]'
                          }`}
                        >
                          {user.role === 'teacher' ? t.roleTeacher : t.roleStudent}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 ${
                            user.is_active
                              ? 'bg-green-500/15 text-green-700 dark:text-green-400'
                              : 'bg-red-500/15 text-red-600 dark:text-red-400'
                          }`}
                        >
                          {user.is_active ? t.statusActive : t.statusDisabled}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                      {isOnline ? (
                        <span className="inline-flex items-center gap-1.5 text-green-600 dark:text-green-400 font-semibold">
                          <span className="h-2 w-2 rounded-full bg-green-500" />
                          {t.onlineNow}
                        </span>
                      ) : (
                        <span className="text-[#777777] dark:text-[#A3A3A3]">
                          {new Date(user.last_seen).toLocaleString()}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(user);
                            setResetPasswordVal('');
                          }}
                          title={t.resetPassword}
                          aria-label={t.resetPassword}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(user)}
                              title={user.is_active ? t.disableAccount : t.enableAccount}
                              aria-label={user.is_active ? t.disableAccount : t.enableAccount}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-amber-500 hover:bg-amber-500/10 transition-colors"
                            >
                              {user.is_active ? (
                                <Ban className="h-4 w-4" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(user)}
                              title={t.deleteAccount}
                              aria-label={t.deleteAccount}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Account Modal */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => !submitting && setCreateOpen(false)}
          >
            <motion.form
              initial={{opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.98}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateAccount}
              className="ds-popover w-full max-w-md rounded-3xl p-6 space-y-4 max-h-[92vh] overflow-y-auto"
            >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#171717] dark:text-white">{t.addAccount}</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label={t.close}
                className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1">
                {t.displayName}
              </label>
              <input
                type="text"
                required
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder={t.fullNamePlaceholder}
                className="ds-input w-full min-h-[42px] rounded-xl px-3.5 text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1">
                {t.username}
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="student.ali"
                className="ds-input w-full min-h-[42px] rounded-xl px-3.5 text-base sm:text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1">
                {t.password}
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  dir="ltr"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="ds-input w-full min-h-[42px] rounded-xl ps-3.5 pe-12 text-base sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? t.hidePassword : t.showPassword}
                  className="absolute top-1/2 -translate-y-1/2 end-1 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900]"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1">
                {t.classSection}
              </label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                required={newRole === 'student'}
                className="ds-input w-full min-h-[42px] rounded-xl px-3.5 text-base sm:text-sm"
              >
                {sectionOptions.length === 0 && (
                  <option value="">{t.selectSectionPlaceholder}</option>
                )}
                {sectionOptions.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
                {isFullScopeTeacher && (
                  <option value="__custom__">{t.customSectionLabel}</option>
                )}
              </select>
            </div>

            {selectedSection === '__custom__' && isFullScopeTeacher && (
              <div>
                <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1">
                  {t.customSectionLabel}
                </label>
                <input
                  type="text"
                  required={newRole === 'student'}
                  value={customSection}
                  onChange={(e) => setCustomSection(e.target.value)}
                  placeholder={t.customSectionPlaceholder}
                  className="ds-input w-full min-h-[42px] rounded-xl px-3.5 text-base sm:text-sm"
                />
              </div>
            )}

            {isFullScopeTeacher && (
              <div>
                <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1">
                  {t.accountRole}
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="ds-input w-full min-h-[42px] rounded-xl px-3.5 text-base sm:text-sm"
                >
                  <option value="student">{t.roleStudent}</option>
                  <option value="teacher">{t.roleTeacher}</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-bold disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin relative z-10" />}
                <span className="relative z-10">{t.save}</span>
              </button>
            </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Password Modal */}
      <AnimatePresence>
        {resetTarget && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => !submitting && setResetTarget(null)}
          >
            <motion.form
              initial={{opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.98}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleResetPassword}
              className="ds-popover w-full max-w-sm rounded-3xl p-6 space-y-4"
            >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#171717] dark:text-white">
                {t.resetPassword} · @{resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label={t.close}
                className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="password"
              dir="ltr"
              required
              minLength={6}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder={t.newPassword}
              className="ds-input w-full min-h-[44px] rounded-xl px-4 text-base sm:text-sm"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-bold"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin relative z-10" />}
                <span className="relative z-10">{t.updatePassword}</span>
              </button>
            </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
