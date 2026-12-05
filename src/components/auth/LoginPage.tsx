import React, {useEffect, useRef, useState} from 'react';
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
import {isSupabaseConfigured, supabase, usernameToEmail} from '../../lib/supabase';
import {normalizeUsername} from '../../lib/sanitize';
import type {Language} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {TiltCard} from '../ui/TiltCard';
import {WebDGhazwetLogo} from '../ui/EmeraldGemLogo';
import {LanguageCycleButton} from '../ui/LanguageCycleButton';

const CODE_TOKENS = ['<div>', 'const', '=>', '{}', 'async', 'await', 'type', '</>', '[]', 'flex', 'grid', 'npm'];

interface LoginPageProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  t: TranslationDict;
  onLoggedIn: () => Promise<void>;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  language,
  onChangeLanguage,
  t,
  onLoggedIn,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Subtle programmer code-rain canvas animation
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const chars = '01{}[]<>/*=+-;constletasync';
    const fontSize = 14;
    let columns = 0;
    let drops: number[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = Math.floor(canvas.width / 22);
      drops = Array.from({length: columns}, () => Math.random() * -40);
    };

    resize();
    window.addEventListener('resize', resize);

    let lastTime = 0;
    const draw = (time: number) => {
      animId = requestAnimationFrame(draw);
      if (time - lastTime < 55) return;
      lastTime = time;

      ctx.fillStyle = 'rgba(9, 9, 9, 0.16)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `${fontSize}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        const colorRoll = i % 3;
        ctx.fillStyle =
          colorRoll === 0
            ? 'rgba(245, 217, 0, 0.22)'
            : colorRoll === 1
              ? 'rgba(255, 255, 255, 0.12)'
              : 'rgba(230, 194, 0, 0.18)';
        ctx.fillText(text, i * 22, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 0.65;
      }
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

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
    try {
      const email = usernameToEmail(cleanUser);
      const {data, error} = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user || !data.session) {
        setErrorMsg(error?.message === 'Email not confirmed' ? error.message : t.invalidCredentials);
        return;
      }

      let {data: profile, error: profErr} = await supabase
        .from('profiles')
        .select('id, is_active, role')
        .eq('id', data.user.id)
        .maybeSingle();

      if (!profErr && !profile) {
        const {data: ensured, error: ensureErr} = await supabase.rpc('ensure_own_profile');
        if (!ensureErr && ensured) {
          profile = ensured as {id: string; is_active: boolean; role: string};
        } else if (ensureErr) {
          profErr = ensureErr;
        }
      }

      if (profErr) {
        await supabase.auth.signOut();
        setErrorMsg(profErr.message);
        return;
      }

      if (!profile) {
        await supabase.auth.signOut();
        setErrorMsg(
          'Profile record is missing in public.profiles. Please run the setup SQL for this user.',
        );
        return;
      }

      if (profile.is_active === false) {
        await supabase.auth.signOut();
        setErrorMsg(t.accountDisabled);
        return;
      }

      setLoginSuccess(true);
      await new Promise((resolve) =>
        setTimeout(resolve, prefersReducedMotion ? 180 : 980),
      );
      await onLoggedIn();
    } catch (err) {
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
    <div className="relative min-h-screen w-full overflow-hidden bg-[#090909] text-white flex flex-col items-center justify-center p-4">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-65"
      />

      {/* Ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 start-1/4 h-96 w-96 rounded-full bg-[#F5D900]/7 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-40 end-1/4 h-96 w-96 rounded-full bg-white/[0.03] blur-3xl"
      />

      {/* Floating code symbols */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {CODE_TOKENS.map((token, idx) => (
          <motion.span
            key={token + idx}
            initial={{opacity: 0.08, y: 0}}
            animate={
              prefersReducedMotion
                ? {opacity: 0.12}
                : {
                    y: [0, -18, 0],
                    opacity: [0.08, 0.2, 0.08],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: 5 + (idx % 4),
                    repeat: Infinity,
                    delay: idx * 0.4,
                  }
            }
            style={{
              insetInlineStart: `${(idx * 8.3 + 4) % 92}%`,
              top: `${(idx * 13 + 8) % 86}%`,
            }}
            className="absolute font-mono text-xs md:text-sm text-[#F5D900]/22 select-none"
          >
            {token}
          </motion.span>
        ))}
      </div>

      {/* Top language switcher — Single Smooth Cycling Button (AR · EN · FR) */}
      <div className="relative z-10 mb-6 flex justify-center">
        <LanguageCycleButton
          language={language}
          onChangeLanguage={onChangeLanguage}
          variant="compact"
        />
      </div>

      {/* Centered Soft UI 3D Tilt Login Card */}
      <motion.div
        initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 18, filter: 'blur(6px)'}}
        animate={
          loginSuccess
            ? prefersReducedMotion
              ? {opacity: 0}
              : {opacity: 0, scale: 1.02, filter: 'blur(4px)'}
            : prefersReducedMotion
              ? {opacity: 1}
              : {opacity: 1, y: 0, filter: 'blur(0px)'}
        }
        transition={
          loginSuccess
            ? {duration: 0.3, delay: prefersReducedMotion ? 0 : 0.68, ease: [0.16, 1, 0.3, 1]}
            : {duration: 0.35, ease: [0.16, 1, 0.3, 1]}
        }
        className="relative z-10 w-full max-w-md"
      >
        <TiltCard maxTilt={4} className="rounded-3xl bg-[#171717]/95 backdrop-blur-xl border border-white/12 shadow-[var(--shadow-lg)] p-7 md:p-9">
          <div className="flex flex-col items-center text-center mb-7">
            <WebDGhazwetLogo
              size="lg"
              alt="Web D Ghazwet"
              celebrate={loginSuccess}
              className="mb-4"
            />
            <h1 className="text-2xl font-bold text-white tracking-tight text-balance">
              {t.loginTitle}
            </h1>
            <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed max-w-sm">
              {t.loginSubtitle}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{t.supabaseMissingBanner}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSetupModal(true)}
                className="liquid-btn liquid-btn-tint inline-flex items-center gap-2 rounded-xl px-3.5 min-h-[40px] text-xs font-semibold text-[#F5D900]"
              >
                <Database className="h-3.5 w-3.5 relative z-10" />
                <span className="relative z-10">{t.openSetupGuide}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                {t.username}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[#A3A3A3]" />
                <input
                  type="text"
                  required
                  disabled={loading || loginSuccess}
                  autoComplete="username"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  className="w-full min-h-[46px] rounded-xl bg-[#090909] border border-white/12 ps-10 pe-4 text-base sm:text-sm text-white placeholder:text-[#777777] font-mono focus:border-[#F5D900] focus:outline-none focus:ring-2 focus:ring-[#F5D900]/25 transition disabled:opacity-70"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                {t.password}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[#A3A3A3]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={loading || loginSuccess}
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full min-h-[46px] rounded-xl bg-[#090909] border border-white/12 ps-10 pe-12 text-base sm:text-sm text-white placeholder:text-[#777777] focus:border-[#F5D900] focus:outline-none focus:ring-2 focus:ring-[#F5D900]/25 transition disabled:opacity-70"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  className="liquid-btn liquid-btn-glass absolute top-1/2 -translate-y-1/2 end-1 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#A3A3A3] hover:text-[#F5D900]"
                >
                  <span className="relative z-10">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || loginSuccess}
              className="liquid-btn liquid-btn-primary mt-3 w-full min-h-[50px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 disabled:opacity-75"
            >
              {loginSuccess ? (
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Check className="h-4 w-4" />
                  <span>{t.signIn}</span>
                </span>
              ) : loading ? (
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.signingIn}</span>
                </span>
              ) : (
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>{t.signIn}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </span>
              )}
            </button>
          </form>
        </TiltCard>
      </motion.div>

      {/* Setup Guide Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl ds-popover bg-[#171717] text-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white">{t.setupGuideTitle}</h2>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                aria-label={t.close}
                className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#A3A3A3] hover:text-white"
              >
                <X className="h-4 w-4 relative z-10" />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-[#A3A3A3] leading-relaxed list-decimal list-inside">
              <li>Set <code className="font-mono text-[#F5D900]">VITE_SUPABASE_URL</code>, <code className="font-mono text-[#F5D900]">VITE_SUPABASE_ANON_KEY</code>, and <code className="font-mono text-[#F5D900]">SUPABASE_SERVICE_ROLE_KEY</code> in environment variables.</li>
              <li>Execute <code className="font-mono text-[#F5D900]">supabase/schema.sql</code> inside your Supabase SQL Editor.</li>
              <li>Create your first teacher user in Supabase Auth using <code className="font-mono text-green-400">teacher@tswebo.app</code> and run the promotion SQL below.</li>
            </ol>
            <pre dir="ltr" className="rounded-xl bg-[#090909] border border-white/12 p-3 text-xs font-mono text-[#F5D900] overflow-x-auto">
{`update public.profiles
set role = 'teacher', display_name = 'الأستاذ'
where username = 'teacher';`}
            </pre>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopySqlSnippet}
                className="liquid-btn liquid-btn-tint inline-flex items-center gap-2 rounded-xl px-4 min-h-[40px] text-xs font-semibold"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  {copiedSql ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedSql ? t.copiedSql : t.copySql}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                className="liquid-btn liquid-btn-glass rounded-xl px-4 min-h-[40px] text-xs font-semibold text-white"
              >
                <span className="relative z-10">{t.close}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
