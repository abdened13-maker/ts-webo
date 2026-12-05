import React from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';

export const WEBD_GHAZWET_LOGO_SRC =
  '/assets/aistudio/60af2ad1-bd0d-4653-bcaa-a8c2a203ecac_removalai_preview_b5e02c97.png';

export type BrandAlertType = 'message' | 'lesson';

export interface BrandAlertState {
  type: BrandAlertType;
  key: number;
}

interface WebDGhazwetLogoProps {
  size?: 'sm' | 'md' | 'lg';
  alt?: string;
  className?: string;
  variant?: 'badge' | 'hero';
  celebrate?: boolean;
  alertEvent?: BrandAlertState | null;
}

const FLOATING_SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-11 h-7',
  md: 'w-14 h-9',
  lg: 'w-44 h-[112px] sm:w-52 sm:h-[132px]',
};

const CELEBRATION_PARTICLES = [
  {x: -74, y: -38, size: 6, color: '#FFA726', delay: 0.04},
  {x: 78, y: -36, size: 6, color: '#38BDF8', delay: 0.06},
  {x: -88, y: 6, size: 5, color: '#38BDF8', delay: 0.08},
  {x: 90, y: 8, size: 5, color: '#F5D900', delay: 0.05},
  {x: -54, y: -62, size: 4, color: '#F5D900', delay: 0.1},
  {x: 56, y: -60, size: 4, color: '#0EA5E9', delay: 0.12},
  {x: -66, y: 36, size: 5, color: '#FF9800', delay: 0.09},
  {x: 68, y: 34, size: 5, color: '#38BDF8', delay: 0.11},
  {x: -24, y: -68, size: 4, color: '#38BDF8', delay: 0.07},
  {x: 26, y: -66, size: 4, color: '#FFA726', delay: 0.09},
  {x: -34, y: 46, size: 4, color: '#F5D900', delay: 0.13},
  {x: 36, y: 44, size: 4, color: '#0EA5E9', delay: 0.1},
];

