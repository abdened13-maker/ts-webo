import React, {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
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
import {EmeraldGemLogo} from '../ui/EmeraldGemLogo';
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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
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

      ctx.fillStyle = 'rgba(7, 8, 10, 0.16)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `${fontSize}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        const colorRoll = i % 3;
        ctx.fillStyle =
          colorRoll === 0
            ? 'rgba(209, 254, 23, 0.25)'
            : colorRoll === 1
              ? 'rgba(247, 247, 248, 0.14)'
              : 'rgba(163, 217, 0, 0.2)';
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

      await onLoggedIn();
    } catch (err) {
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
    <div className="relative min-h-screen w-full overflow-hidden bg-[#07080a] text-[#f7f7f8] flex flex-col items-center justify-center p-4">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-70"
      />

      {/* Ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 start-1/4 h-96 w-96 rounded-full bg-[#d1fe17]/8 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-40 end-1/4 h-96 w-96 rounded-full bg-white/[0.04] blur-3xl"
      />

      {/* Floating code symbols */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {CODE_TOKENS.map((token, idx) => (
          <motion.span
            key={token + idx}
            initial={{opacity: 0.08, y: 0}}
            animate={{
              y: [0, -18, 0],
              opacity: [0.08, 0.22, 0.08],
            }}
            transition={{
              duration: 5 + (idx % 4),
              repeat: Infinity,
              delay: idx * 0.4,
            }}
            style={{
              left: `${(idx * 8.3 + 4) % 92}%`,
              top: `${(idx * 13 + 8) % 86}%`,
            }}
            className="absolute font-mono text-xs md:text-sm text-[#d1fe17]/25 select-none"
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
        initial={{opacity: 0, y: 18, filter: 'blur(6px)'}}
        animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
        transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
        className="relative z-10 w-full max-w-md"
      >
        <TiltCard maxTilt={4} className="rounded-3xl bg-[#121418]/88 backdrop-blur-2xl border border-white/10 shadow-[0_28px_60px_-15px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)] p-7 md:p-9">
          <div className="flex flex-col items-center text-center mb-7">
            <EmeraldGemLogo size="lg" alt="TS Webo" className="mb-4" />
            <h1 className="text-2xl font-bold text-white tracking-tight text-balance">
              {t.loginTitle}
            </h1>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-sm">
              {t.loginSubtitle}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{t.supabaseMissingBanner}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSetupModal(true)}
                className="liquid-btn liquid-btn-tint inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#d1fe17]"
              >
                <Database className="h-3.5 w-3.5 relative z-10" />
                <span className="relative z-10">{t.openSetupGuide}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {t.username}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  className="w-full min-h-[46px] rounded-xl bg-[#07080a]/90 border border-white/10 ps-10 pe-4 text-sm text-white placeholder:text-zinc-500 font-mono focus:border-[#d1fe17] focus:outline-none focus:ring-2 focus:ring-[#d1fe17]/20 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {t.password}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-zinc-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full min-h-[46px] rounded-xl bg-[#07080a]/90 border border-white/10 ps-10 pe-12 text-sm text-white placeholder:text-zinc-500 focus:border-[#d1fe17] focus:outline-none focus:ring-2 focus:ring-[#d1fe17]/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  className="liquid-btn liquid-btn-glass absolute top-1/2 -translate-y-1/2 end-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-zinc-300 hover:text-[#d1fe17]"
                >
                  <span className="relative z-10">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="liquid-btn liquid-btn-primary mt-3 w-full min-h-[50px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              {loading ? (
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
          <div className="w-full max-w-lg rounded-2xl liquid-glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{t.setupGuideTitle}</h2>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                className="liquid-btn liquid-btn-glass min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-zinc-300"
              >
                <X className="h-4 w-4 relative z-10" />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-zinc-300 leading-relaxed list-decimal list-inside">
              <li>Set <code className="font-mono text-[#d1fe17]">VITE_SUPABASE_URL</code>, <code className="font-mono text-[#d1fe17]">VITE_SUPABASE_ANON_KEY</code>, and <code className="font-mono text-[#d1fe17]">SUPABASE_SERVICE_ROLE_KEY</code> in environment variables.</li>
              <li>Execute <code className="font-mono text-[#d1fe17]">supabase/schema.sql</code> inside your Supabase SQL Editor.</li>
              <li>Create your first teacher user in Supabase Auth using <code className="font-mono text-emerald-300">teacher@tswebo.app</code> and run the promotion SQL below.</li>
            </ol>
            <pre dir="ltr" className="rounded-xl bg-[#07080a] border border-white/10 p-3 text-xs font-mono text-[#d1fe17] overflow-x-auto">
{`update public.profiles
set role = 'teacher', display_name = 'الأستاذ'
where username = 'teacher';`}
            </pre>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopySqlSnippet}
                className="liquid-btn liquid-btn-tint inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  {copiedSql ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedSql ? t.copiedSql : t.copySql}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                className="liquid-btn liquid-btn-glass rounded-xl px-4 py-2 text-xs font-semibold text-white"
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
