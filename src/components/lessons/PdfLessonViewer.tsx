import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FileText,
  Globe,
  LayoutGrid,
  Loader2,
  RefreshCw,
  ScrollText,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {TranslationDict} from '../../i18n/translations';
import {sanitizePdfUrl} from '../../lib/sanitize';
import {downloadPdfFile, loadPdfDocument} from '../../lib/pdfRenderer';

interface PdfLessonViewerProps {
  pdfUrl: string;
  title: string;
  fileName?: string;
  t: TranslationDict;
  heightClassName?: string;
  extraHeaderActions?: React.ReactNode;
}

interface PdfCanvasPageProps {
  doc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
  containerWidth: number;
  lazy?: boolean;
  label?: string;
}

const PdfCanvasPage: React.FC<PdfCanvasPageProps> = ({
  doc,
  pageNumber,
  zoom,
  containerWidth,
  lazy = false,
  label,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(!lazy);
  const [rendering, setRendering] = useState(true);
  const [pageRatio, setPageRatio] = useState(1.414);

  useEffect(() => {
    if (!lazy) {
      setVisible(true);
      return;
    }
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {rootMargin: '320px 0px'},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [lazy]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;
    setRendering(true);

    (async () => {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({scale: 1});
        setPageRatio(baseViewport.height / Math.max(1, baseViewport.width));

        const horizontalGutter = containerWidth < 640 ? 20 : 40;
        const targetMaxWidth = Math.max(180, Math.min(896, containerWidth - horizontalGutter));
        const fitScale = targetMaxWidth / Math.max(1, baseViewport.width);
        const cssScale = Math.max(0.35, fitScale * zoom);
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        const cssViewport = page.getViewport({scale: cssScale});
        const renderViewport = page.getViewport({scale: cssScale * dpr});

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.max(1, Math.round(renderViewport.width));
        canvas.height = Math.max(1, Math.round(renderViewport.height));
        canvas.style.width = `${Math.round(cssViewport.width)}px`;
        canvas.style.height = `${Math.round(cssViewport.height)}px`;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        renderTask = page.render({
          canvasContext: ctx,
          canvas,
          viewport: renderViewport,
          background: '#ffffff',
        });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders on page/zoom change
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [doc, pageNumber, zoom, containerWidth, visible]);

  const horizontalGutter = containerWidth < 640 ? 20 : 40;
  const estimatedWidth = Math.max(
    180,
    Math.min(896, Math.max(180, containerWidth - horizontalGutter)) * zoom,
  );
  const fitsContainer = zoom <= 1.01;

  return (
    <div
      ref={wrapperRef}
      className={`flex flex-col items-center gap-2 ${
        fitsContainer ? 'w-full max-w-4xl mx-auto' : 'w-fit mx-auto'
      }`}
    >
      <div
        className={`relative rounded-xl sm:rounded-2xl overflow-hidden bg-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.62)] ring-1 ring-black/15 dark:ring-white/15 ${
          fitsContainer ? 'max-w-full' : ''
        }`}
        style={{
          minHeight: rendering ? Math.round(estimatedWidth * pageRatio * 0.45) : undefined,
        }}
      >
        <canvas
          ref={canvasRef}
          className={`block h-auto ${fitsContainer ? 'max-w-full' : 'max-w-none'}`}
        />
        {rendering && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-[#121216]/80">
            <Loader2 className="h-6 w-6 animate-spin text-[#E6C200] dark:text-[#F5D900]" />
          </div>
        )}
      </div>
      {label && (
        <span className="text-[11px] font-mono text-[#777777] dark:text-[#A3A3A3] tabular-nums">
          {label}
        </span>
      )}
    </div>
  );
};

interface PdfThumbnailTileProps {
  doc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  active: boolean;
  onSelect: () => void;
}

const PdfThumbnailTile: React.FC<PdfThumbnailTileProps> = ({
  doc,
  pageNumber,
  active,
  onSelect,
}) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = buttonRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {rootMargin: '120px'},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    (async () => {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({scale: 1});
        const scale = Math.min(0.45, 96 / Math.max(1, baseViewport.width));
        const viewport = page.getViewport({scale});
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        renderTask = page.render({
          canvasContext: ctx,
          canvas,
          viewport,
          background: '#ffffff',
        });
        await renderTask.promise;
      } catch {
        // ignore cancel
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) renderTask.cancel();
    };
  }, [doc, pageNumber, visible]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onSelect}
      className={`shrink-0 flex flex-col items-center gap-1 rounded-xl p-1.5 transition-all cursor-pointer ${
        active
          ? 'bg-[#E6C200]/22 dark:bg-[#F5D900]/20 ring-2 ring-[#E6C200] dark:ring-[#F5D900]'
          : 'bg-black/[0.04] dark:bg-white/[0.04] hover:bg-black/[0.08] dark:hover:bg-white/[0.08] border border-transparent'
      }`}
    >
      <div className="w-14 aspect-[3/4] rounded-lg overflow-hidden bg-white shadow-sm flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-full object-cover block" />
      </div>
      <span
        className={`text-[10px] font-mono font-bold tabular-nums ${
          active ? 'text-[#9A7B00] dark:text-[#F5D900]' : 'text-[#777777] dark:text-[#A3A3A3]'
        }`}
      >
        {pageNumber}
      </span>
    </button>
  );
};