export const WebDGhazwetLogo: React.FC<WebDGhazwetLogoProps> = ({
  size = 'md',
  alt = 'Web D Ghazwet',
  className = '',
  variant,
  celebrate = false,
  alertEvent = null,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const resolvedVariant = variant ?? (size === 'lg' ? 'hero' : 'badge');

  if (resolvedVariant === 'hero') {
    return (
      <div
        className={`relative w-44 h-[112px] sm:w-52 sm:h-[132px] mx-auto shrink-0 select-none overflow-visible ${className}`}
      >
        {/* Ambient radial glow behind the logo: calm by default, vibrant orange-gold & cyan-blue burst on login success */}
        <motion.span
          aria-hidden="true"
          animate={
            celebrate
              ? {
                  opacity: [0.35, 0.95, 0.78],
                  scale: [0.95, 1.24, 1.12],
                }
              : {
                  opacity: 0.36,
                  scale: 1,
                }
          }
          transition={
            celebrate
              ? {duration: 0.75, ease: [0.16, 1, 0.3, 1]}
              : {duration: 0.3}
          }
          className={`pointer-events-none absolute -inset-x-6 -top-3 bottom-0 rounded-full blur-2xl ${
            !celebrate && !prefersReducedMotion ? 'webd-hero-aura-calm' : ''
          }`}
          style={{
            background: celebrate
              ? 'radial-gradient(circle at 38% 45%, rgba(255, 145, 0, 0.58), transparent 58%), radial-gradient(circle at 66% 45%, rgba(14, 165, 233, 0.52), transparent 60%)'
              : 'radial-gradient(circle at 40% 48%, rgba(255, 153, 0, 0.26), transparent 60%), radial-gradient(circle at 65% 48%, rgba(56, 189, 248, 0.2), transparent 60%)',
          }}
        />

        {/* Celebratory particles/sparkles — rendered ONLY when login succeeds */}
        {celebrate && !prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            {CELEBRATION_PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{x: 0, y: 0, scale: 0, opacity: 0}}
                animate={{
                  x: p.x,
                  y: p.y,
                  scale: [0, 1.25, 0],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.85,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  boxShadow: `0 0 10px ${p.color}`,
                }}
                className="absolute rounded-full"
              />
            ))}
          </div>
        )}

        {/* Logo artwork + masked diagonal light sweep */}
        <motion.div
          animate={
            celebrate
              ? prefersReducedMotion
                ? {scale: 1.03}
                : {scale: [1, 1.12, 1.04], y: [0, -6, -2]}
              : {scale: 1, y: 0}
          }
          transition={
            celebrate
              ? {duration: 0.72, ease: [0.16, 1, 0.3, 1]}
              : {duration: 0.25}
          }
          className="relative z-10 w-full aspect-square"
        >
          <img
            src={WEBD_GHAZWET_LOGO_SRC}
            alt={alt}
            decoding="async"
            loading="eager"
            className={`relative z-10 h-full w-full object-contain block transition-[filter] duration-500 ${
              celebrate
                ? 'drop-shadow-[0_0_22px_rgba(255,153,0,0.55)]'
                : 'drop-shadow-[0_8px_18px_rgba(0,0,0,0.48)]'
            }`}
          />

          {/* Light sweep masked strictly to the logo pixels */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
            style={{
              maskImage: `url("${WEBD_GHAZWET_LOGO_SRC}")`,
              WebkitMaskImage: `url("${WEBD_GHAZWET_LOGO_SRC}")`,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          >
            {celebrate && !prefersReducedMotion ? (
              <motion.div
                initial={{x: '-125%'}}
                animate={{x: '145%'}}
                transition={{duration: 0.78, ease: [0.22, 1, 0.36, 1]}}
                className="absolute inset-y-0 w-1/2 skew-x-[-20deg]"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.78) 46%, rgba(255, 196, 61, 0.55) 60%, rgba(56, 189, 248, 0.4) 72%, transparent)',
                }}
              />
            ) : !prefersReducedMotion ? (
              <div
                className="webd-hero-sheen-calm absolute inset-y-0 w-1/3"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent)',
                }}
              />
            ) : null}
          </div>
        </motion.div>
      </div>
    );
  }

  const isAlertActive = Boolean(alertEvent);

  return (
    <div
      className={`living-webd-logo relative flex items-center justify-center shrink-0 select-none overflow-visible ${FLOATING_SIZE_CLASSES[size]} ${className}`}
    >
      {/* Boxless soft ambient aura behind emblem; pulses warm orange-gold + cyan on new message/lesson */}
      <motion.span
        key={alertEvent ? `aura-${alertEvent.key}` : 'aura-idle'}
        aria-hidden="true"
        animate={
          isAlertActive && !prefersReducedMotion
            ? {
                opacity: [0.25, 0.92, 0.45],
                scale: [0.95, 1.32, 1.08],
              }
            : {opacity: isAlertActive ? 0.65 : undefined, scale: 1}
        }
        transition={
          isAlertActive
            ? {duration: 1.05, ease: [0.16, 1, 0.3, 1]}
            : {duration: 0.25}
        }
        className="living-webd-aura"
        style={
          isAlertActive
            ? {
                background:
                  alertEvent?.type === 'message'
                    ? 'radial-gradient(circle at 42% 48%, rgba(255, 153, 0, 0.65), rgba(56, 189, 248, 0.55) 65%, transparent 100%)'
                    : 'radial-gradient(circle at 42% 48%, rgba(245, 217, 0, 0.68), rgba(255, 153, 0, 0.45) 65%, transparent 100%)',
              }
            : undefined
        }
      />

      {/* Clean boxless floating emblem with gentle spring bounce/pop + masked light sweep on incoming alert */}
      <motion.div
        key={alertEvent ? `emblem-${alertEvent.key}` : 'emblem-idle'}
        animate={
          isAlertActive && !prefersReducedMotion
            ? {scale: [1, 1.15, 0.97, 1.04, 1], y: [0, -4, 0]}
            : {scale: 1, y: 0}
        }
        transition={
          isAlertActive
            ? {duration: 0.72, ease: [0.16, 1, 0.3, 1]}
            : {duration: 0.2}
        }
        className="relative z-10 w-full aspect-square self-start"
      >
        <img
          src={WEBD_GHAZWET_LOGO_SRC}
          alt={alt}
          decoding="async"
          loading="eager"
          className="h-full w-full object-contain block drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]"
        />

        {/* Masked light sweep strictly over the logo silhouette on alert */}
        {isAlertActive && !prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
            style={{
              maskImage: `url("${WEBD_GHAZWET_LOGO_SRC}")`,
              WebkitMaskImage: `url("${WEBD_GHAZWET_LOGO_SRC}")`,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          >
            <motion.div
              initial={{x: '-125%'}}
              animate={{x: '145%'}}
              transition={{duration: 0.72, ease: [0.22, 1, 0.36, 1]}}
              className="absolute inset-y-0 w-1/2 skew-x-[-20deg]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.85) 48%, rgba(245, 217, 0, 0.6) 62%, rgba(56, 189, 248, 0.45) 75%, transparent)',
              }}
            />
          </div>
        )}
      </motion.div>

      {/* Clean pulsing notification indicator badge that appears on new message/lesson and clears smoothly */}
      <AnimatePresence>
        {alertEvent && (
          <motion.span
            key={`badge-${alertEvent.key}`}
            initial={{scale: 0, opacity: 0}}
            animate={{scale: 1, opacity: 1}}
            exit={{scale: 0, opacity: 0}}
            transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
            aria-hidden="true"
            className="pointer-events-none absolute -top-0.5 -end-1 z-30 flex h-2.5 w-2.5 items-center justify-center"
          >
            {!prefersReducedMotion && (
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                  alertEvent.type === 'message' ? 'bg-[#38BDF8]' : 'bg-[#F5D900]'
                }`}
              />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ring-2 ring-[#141417] ${
                alertEvent.type === 'message'
                  ? 'bg-[#FFA726] shadow-[0_0_8px_rgba(255,167,38,0.85)]'
                  : 'bg-[#F5D900] shadow-[0_0_8px_rgba(245,217,0,0.85)]'
              }`}
            />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
};

export const EmeraldGemLogo = WebDGhazwetLogo;
