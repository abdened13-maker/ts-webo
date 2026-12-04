import React, {useMemo, useState} from 'react';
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
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            {t.accountsTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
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
        <div className="glass-surface rounded-3xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
              {t.totalStudents}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111315] dark:text-white">
              {stats.studentCount}
            </p>
          </div>
          <Users className="h-7 w-7 text-lime-700 dark:text-[#d1fe17] opacity-90" />
        </div>

        <div className="glass-surface rounded-3xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
              {t.activeToday}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111315] dark:text-white">
              {stats.activeToday}
            </p>
          </div>
          <Activity className="h-7 w-7 text-emerald-500 dark:text-emerald-400 opacity-90" />
        </div>

        <div className="glass-surface rounded-3xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
              {t.totalLessonsStat}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111315] dark:text-white">
              {stats.totalLessons}
            </p>
          </div>
          <BookOpen className="h-7 w-7 text-lime-700 dark:text-[#d1fe17] opacity-90" />
        </div>
      </div>

      {/* Search & Filters */}
      <div className="liquid-glass-panel rounded-3xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchUsersPlaceholder}
            className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 ps-10 pe-4 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
          />
        </div>

        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          aria-label={t.classSection}
          className="min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3 text-xs font-semibold text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
        >
          <option value="all">{t.allSectionsFilter}</option>
          {sectionOptions.map((sec) => (
            <option key={sec} value={sec}>
              {sec}
            </option>
          ))}
        </select>

        <div className="liquid-segmented flex items-center gap-1 p-1 rounded-xl">
          {(['all', 'active', 'inactive'] as StatusFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === f
                  ? 'liquid-btn liquid-btn-primary'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {f === 'all' ? t.filterAll : f === 'active' ? t.filterActive : t.filterInactive}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-surface rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4 text-start">{t.displayName}</th>
                <th className="py-3.5 px-4 text-start">{t.classSection}</th>
                <th className="py-3.5 px-4 text-start">{t.accountRole}</th>
                <th className="py-3.5 px-4 text-start">{t.onlineNow}</th>
                <th className="py-3.5 px-4 text-end">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-sm">
              {filteredProfiles.map((user) => {
                const isOnline = onlineUserIds.has(user.id);
                const isSelf = user.id === currentUser.id;
                return (
                  <tr
                    key={user.id}
                    className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.display_name}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 rounded-full object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-[#d1fe17] border border-emerald-500/35 flex items-center justify-center text-xs font-bold shrink-0">
                            {user.display_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111315] dark:text-white truncate">
                            {user.display_name}
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                            @{user.username}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-zinc-300">
                      {user.section || '—'}
                    </td>

                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          user.role === 'teacher'
                            ? 'text-lime-700 dark:text-[#d1fe17]'
                            : 'text-slate-600 dark:text-zinc-300'
                        }
                      >
                        {user.role === 'teacher' ? t.roleTeacher : t.roleStudent}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span
                        className={
                          user.is_active
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-500'
                        }
                      >
                        {user.is_active ? t.statusActive : t.statusDisabled}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                      {isOnline ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          {t.onlineNow}
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-zinc-400">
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
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-lime-700 dark:hover:text-[#d1fe17]"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(user)}
                              title={user.is_active ? t.disableAccount : t.enableAccount}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-amber-500"
                            >
                              {user.is_active ? (
                                <Ban className="h-4 w-4" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(user)}
                              title={t.deleteAccount}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-500"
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
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateAccount}
            className="liquid-glass-panel w-full max-w-md rounded-3xl p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111315] dark:text-white">{t.addAccount}</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="liquid-btn liquid-btn-glass min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.displayName}
              </label>
              <input
                type="text"
                required
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder={t.fullNamePlaceholder}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.username}
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="student.ali"
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm font-mono text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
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
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 ps-3.5 pe-11 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? t.hidePassword : t.showPassword}
                  className="absolute top-1/2 -translate-y-1/2 end-2 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-500"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.classSection}
              </label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                required={newRole === 'student'}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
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
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  {t.customSectionLabel}
                </label>
                <input
                  type="text"
                  required={newRole === 'student'}
                  value={customSection}
                  onChange={(e) => setCustomSection(e.target.value)}
                  placeholder={t.customSectionPlaceholder}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
                />
              </div>
            )}

            {isFullScopeTeacher && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  {t.accountRole}
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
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
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleResetPassword}
            className="liquid-glass-panel w-full max-w-sm rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111315] dark:text-white">
                {t.resetPassword} · @{resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="liquid-btn liquid-btn-glass min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl"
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
              className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-4 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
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
          </form>
        </div>
      )}
    </div>
  );
};
