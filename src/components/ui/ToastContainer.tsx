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
              ? 'text-emerald-600 dark:text-[#d1fe17] border-emerald-500/30 dark:border-[#d1fe17]/35'
              : toast.type === 'error'
                ? 'text-rose-600 dark:text-rose-400 border-rose-500/30'
                : 'text-lime-700 dark:text-[#d1fe17] border-lime-500/35';

          return (
            <motion.div
              key={toast.id}
              initial={{opacity: 0, y: 16, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 10, scale: 0.96}}
              transition={{duration: 0.18}}
              className={`pointer-events-auto liquid-glass-panel flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${accentClass}`}
              role="status"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <p className="flex-1 text-slate-800 dark:text-slate-100 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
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
