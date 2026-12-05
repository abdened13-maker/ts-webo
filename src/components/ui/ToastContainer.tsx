import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {CheckCircle2, AlertCircle, Info, X} from 'lucide-react';
import type {ToastItem} from '../../types';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({toasts, onDismiss}) => {
  return (
    <div className="pointer-events-none fixed bottom-20 md:bottom-6 start-4 end-4 md:start-auto md:end-6 z-50 flex flex-col gap-2 md:w-96">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
                ? AlertCircle
                : Info;
          const accentClass =
            toast.type === 'success'
              ? 'text-green-700 dark:text-green-400 border-green-500/35'
              : toast.type === 'error'
                ? 'text-red-600 dark:text-red-400 border-red-500/35'
                : 'text-[#171717] dark:text-[#F5D900] border-[#E6C200]/45 dark:border-[#F5D900]/40';

          return (
            <motion.div
              key={toast.id}
              initial={{opacity: 0, y: 16, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 10, scale: 0.96}}
              transition={{duration: 0.18}}
              className={`pointer-events-auto ds-popover flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${accentClass}`}
              role="status"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <p className="flex-1 text-[#171717] dark:text-[#FFFFFF] leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#777777] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:text-[#FFFFFF] transition-colors cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
