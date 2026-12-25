import React, {useEffect, useRef} from 'react';
import type {ThemeMode} from '../../types';

interface CodeRainBackgroundProps {
  theme: ThemeMode;
  bgClassName?: string;
  vivid?: boolean;
}

const CODE_TOKENS = [
  'HTML',
  'CSS',
  'JS',
  '{}',
  '<html>',
  '<div>',
  'const',
  '=>',
  'fetch()',
  '</>',
  'API',
  '01',
  'async',
  'await',
  'return',
  'flex',
  'grid',
  'JSON',
  'TS',
  'useState',
  '<script>',
  'export',
];

const SYNTAX_PALETTE_DARK = [
  '#38BDF8', // Cyan
  '#F59E0B', // Warm Gold
  '#A78BFA', // Soft Violet
  '#10B981', // Emerald Green
  '#FB7185', // Coral Rose
];

const SYNTAX_PALETTE_LIGHT = [
  '#0369A1', // Deep Cyan
  '#B45309', // Muted Amber
  '#6D28D9', // Deep Violet
  '#047857', // Deep Emerald
  '#BE123C', // Deep Coral
];

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  fontSize: number;
  depth: 0 | 1 | 2;
  opacity: number;
  colorIdx: number;
  tokenIdx: number;
  trailLen: number;
  stepInterval: number;
  stepTimer: number;
}

export const CodeRainBackground: React.FC<CodeRainBackgroundProps> = ({
  theme,
  bgClassName = 'bg-[#FAFAFA] dark:bg-[#090A0F]',
  vivid = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', {alpha: true});
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let drops: RainDrop[] = [];
    let rafId: number | null = null;
    let lastTime = performance.now();
    let paused = document.hidden;

    const palette = theme === 'dark' ? SYNTAX_PALETTE_DARK : SYNTAX_PALETTE_LIGHT;
    const isDark = theme === 'dark';

    const createDrop = (x: number, randomY: boolean): RainDrop => {
      const depthRoll = Math.random();
      const depth: 0 | 1 | 2 = depthRoll < 0.42 ? 0 : depthRoll < 0.78 ? 1 : 2;

      // 3 depth parallax tiers: far (small, slower, subtle) -> near (larger, faster, brighter)
      const fontSize = depth === 0 ? 11 : depth === 1 ? 13 : 15.5;
      const speed =
        depth === 0
          ? 24 + Math.random() * 18
          : depth === 1
            ? 42 + Math.random() * 24
            : 66 + Math.random() * 32;
      const baseOpacity = vivid
        ? depth === 0
          ? 0.34 + Math.random() * 0.1
          : depth === 1
            ? 0.48 + Math.random() * 0.12
            : 0.62 + Math.random() * 0.14
        : depth === 0
          ? 0.24 + Math.random() * 0.08
          : depth === 1
            ? 0.3 + Math.random() * 0.1
            : 0.36 + Math.random() * 0.1;

      return {
        x,
        y: randomY ? Math.random() * (height + 240) - 180 : -Math.random() * 220 - 40,
        speed,
        fontSize,
        depth,
        opacity: isDark ? baseOpacity : baseOpacity * 0.34,
        colorIdx: Math.floor(Math.random() * palette.length),
        tokenIdx: Math.floor(Math.random() * CODE_TOKENS.length),
        trailLen: depth === 0 ? 3 : depth === 1 ? 4 : 5,
        stepInterval: 0.55 + Math.random() * 0.85,
        stepTimer: 0,
      };
    };

    const rebuildLayout = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const spacing = width < 640 ? 48 : 44;
      const count = Math.max(12, Math.min(46, Math.floor(width / spacing)));
      drops = Array.from({length: count}, (_, i) => {
        const colX = (i + 0.5) * (width / count) + (Math.random() * 14 - 7);
        return createDrop(colX, true);
      });
    };

    const renderFrame = (dtSec: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];

        if (animate) {
          d.y += d.speed * dtSec;
          d.stepTimer += dtSec;
          if (d.stepTimer >= d.stepInterval) {
            d.stepTimer = 0;
            d.tokenIdx = (d.tokenIdx + 1) % CODE_TOKENS.length;
          }

          const totalTrailHeight = d.trailLen * (d.fontSize * 1.9);
          if (d.y - totalTrailHeight > height + 40) {
            const reset = createDrop(d.x, false);
            drops[i] = reset;
            continue;
          }
        }

        const color = palette[d.colorIdx];
        ctx.font = `${d.depth === 2 ? 600 : 500} ${d.fontSize}px "JetBrains Mono", ui-monospace, monospace`;

        // Draw subtle trailing tokens above lead token without heavy per-frame canvas shadowBlur
        for (let t = d.trailLen - 1; t >= 0; t--) {
          const ty = d.y - t * (d.fontSize * 2.05);
          if (ty < -30 || ty > height + 30) continue;

          const falloff = t === 0 ? 1 : Math.max(0.18, 1 - t / (d.trailLen + 0.35));
          const token = CODE_TOKENS[(d.tokenIdx + t * 3) % CODE_TOKENS.length];

          ctx.globalAlpha = d.opacity * falloff;
          ctx.fillStyle = color;

          if (t === 0 && isDark && (d.depth === 2 || (vivid && d.depth === 1))) {
            // Soft outer halo layer via low-alpha double pass (much faster on mobile GPUs than shadowBlur)
            ctx.globalAlpha = d.opacity * (vivid ? 0.36 : 0.28);
            ctx.fillText(token, d.x, ty + 1);
            ctx.globalAlpha = d.opacity;
          }

          ctx.fillText(token, d.x, ty);
        }
      }

      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (paused || prefersReduced) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReduced) {
        renderFrame(0, false);
        return;
      }
      if (!paused && rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (paused) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleResize = () => {
      rebuildLayout();
      if (prefersReduced) {
        renderFrame(0, false);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      stopLoop();
      startLoop();
    };

    rebuildLayout();
    startLoop();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('resize', handleResize);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [theme, vivid]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none select-none overflow-hidden ${bgClassName}`}
    >
      {/* Subtle obsidian radial atmosphere behind code rain */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          theme === 'dark' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(62% 48% at 18% 12%, rgba(245, 158, 11, 0.08) 0%, transparent 72%), radial-gradient(54% 46% at 84% 20%, rgba(56, 189, 248, 0.07) 0%, transparent 72%), radial-gradient(60% 50% at 50% 92%, rgba(16, 185, 129, 0.06) 0%, transparent 72%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
    </div>
  );
};
