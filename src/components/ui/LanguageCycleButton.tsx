import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import type {Language} from '../../types';
import {LanguageOrbitStudioIcon} from './SettingsIcons';

const LANG_ORDER: Language[] = ['ar', 'en', 'fr'];

const LANG_META: Record<Language, {code: string; native: string}> = {
  ar: {code: 'AR', native: 'العربية'},
  en: {code: 'EN', native: 'English'},
  fr: {code: 'FR', native: 'Français'},
};

interface LanguageCycleButtonProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  variant?: 'tactile' | 'compact';
  className?: string;
}

export const LanguageCycleButton: React.FC<LanguageCycleButtonProps> = ({
  language,
  onChangeLanguage,
  variant = 'tactile',
  className = '',
}) => {
  const activeIdx = Math.max(0, LANG_ORDER.indexOf(language));
  const nextLanguage = LANG_ORDER[(activeIdx + 1) % LANG_ORDER.length];
  const current = LANG_META[language];
  const next = LANG_META[nextLanguage];

  const handleCycle = () => {
    onChangeLanguage(nextLanguage);
  };

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleCycle}
        aria-label={`${current.native} — ${next.code}`}
        title={`${current.native} → ${next.native}`}
        className={`group relative inline-flex items-center gap-2.5 min-h-[42px] rounded-full px-4 py-1.5 bg-[#121622]/55 backdrop-blur-[28px] backdrop-saturate-[180%] border border-white/[0.16] shadow-[0_14px_32px_-10px_rgba(0,0,0,0.78),0_0_20px_-8px_rgba(245,217,0,0.22),inset_0_1px_0_rgba(255,255,255,0.2)] hover:border-white/30 hover:bg-[#161B2A]/68 active:scale-95 transition-[transform,opacity,background-color,border-color] duration-200 cursor-pointer will-change-transform ${className}`}
      >
        <span className="relative flex h-6 w-6 items-center justify-center text-white/85 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-45">
          <LanguageOrbitStudioIcon className="h-5 w-5" />
        </span>

        <div className="relative flex items-center justify-center w-7 h-5 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={language}
              initial={{y: 12, opacity: 0, filter: 'blur(3px)'}}
              animate={{y: 0, opacity: 1, filter: 'blur(0px)'}}
              exit={{y: -12, opacity: 0, filter: 'blur(3px)'}}
              transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
              className="font-mono text-xs font-extrabold tracking-wider text-[#F5D900] select-none"
            >
              {current.code}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* 3-step micro progression bar */}
        <span aria-hidden="true" className="flex items-center gap-1 ps-0.5">
          {LANG_ORDER.map((langCode) => {
            const isActive = langCode === language;
            return (
              <span
                key={langCode}
                className={`h-1 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-3.5 bg-[#F5D900]'
                    : 'w-1.5 bg-white/20'
                }`}
              />
            );
          })}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCycle}
      aria-label={`${current.native} — ${next.code}`}
      title={`${current.native} → ${next.native}`}
      className={`highfield-tactile-btn group ${className}`}
    >
      {/* Subtle brand aura */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full bg-[#E6C200]/18 dark:bg-[#F5D900]/18 blur-md opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
      />

      <span className="relative z-10 flex flex-col items-center justify-center gap-1">
        <span className="flex items-center gap-1.5">
          <span className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-[36deg] text-[#171717] dark:text-white">
            <LanguageOrbitStudioIcon className="h-4 w-4" />
          </span>
          <span className="relative inline-flex items-center justify-center w-6 h-5 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={language}
                initial={{y: 12, opacity: 0, scale: 0.85}}
                animate={{y: 0, opacity: 1, scale: 1}}
                exit={{y: -12, opacity: 0, scale: 0.85}}
                transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                className="font-mono text-[13px] font-extrabold tracking-tight text-[#B89B00] dark:text-[#F5D900] select-none"
              >
                {current.code}
              </motion.span>
            </AnimatePresence>
          </span>
        </span>

        {/* Architectural 3-segment indicator for AR · EN · FR */}
        <span aria-hidden="true" className="flex items-center gap-1">
          {LANG_ORDER.map((langCode) => {
            const isActive = langCode === language;
            return (
              <span
                key={langCode}
                className={`h-[3px] rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-3.5 bg-[#E6C200] dark:bg-[#F5D900]'
                    : 'w-1.5 bg-black/15 dark:bg-white/20'
                }`}
              />
            );
          })}
        </span>
      </span>
    </button>
  );
};
