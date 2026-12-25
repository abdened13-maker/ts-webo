import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  GripVertical,
  Loader2,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import type {Lesson} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {formatBytes, sanitizePdfUrl} from '../../lib/sanitize';
import {downloadPdfFile, loadPdfThumbnailMeta} from '../../lib/pdfRenderer';

export interface TeacherCardActions {
  canMoveUp: boolean;
  canMoveDown: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  lockedTooltip?: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

interface PdfLessonBookCardProps {
  lesson: Lesson;
  index: number;
  t: TranslationDict;
  isSelected?: boolean;
  onReadBook: () => void;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop?: () => void;
  showDragGrip?: boolean;
  teacherActions?: TeacherCardActions;
}

export const PdfLessonBookCard: React.FC<PdfLessonBookCardProps> = ({
  lesson,
  index,
  t,
  isSelected = false,
  onReadBook,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  showDragGrip = false,
  teacherActions,
}) => {
  const safePdfUrl = sanitizePdfUrl(lesson.pdf_url);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [thumbImgError, setThumbImgError] = useState(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [thumbLoading, setThumbLoading] = useState<boolean>(Boolean(safePdfUrl));
  const [downloading, setDownloading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setThumbImgError(false);
    if (!safePdfUrl) {
      setThumbLoading(false);
      setThumbUrl(null);
      setPageCount(null);
      return;
    }

    let cancelled = false;
    setThumbLoading(true);
    loadPdfThumbnailMeta(safePdfUrl).then((meta) => {
      if (cancelled) return;
      setThumbUrl(meta.thumbnailUrl);
      setPageCount(meta.pageCount);
      setThumbLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [safePdfUrl]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (menuRef.current && target && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!safePdfUrl || downloading) return;
    setDownloading(true);
    try {
      await downloadPdfFile(safePdfUrl, lesson.title, lesson.file_name);
    } finally {
      setDownloading(false);
    }
  };

  const orderLabel = String(index + 1).padStart(2, '0');
  const pageUnit = pageCount === 1 ? t.pageSingularLabel : t.pagesCountLabel;

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`relative h-full min-w-0 glass-card rounded-2xl flex flex-col justify-between group ${
        menuOpen ? 'z-20' : 'z-0'
      } ${
        isSelected
          ? 'border-[#E6C200] dark:border-[#F5D900]/75 shadow-[0_0_24px_-6px_rgba(245,217,0,0.3)]'
          : 'hover:-translate-y-0.5'
      }`}
    >
      {/* Top Framed Document Cover Stage */}
      <div>
        <div className="relative p-2.5 pb-0">
          {/* Top-Start Index Number & Optional Drag Grip */}
          <div className="absolute top-4 start-4 z-10 inline-flex items-center gap-1 rounded-lg bg-[#0B0B0E]/82 border border-white/15 px-2 py-0.5 text-[11px] font-mono font-extrabold text-[#F5D900] tabular-nums shadow-sm pointer-events-none">
            {showDragGrip && <GripVertical className="h-3 w-3 text-white/75" />}
            <span>{orderLabel}</span>
          </div>

          {/* Top-End Consolidated Teacher More Actions (•••) Glass Popover */}
          {teacherActions && (
            <div ref={menuRef} className="absolute top-4 end-4 z-20">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
                aria-label={t.moreActions}
                aria-expanded={menuOpen}
                title={t.moreActions}
                className="h-8 w-8 rounded-lg bg-[#0B0B0E]/82 hover:bg-[#0B0B0E]/95 border border-white/15 text-white hover:text-[#F5D900] flex items-center justify-center shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="ios-glass-menu absolute end-0 top-9 w-48 p-1.5 rounded-2xl z-30 space-y-0.5 shadow-xl"
                >
                  <button
                    type="button"
                    disabled={!teacherActions.canMoveUp}
                    onClick={() => {
                      setMenuOpen(false);
                      teacherActions.onMoveUp();
                    }}
                    className="w-full min-h-[36px] flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.08] hover:text-[#F5D900] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.moveUpLabel}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!teacherActions.canMoveDown}
                    onClick={() => {
                      setMenuOpen(false);
                      teacherActions.onMoveDown();
                    }}
                    className="w-full min-h-[36px] flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.08] hover:text-[#F5D900] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.moveDownLabel}</span>
                  </button>

                  {safePdfUrl && (
                    <a
                      href={safePdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="w-full min-h-[36px] flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.08] hover:text-[#F5D900] transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t.openInNewTab}</span>
                    </a>
                  )}

                  {teacherActions.canEdit !== false && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        teacherActions.onEdit();
                      }}
                      className="w-full min-h-[36px] flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.08] hover:text-[#F5D900] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t.rename}</span>
                    </button>
                  )}

                  {teacherActions.canDelete !== false ? (
                    <>
                      <div className="my-1 border-t border-white/[0.08]" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          teacherActions.onDelete();
                        }}
                        className="w-full min-h-[36px] flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{t.delete}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="my-1 border-t border-white/[0.08]" />
                      <div
                        title={teacherActions.lockedTooltip || t.onlyCreatorCanDelete}
                        aria-disabled="true"
                        className="w-full min-h-[36px] flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-white/45 cursor-not-allowed select-none"
                      >
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{teacherActions.lockedTooltip || t.onlyCreatorCanDelete}</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Realistic Book/Document Cover Frame */}
          <div
            role="button"
            tabIndex={0}
            onClick={onReadBook}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onReadBook();
              }
            }}
            className="relative aspect-[5/4] sm:aspect-[4/4.3] w-full rounded-xl overflow-hidden bg-[#F5F2E6] dark:bg-[#1E1C15] ring-1 ring-black/10 dark:ring-white/15 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)] cursor-pointer select-none"
          >
            {thumbUrl && !thumbImgError && !thumbLoading ? (
              <div className="relative w-full h-full bg-white">
                <img
                  src={thumbUrl}
                  alt={lesson.title}
                  loading="lazy"
                  onError={() => setThumbImgError(true)}
                  className="w-full h-full object-cover object-top block group-hover:scale-[1.02] transition-transform duration-300"
                />
                {/* Subtle book spine & page edge highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 start-0 w-2 bg-gradient-to-r from-black/15 to-transparent"
                />
              </div>
            ) : (
              <div className="relative w-full h-full bg-gradient-to-br from-[#FBF8EC] via-[#F2ECD2] to-[#E6DEC0] dark:from-[#27241A] dark:via-[#1E1C14] dark:to-[#161510] p-4 flex flex-col justify-between overflow-hidden">
                {/* Book Spine & Soft Gold Top Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 start-0 w-3 bg-gradient-to-r from-[#E6C200]/35 via-[#E6C200]/10 to-transparent dark:from-[#F5D900]/30 dark:via-[#F5D900]/10 border-e border-black/10 dark:border-white/10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 -end-10 h-28 w-28 rounded-full bg-[#E6C200]/20 dark:bg-[#F5D900]/15 blur-2xl"
                />

                {/* Top Spacer (below order/more buttons) + Page/Book Badge */}
                <div className="ps-2.5 pt-8 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A900]/40 dark:border-[#F5D900]/35 bg-[#E6C200]/18 dark:bg-[#F5D900]/14 px-2 py-1 text-[10px] font-extrabold text-[#7D6600] dark:text-[#F5D900] tracking-wide">
                    {thumbLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                    ) : (
                      <FileText className="h-3 w-3 shrink-0" />
                    )}
                    <span>
                      {pageCount !== null ? `PDF · ${pageCount} ${pageUnit}` : `PDF · ${t.ebookModeLabel}`}
                    </span>
                  </span>
                </div>

                {/* Styled Title Block on Fallback Book Cover */}
                <div className="ps-2.5 space-y-2">
                  <div className="space-y-1 opacity-45" aria-hidden="true">
                    <div className="h-1 w-14 rounded-full bg-[#B89B00]/50 dark:bg-[#F5D900]/45" />
                    <div className="h-1 w-9 rounded-full bg-black/20 dark:bg-white/25" />
                  </div>
                  <p className="text-xs sm:text-[13px] font-extrabold text-[#171717] dark:text-white line-clamp-3 leading-snug">
                    {lesson.title}
                  </p>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#7D6600] dark:text-[#F5D900]/90">
                    <BookOpen className="h-3 w-3 shrink-0" />
                    <span className="truncate">{t.readBookLabel}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Title, Description & Single Unboxed Metadata Line */}
        <div className="px-3.5 pt-3 pb-2.5 space-y-1">
          <button
            type="button"
            onClick={onReadBook}
            className="w-full text-start cursor-pointer group/title"
          >
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#171717] dark:text-white group-hover/title:text-[#B89B00] dark:group-hover/title:text-[#F5D900] transition-colors line-clamp-2 leading-snug">
              {lesson.title}
            </h3>
          </button>

          {lesson.description && (
            <p className="text-xs text-[#777777] dark:text-[#A3A3A3] line-clamp-1 leading-relaxed">
              {lesson.description}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 min-w-0">
            <p className="text-[11px] font-mono text-[#777777] dark:text-[#A3A3A3] tabular-nums truncate">
              {pageCount !== null ? `${pageCount} ${pageUnit} · ` : ''}
              {formatBytes(lesson.file_size)}
            </p>
            {teacherActions && teacherActions.canDelete === false && (
              <span
                title={teacherActions.lockedTooltip || t.onlyCreatorCanDelete}
                aria-label={teacherActions.lockedTooltip || t.onlyCreatorCanDelete}
                className="inline-flex items-center justify-center text-[#777777]/70 dark:text-white/35 shrink-0 cursor-not-allowed"
              >
                <Lock className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Primary Action Row (Read Book + Instant Download Side-by-Side) */}
      <div className="px-3.5 pb-3.5 pt-1 flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onReadBook}
          disabled={!safePdfUrl}
          className="liquid-btn liquid-btn-primary flex-1 min-w-0 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap disabled:opacity-45 cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t.readBookLabel}</span>
        </button>

        {safePdfUrl && (
          <button
            type="button"
            onClick={(e) => void handleDownloadClick(e)}
            disabled={downloading}
            title={t.downloadPdf}
            aria-label={t.downloadPdf}
            className="liquid-btn liquid-btn-glass min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap disabled:opacity-60 cursor-pointer shrink-0"
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            ) : (
              <Download className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            )}
            <span>{t.downloadShortLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};
