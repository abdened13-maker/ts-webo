import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {GraduationCap, ShieldCheck, X} from 'lucide-react';
import type {ChatAuthor} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {getRoleLabel, isManagerRole} from '../../lib/roles';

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <motion.div
            initial={{opacity: 0, y: 14, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 10, scale: 0.96}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="ds-popover w-full max-w-sm rounded-3xl max-h-[90dvh] overflow-y-auto overscroll-contain"
          >
            {/* Cover Banner */}
            <div className="relative h-28 bg-[#171717] overflow-hidden">
              {author.cover_url ? (
                <img
                  src={author.cover_url}
                  alt={author.display_name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,217,0,0.2),transparent_65%)]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="absolute top-3 end-3 min-h-[40px] min-w-[40px] rounded-full bg-black/55 text-white hover:bg-black/75 flex items-center justify-center backdrop-blur-md border border-white/15 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Avatar & Info */}
            <div className="px-6 pb-6">
              <div className="relative -mt-11 mb-3 flex items-end justify-between">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full p-[3px] bg-[#E6C200] dark:bg-[#F5D900] shadow-xl">
                    <div className="h-full w-full rounded-full overflow-hidden bg-[#F7F7F7] dark:bg-[#090909] flex items-center justify-center">
                      {author.avatar_url ? (
                        <img
                          src={author.avatar_url}
                          alt={author.display_name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-extrabold text-[#B89B00] dark:text-[#F5D900]">
                          {author.display_name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    title={isOnline ? t.onlineNow : t.offlineStatus}
                    className={`absolute bottom-1 end-1 h-4 w-4 rounded-full ring-2 ring-[#FFFFFF] dark:ring-[#171717] ${
                      isOnline
                        ? 'bg-green-500'
                        : 'bg-[#777777] dark:bg-[#A3A3A3]'
                    }`}
                  />
                </div>

                {/* Role Badge */}
                {isManagerRole(author.role) ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{getRoleLabel(author.role, t)}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold bg-[#F7F7F7] dark:bg-[#090909] text-[#171717] dark:text-[#E5E5E5] border border-black/10 dark:border-white/10">
                    <GraduationCap className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                    <span>{t.roleStudent}</span>
                  </span>
                )}
              </div>

              <h3 className="text-lg font-extrabold text-[#171717] dark:text-white truncate">
                {author.display_name}
              </h3>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#777777] dark:text-[#A3A3A3]">
                {author.username && (
                  <span dir="ltr" className="font-mono font-semibold text-[#B89B00] dark:text-[#F5D900]">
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
                <span className={isOnline ? 'text-green-600 dark:text-green-400 font-semibold' : ''}>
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
