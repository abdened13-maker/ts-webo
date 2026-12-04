import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {GraduationCap, ShieldCheck, X} from 'lucide-react';
import type {ChatAuthor} from '../../types';
import type {TranslationDict} from '../../i18n/translations';

interface ChatProfilePopoverProps {
  author: ChatAuthor | null;
  isOnline: boolean;
  onClose: () => void;
  t: TranslationDict;
}

export const ChatProfilePopover: React.FC<ChatProfilePopoverProps> = ({
  author,
  isOnline,
  onClose,
  t,
}) => {
  return (
    <AnimatePresence>
      {author && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.16}}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D16]/70 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{opacity: 0, y: 14, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 10, scale: 0.96}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl overflow-hidden bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/15 shadow-2xl"
          >
            {/* Cover Banner */}
            <div className="relative h-28 bg-gradient-to-br from-[#090D16] via-[#0F172A] to-[#1E293B] overflow-hidden">
              {author.cover_url ? (
                <img
                  src={author.cover_url}
                  alt={author.display_name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <div className="absolute -top-8 start-4 h-28 w-28 rounded-full bg-[#38BDF8]/25 blur-2xl" />
                  <div className="absolute -bottom-8 end-4 h-28 w-28 rounded-full bg-[#818CF8]/25 blur-2xl" />
                </>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#090D16]/75 via-transparent to-transparent" />
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="absolute top-3 end-3 h-8 w-8 rounded-full bg-black/45 text-white hover:bg-black/65 flex items-center justify-center backdrop-blur-md border border-white/15 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Avatar & Info */}
            <div className="px-6 pb-6">
              <div className="relative -mt-11 mb-3 flex items-end justify-between">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full p-[3px] bg-gradient-to-tr from-[#38BDF8] to-[#818CF8] shadow-xl">
                    <div className="h-full w-full rounded-full overflow-hidden bg-slate-100 dark:bg-[#090D16] flex items-center justify-center">
                      {author.avatar_url ? (
                        <img
                          src={author.avatar_url}
                          alt={author.display_name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-extrabold text-sky-600 dark:text-[#38BDF8]">
                          {author.display_name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    title={isOnline ? t.onlineNow : t.offlineStatus}
                    className={`absolute bottom-1 end-1 h-4 w-4 rounded-full ring-2 ring-white dark:ring-[#0F172A] ${
                      isOnline
                        ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                        : 'bg-slate-400 dark:bg-slate-600'
                    }`}
                  />
                </div>

                {/* Role Badge */}
                {author.role === 'teacher' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold bg-gradient-to-r from-[#38BDF8]/18 to-[#818CF8]/22 text-sky-700 dark:text-[#38BDF8] border border-[#38BDF8]/40 shadow-[0_0_18px_-4px_rgba(56,189,248,0.45)]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{t.roleTeacher}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10">
                    <GraduationCap className="h-3.5 w-3.5 text-indigo-500 dark:text-[#818CF8]" />
                    <span>{t.roleStudent}</span>
                  </span>
                )}
              </div>

              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {author.display_name}
              </h3>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                {author.username && (
                  <span dir="ltr" className="font-mono font-semibold text-sky-600 dark:text-[#38BDF8]">
                    @{author.username}
                  </span>
                )}
                {author.section && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{author.section}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={isOnline ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                  {isOnline ? t.onlineNow : t.offlineStatus}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