export const PdfLessonViewer: React.FC<PdfLessonViewerProps> = ({
  pdfUrl,
  title,
  fileName,
  t,
  heightClassName,
  extraHeaderActions,
}) => {
  const safePdfUrl = useMemo(() => sanitizePdfUrl(pdfUrl), [pdfUrl]);
  const isHttpUrl = Boolean(
    safePdfUrl && (safePdfUrl.startsWith('http://') || safePdfUrl.startsWith('https://')),
  );
  const googleViewerUrl = useMemo(() => {
    if (!safePdfUrl || !isHttpUrl) return null;
    return `https://docs.google.com/gview?url=${encodeURIComponent(safePdfUrl)}&embedded=true`;
  }, [safePdfUrl, isHttpUrl]);
  const resolvedDownloadName = (fileName && fileName.trim()) || `${title || 'document'}.pdf`;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pinchStateRef = useRef<{
    startDist: number;
    startZoom: number;
    pendingScale: number;
  } | null>(null);
  const [pinchScale, setPinchScale] = useState(1);
  const [containerWidth, setContainerWidth] = useState(760);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [readerEngine, setReaderEngine] = useState<'ebook' | 'blob' | 'google'>('ebook');
  const [corsBlocked, setCorsBlocked] = useState(false);

  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [readingMode, setReadingMode] = useState<'page' | 'scroll'>('page');
  const [zoom, setZoom] = useState(1);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Measure viewport width cleanly for responsive crisp canvas scaling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showThumbnails, readerEngine]);

  useEffect(() => {
    if (!safePdfUrl) {
      setPdfDoc(null);
      setPdfBytes(null);
      setBlobUrl(null);
      setLoadingPdf(false);
      setCorsBlocked(true);
      setReaderEngine('google');
      return;
    }

    let cancelled = false;
    let destroyDoc: (() => Promise<void>) | null = null;
    let createdBlobUrl: string | null = null;
    const controller = new AbortController();

    setLoadingPdf(true);
    setCorsBlocked(false);
    setReaderEngine('ebook');
    setPdfDoc(null);
    setPdfBytes(null);
    setBlobUrl(null);
    setNumPages(0);
    setCurrentPage(1);
    setZoom(1);

    (async () => {
      try {
        const {doc, bytes, destroy} = await loadPdfDocument(safePdfUrl, controller.signal);
        if (cancelled) {
          void destroy().catch(() => {});
          return;
        }
        destroyDoc = destroy;
        const pdfBlob = new Blob([bytes], {type: 'application/pdf'});
        createdBlobUrl = URL.createObjectURL(pdfBlob);

        setPdfDoc(doc);
        setPdfBytes(bytes);
        setBlobUrl(createdBlobUrl);
        setNumPages(doc.numPages || 1);
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setCorsBlocked(true);
        setReaderEngine('google');
      } finally {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (destroyDoc) {
        void destroyDoc().catch(() => {});
      }
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [safePdfUrl]);

  // Arrow keys for fast page flipping in Page-by-Page mode
  useEffect(() => {
    if (readerEngine !== 'ebook' || readingMode !== 'page' || numPages <= 1) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const isRtl = document.documentElement.dir === 'rtl';
      if (e.key === 'ArrowRight') {
        setCurrentPage((p) => (isRtl ? Math.max(1, p - 1) : Math.min(numPages, p + 1)));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => (isRtl ? Math.min(numPages, p + 1) : Math.max(1, p - 1)));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [readerEngine, readingMode, numPages]);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          pinchStateRef.current = {startDist: dist, startZoom: zoom, pendingScale: 1};
        }
      }
    },
    [zoom],
  );

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const state = pinchStateRef.current;
    if (!state || e.touches.length !== 2) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (dist <= 10) return;
    const rawRatio = dist / state.startDist;
    const targetZoom = Math.min(2.5, Math.max(0.65, state.startZoom * rawRatio));
    const appliedScale = targetZoom / Math.max(0.1, state.startZoom);
    state.pendingScale = appliedScale;
    setPinchScale(appliedScale);
  }, []);

  const handleTouchEnd = useCallback(() => {
    const state = pinchStateRef.current;
    if (!state) return;
    const nextZoom = Math.min(
      2.5,
      Math.max(0.65, Number((state.startZoom * state.pendingScale).toFixed(2))),
    );
    pinchStateRef.current = null;
    setPinchScale(1);
    if (Math.abs(nextZoom - state.startZoom) > 0.03) {
      setZoom(nextZoom);
    }
  }, []);

  const handleDownload = useCallback(async () => {
    if (!safePdfUrl || downloading) return;
    setDownloading(true);
    try {
      await downloadPdfFile(safePdfUrl, title, fileName, pdfBytes);
    } finally {
      setDownloading(false);
    }
  }, [safePdfUrl, downloading, title, fileName, pdfBytes]);

  if (!safePdfUrl) {
    return null;
  }

  const pageNumbers = useMemo(
    () => Array.from({length: Math.max(0, numPages)}, (_, i) => i + 1),
    [numPages],
  );

  const pageStatusLabel =
    numPages > 0
      ? t.pageOfLabel
          .replace('{current}', String(currentPage))
          .replace('{total}', String(numPages))
      : fileName || title;

  const activeIframeSrc =
    readerEngine === 'google'
      ? googleViewerUrl
      : blobUrl || (corsBlocked ? googleViewerUrl : null);

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full overflow-hidden">
      {/* Unified Glow iOS Liquid Glass E-Book Reader Toolbar */}
      <div className="ios-reader-bar flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-black/10 dark:border-white/10 shrink-0 min-w-0">
        {/* Book indicator + Page counter */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-8 w-8 rounded-xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/35 dark:border-[#F5D900]/30 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] shrink-0">
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#171717] dark:text-white truncate max-w-[160px] sm:max-w-[220px] tabular-nums">
              {pageStatusLabel}
            </p>
            {fileName && (
              <p className="hidden sm:block text-[11px] font-mono text-[#777777] dark:text-[#A3A3A3] truncate max-w-[220px]">
                {fileName}
              </p>
            )}
          </div>
        </div>

        {/* Wrapped Responsive Reading Controls */}
        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          {readerEngine === 'ebook' && pdfDoc && (
            <>
              {/* Reading Mode Toggle: Page-by-Page vs Vertical Scroll */}
              <div className="inline-flex items-center rounded-xl bg-black/[0.06] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.12] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setReadingMode('page')}
                  title={t.pageReadingMode}
                  aria-label={t.pageReadingMode}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-transform duration-150 active:scale-95 cursor-pointer whitespace-nowrap ${
                    readingMode === 'page'
                      ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909]'
                      : 'text-[#6B7280] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.pageReadingMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingMode('scroll')}
                  title={t.scrollReadingMode}
                  aria-label={t.scrollReadingMode}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-transform duration-150 active:scale-95 cursor-pointer whitespace-nowrap ${
                    readingMode === 'scroll'
                      ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909]'
                      : 'text-[#6B7280] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  <ScrollText className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.scrollReadingMode}</span>
                </button>
              </div>

              {/* Zoom Controls (tap percentage to reset to 100%) */}
              <div className="inline-flex items-center rounded-xl bg-black/[0.06] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.12] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                  disabled={zoom <= 0.65}
                  title={t.zoomOutLabel}
                  aria-label={t.zoomOutLabel}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#171717] dark:text-[#E5E5E5] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer active:scale-95 transition-transform"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  title="100%"
                  className="min-h-[34px] px-1.5 text-[11px] font-mono font-bold text-[#171717] dark:text-white tabular-nums hover:text-[#B89B00] dark:hover:text-[#F5D900] cursor-pointer"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                  disabled={zoom >= 2.5}
                  title={t.zoomInLabel}
                  aria-label={t.zoomInLabel}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#171717] dark:text-[#E5E5E5] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer active:scale-95 transition-transform"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Page Thumbnails Toggle */}
              {numPages > 1 && (
                <button
                  type="button"
                  onClick={() => setShowThumbnails((v) => !v)}
                  title={t.thumbnailsToggle}
                  aria-label={t.thumbnailsToggle}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-xs font-bold transition-transform duration-150 active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                    showThumbnails
                      ? 'border-[#E6C200] dark:border-[#F5D900]/65 bg-[#E6C200]/18 dark:bg-[#F5D900]/16 text-[#9A7B00] dark:text-[#F5D900]'
                      : 'border-black/10 dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] text-[#171717] dark:text-[#E5E5E5] hover:border-[#E6C200]/45'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.thumbnailsToggle}</span>
                </button>
              )}
            </>
          )}

          {/* Switch to Google Viewer only for remote http(s) URLs */}
          {!corsBlocked && isHttpUrl && (
            <button
              type="button"
              onClick={() =>
                setReaderEngine((prev) => (prev === 'ebook' ? 'google' : 'ebook'))
              }
              className="liquid-btn liquid-btn-glass min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
              title={readerEngine === 'ebook' ? t.googleViewerMode : t.ebookModeLabel}
              aria-label={readerEngine === 'ebook' ? t.googleViewerMode : t.ebookModeLabel}
            >
              {readerEngine === 'ebook' ? (
                <>
                  <Globe className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
                  <span className="hidden md:inline">{t.googleViewerMode}</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
                  <span>{t.ebookModeLabel}</span>
                </>
              )}
            </button>
          )}

          {blobUrl ? (
            <a
              href={blobUrl}
              download={resolvedDownloadName}
              className="liquid-btn liquid-btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.downloadPdf}</span>
              <span className="sm:hidden">{t.downloadShortLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={downloading}
              className="liquid-btn liquid-btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold disabled:opacity-60 whitespace-nowrap cursor-pointer shrink-0"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              ) : (
                <Download className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">{t.downloadPdf}</span>
              <span className="sm:hidden">{t.downloadShortLabel}</span>
            </button>
          )}

          {extraHeaderActions}
        </div>
      </div>

      {/* Main Reader Stage + Optional Thumbnail Strip */}
      <div
        className={`relative flex flex-col bg-[#ECECEF]/90 dark:bg-[#090B10]/90 w-full min-w-0 overflow-hidden ${
          heightClassName || 'flex-1 min-h-0'
        }`}
      >
        {loadingPdf ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#E6C200] dark:text-[#F5D900]" />
            <p className="text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
              {t.loadingPdf}
            </p>
          </div>
        ) : readerEngine === 'ebook' && pdfDoc ? (
          <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
            {/* Scrollable / Paged Canvas Area with Smooth Touch Pinch-to-Zoom */}
            <div
              ref={viewportRef}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              className={`ios-scroll-area flex-1 min-h-0 min-w-0 overflow-y-auto px-2.5 sm:px-5 py-4 sm:py-5 ${
                zoom > 1.01 ? 'overflow-x-auto' : 'overflow-x-hidden'
              }`}
              style={{touchAction: 'pan-x pan-y'}}
            >
              <div
                style={
                  pinchScale !== 1
                    ? {
                        transform: `scale(${pinchScale})`,
                        transformOrigin: 'top center',
                      }
                    : undefined
                }
                className="transition-transform duration-75 ease-out will-change-transform min-w-0 w-full"
              >
                {readingMode === 'page' ? (
                  <div className="min-h-full w-full flex flex-col justify-center">
                    <PdfCanvasPage
                      key={`page-${currentPage}-${zoom}`}
                      doc={pdfDoc}
                      pageNumber={currentPage}
                      zoom={zoom}
                      containerWidth={containerWidth}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-5 sm:gap-6 pb-4">
                    {pageNumbers.map((pg) => (
                      <PdfCanvasPage
                        key={`scroll-${pg}`}
                        doc={pdfDoc}
                        pageNumber={pg}
                        zoom={zoom}
                        containerWidth={containerWidth}
                        lazy={pg > 2}
                        label={t.pageOfLabel
                          .replace('{current}', String(pg))
                          .replace('{total}', String(numPages))}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Collapsible Thumbnail Rail */}
            {showThumbnails && numPages > 1 && (
              <div className="ios-reader-bar border-t border-black/10 dark:border-white/10 px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0 no-scrollbar">
                {pageNumbers.map((pg) => (
                  <PdfThumbnailTile
                    key={`thumb-${pg}`}
                    doc={pdfDoc}
                    pageNumber={pg}
                    active={currentPage === pg}
                    onSelect={() => {
                      setCurrentPage(pg);
                      setReadingMode('page');
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        ) : activeIframeSrc ? (
          <iframe
            key={`${readerEngine}-${activeIframeSrc}`}
            title={title}
            src={activeIframeSrc}
            className="w-full h-full border-0 bg-[#FFFFFF] dark:bg-[#090909] block"
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <FileText className="h-10 w-10 text-[#E6C200] dark:text-[#F5D900]" />
            <p className="text-sm font-semibold text-[#171717] dark:text-white">
              {resolvedDownloadName}
            </p>
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={downloading}
              className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>{t.downloadPdf}</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Reader Footer: Focused Page Flip Controls */}
      <div className="ios-reader-bar flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-t border-black/10 dark:border-white/10 shrink-0 min-w-0">
        {readerEngine === 'ebook' && pdfDoc && readingMode === 'page' && numPages > 1 ? (
          <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="liquid-btn liquid-btn-glass min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180 shrink-0" />
              <span>{t.prevPageLabel}</span>
            </button>

            <span className="px-2 text-xs font-mono font-bold text-[#171717] dark:text-white tabular-nums whitespace-nowrap">
              {currentPage} / {numPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= numPages}
              onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
              className="liquid-btn liquid-btn-glass min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              <span>{t.nextPageLabel}</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180 shrink-0" />
            </button>
          </div>
        ) : (
          <span className="text-[11px] sm:text-xs text-[#6B7280] dark:text-[#A3A3A3] truncate">
            {readerEngine === 'google' ? t.googleViewerHint : t.pdfFallbackHint}
          </span>
        )}

        <span className="hidden sm:inline text-[11px] font-mono text-[#6B7280] dark:text-[#A3A3A3] tabular-nums whitespace-nowrap">
          {Math.round(zoom * 100)}%
        </span>
      </div>
    </div>
  );
};
