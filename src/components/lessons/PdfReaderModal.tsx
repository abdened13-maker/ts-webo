import React, {useEffect} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {X} from 'lucide-react';
import type {TranslationDict} from '../../i18n/translations';
import {PdfLessonViewer} from './PdfLessonViewer';

interface PdfReaderModalProps {
  open: boolean;
  pdfUrl: string | null;
  title: string;
  subtitle?: string;
  fileName?: string;
  t: TranslationDict;
  onClose: () => void;
}

export const PdfReaderModal: React.FC<PdfReaderModalProps> = ({
  open,
  pdfUrl,
  title,
  subtitle,
  fileName,
  t,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && pdfUrl && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.16}}
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/78 backdrop-blur-md p-2 sm:p-4 lg:p-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          onClick={onClose}
        >
          <motion.div
            initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.97, y: 10}}
            animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, scale: 1, y: 0}}
            exit={prefersReducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.97, y: 10}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="ios-reader-glass relative w-full max-w-5xl h-[min(90dvh,960px)] sm:h-[min(92dvh,960px)] max-h-[90dvh] sm:max-h-[92dvh] rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col will-change-transform"
          >
            {/* Top specular rim highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent z-10"
            />

            {/* Reader Top Bar: Non-clipping title + always-accessible close button */}
            <div className="ios-reader-bar flex items-center justify-between gap-3 px-3.5 sm:px-5 py-3 border-b border-black/10 dark:border-white/10 shrink-0 min-w-0">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm sm:text-base font-extrabold text-[#171717] dark:text-white truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs font-mono text-[#6B7280] dark:text-[#A3A3A3] truncate mt-0.5 tabular-nums">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                title={t.close}
                className="ds-icon-btn h-10 w-10 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Flexible Full-Height PDF Viewer */}
            <PdfLessonViewer
              pdfUrl={pdfUrl}
              title={title}
              fileName={fileName}
              t={t}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
