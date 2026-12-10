import React, {useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Database,
  Copy,
  Check,
  X,
} from 'lucide-react';
import type {User as SupabaseUser} from '@supabase/supabase-js';
import {isSupabaseConfigured, supabase, usernameToEmail} from '../../lib/supabase';
import {
  clearPersistedProfileSession,
  resolveOrCreateProfile,
  savePersistedProfileSession,
} from '../../lib/profileSession';
import {normalizeUsername} from '../../lib/sanitize';
import type {Language, Profile} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {WebDGhazwetLogo} from '../ui/EmeraldGemLogo';
import {LanguageCycleButton} from '../ui/LanguageCycleButton';
import {CodeRainBackground} from '../ui/CodeRainBackground';

interface LoginPageProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  t: TranslationDict;
  onLoginFlowChange?: (active: boolean) => void;
  onLoggedIn: (user: SupabaseUser, resolvedProfile: Profile) => Promise<void>;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  language,
  onChangeLanguage,
  t,
  onLoginFlowChange,
  onLoggedIn,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg(t.supabaseMissingBanner);
      return;
    }

    const cleanUser = normalizeUsername(username);
    if (!cleanUser || !password) {
      setErrorMsg(t.invalidCredentials);
      return;
    }

    setLoading(true);
    onLoginFlowChange?.(true);
    try {
      const email = usernameToEmail(cleanUser);
      const {data, error} = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user || !data.session) {
        onLoginFlowChange?.(false);
        setErrorMsg(error?.message === 'Email not confirmed' ? error.message : t.invalidCredentials);
        return;
      }

      const resolved = await resolveOrCreateProfile(data.user);
      if (resolved.isExplicitlyDisabled) {
        clearPersistedProfileSession();
        await supabase.auth.signOut({scope: 'local'}).catch(() => undefined);
        onLoginFlowChange?.(false);
        setErrorMsg(t.accountDisabled);
        return;
      }

      savePersistedProfileSession(resolved.profile);
      setLoginSuccess(true);
      await new Promise((resolve) =>
        setTimeout(resolve, prefersReducedMotion ? 180 : 980),
      );
      await onLoggedIn(data.user, resolved.profile);
      onLoginFlowChange?.(false);
    } catch (err) {
      onLoginFlowChange?.(false);
      setLoginSuccess(false);
      setErrorMsg(err instanceof Error ? err.message : t.invalidCredentials);
    } finally {
      setLoading(false);
    }
  };

  const handleCopySqlSnippet = async () => {
    const quickGuide = `-- 1. Run /supabase/schema.sql in Supabase SQL Editor.\n-- 2. Create first Teacher in Supabase Auth with email: teacher@tswebo.app\n-- 3. Promote to teacher:\nupdate public.profiles set role = 'teacher', display_name = 'الأستاذ' where username = 'teacher';`;
    await navigator.clipboard.writeText(quickGuide);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#07090D] text-white flex flex-col items-center justify-center px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* Multi-colored GPU-accelerated falling code rain background */}
      <CodeRainBackground theme="dark" bgClassName="bg-[#07090D]" />

      {/* Top language switcher — iOS frosted pill (AR · EN · FR) */}
      <motion.div
        initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: -8}}
        animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0}}
        transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
        className="relative z-10 mb-5 flex justify-center"
      >
        <LanguageCycleButton
          language={language}
          onChangeLanguage={onChangeLanguage}
          variant="compact"
        />
      </motion.div>

      {/* Flagship iOS Dark Frosted Glass Login Card */}
      <motion.div
        initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 18, scale: 0.98}}
        animate={
          loginSuccess
            ? prefersReducedMotion
              ? {opacity: 0}
              : {opacity: 0, scale: 1.025}
            : prefersReducedMotion
              ? {opacity: 1}
              : {opacity: 1, y: 0, scale: 1}
        }
        transition={
          loginSuccess
            ? {duration: 0.28, delay: prefersReducedMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1]}
            : {duration: 0.32, ease: [0.16, 1, 0.3, 1]}
        }
        className="relative z-10 w-full max-w-[416px] will-change-transform"
      >
        <div
          className="relative overflow-hidden rounded-[30px] border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 p-6 sm:p-8 shadow-[0_32px_72px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.16)]"
          style={{
            background:
              'linear-gradient(168deg, rgba(22, 26, 37, 0.74) 0%, rgba(12, 15, 22, 0.68) 55%, rgba(8, 10, 16, 0.78) 100%)',
          }}
        >
          {/* Crisp iOS top specular rim highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />

          {/* Existing Web D Ghazaouet emblem unchanged, with subtle GPU levitation */}
          <div className="flex flex-col items-center text-center mb-6">
            <motion.div
              animate={
                prefersReducedMotion || loginSuccess
                  ? {y: 0, opacity: 1}
                  : {y: [0, -5, 0], opacity: [0.97, 1, 0.97]}
              }
              transition={
                prefersReducedMotion || loginSuccess
                  ? {duration: 0.25}
                  : {duration: 4.4, repeat: Infinity, ease: 'easeInOut'}
              }
              className="mb-3 will-change-transform"
            >
              <WebDGhazwetLogo
                size="lg"
                alt="Web D Ghazaouet"
                celebrate={loginSuccess}
              />
            </motion.div>
            <h1 className="text-[22px] sm:text-2xl font-bold text-white tracking-tight text-balance">
              {t.loginTitle}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-white/65 leading-relaxed max-w-[310px]">
              {t.loginSubtitle}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{t.supabaseMissingBanner}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSetupModal(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3.5 min-h-[38px] text-xs font-semibold text-[#F5D900] hover:bg-amber-400/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                <span>{t.openSetupGuide}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <motion.div
              role="alert"
              initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: -4}}
              animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0}}
              className="mb-5 flex items-center gap-2.5 rounded-2xl border border-red-400/30 bg-red-500/12 px-4 py-3 text-sm text-red-200"
            >
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold text-white/75 mb-1.5 px-1"
              >
                {t.username}
              </label>
              <div className="relative group">
                <User className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-white/45 group-focus-within:text-[#F5D900] transition-colors" />
                <input
                  id="login-username"
                  type="text"
                  required
                  disabled={loading || loginSuccess}
                  autoComplete="username"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  className="w-full min-h-[48px] rounded-2xl bg-[#07090D]/70 border border-white/[0.12] ps-10 pe-4 text-base sm:text-[15px] text-white placeholder:text-white/35 font-mono shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] transition-all duration-200 focus:bg-[#0A0D13]/90 focus:border-[#F5D900]/80 focus:outline-none focus:ring-[3px] focus:ring-[#F5D900]/20 disabled:opacity-65"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-white/75 mb-1.5 px-1"
              >
                {t.password}
              </label>
              <div className="relative group">
                <Lock className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-white/45 group-focus-within:text-[#F5D900] transition-colors" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={loading || loginSuccess}
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full min-h-[48px] rounded-2xl bg-[#07090D]/70 border border-white/[0.12] ps-10 pe-12 text-base sm:text-[15px] text-white placeholder:text-white/35 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] transition-all duration-200 focus:bg-[#0A0D13]/90 focus:border-[#F5D900]/80 focus:outline-none focus:ring-[3px] focus:ring-[#F5D900]/20 disabled:opacity-65"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  className="absolute top-1/2 -translate-y-1/2 end-1.5 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-white/50 hover:text-white hover:bg-white/[0.08] active:scale-95 transition-all cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Sole Primary CTA Button */}
            <motion.button
              type="submit"
              disabled={loading || loginSuccess}
              whileTap={prefersReducedMotion ? undefined : {scale: 0.975}}
              transition={{type: 'spring', stiffness: 460, damping: 28}}
              className="mt-2 w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-[#FFE033] to-[#F5C600] text-[#090B10] border border-[#FFF28A]/60 font-bold text-[15px] shadow-[0_14px_32px_-10px_rgba(245,217,0,0.48),inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-105 flex items-center justify-center gap-2.5 cursor-pointer transition-[filter,box-shadow,opacity] duration-150 disabled:opacity-75 disabled:cursor-not-allowed will-change-transform"
            >
              {loginSuccess ? (
                <span className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  <span>{t.signIn}</span>
                </span>
              ) : loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.signingIn}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <span>{t.signIn}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </span>
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>

      {/* Setup Guide Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-lg rounded-[26px] border border-white/[0.14] bg-[#121620]/95 backdrop-blur-2xl text-white p-6 space-y-4 shadow-[0_28px_64px_-16px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white">{t.setupGuideTitle}</h2>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                aria-label={t.close}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] border border-white/10 text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-white/70 leading-relaxed list-decimal list-inside">
              <li>Set <code className="font-mono text-[#F5D900]">VITE_SUPABASE_URL</code>, <code className="font-mono text-[#F5D900]">VITE_SUPABASE_ANON_KEY</code>, and <code className="font-mono text-[#F5D900]">SUPABASE_SERVICE_ROLE_KEY</code> in environment variables.</li>
              <li>Execute <code className="font-mono text-[#F5D900]">supabase/schema.sql</code> inside your Supabase SQL Editor.</li>
              <li>Create your first teacher user in Supabase Auth using <code className="font-mono text-emerald-400">teacher@tswebo.app</code> and run the promotion SQL below.</li>
            </ol>
            <pre dir="ltr" className="rounded-2xl bg-[#07090D] border border-white/12 p-3.5 text-xs font-mono text-[#F5D900] overflow-x-auto">
{`update public.profiles
set role = 'teacher', display_name = 'الأستاذ'
where username = 'teacher';`}
            </pre>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopySqlSnippet}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/15 px-4 min-h-[40px] text-xs font-semibold text-[#F5D900] hover:bg-amber-400/20 transition-colors cursor-pointer"
              >
                {copiedSql ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedSql ? t.copiedSql : t.copySql}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                className="rounded-xl border border-white/12 bg-white/[0.06] px-4 min-h-[40px] text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span>{t.close}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
