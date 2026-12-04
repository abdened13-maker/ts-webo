import React, {useEffect, useMemo, useState} from 'react';
import {Download, ExternalLink, FileText, Globe, Loader2, RefreshCw} from 'lucide-react';
import type {TranslationDict} from '../../i18n/translations';
import {sanitizeHttpUrl} from '../../lib/sanitize';

interface PdfLessonViewerProps {
  pdfUrl: string;
  title: string;
  fileName?: string;
  t: TranslationDict;
  heightClassName?: string;
  extraHeaderActions?: React.ReactNode;
}

export const PdfLessonViewer: React.FC<PdfLessonViewerProps> = ({
  pdfUrl,
  title,
  fileName,
  t,
  heightClassName = 'min-h-[420px] h-[65vh] sm:h-[74vh]',
  extraHeaderActions,
}) => {
  const safePdfUrl = useMemo(() => sanitizeHttpUrl(pdfUrl), [pdfUrl]);
  const googleViewerUrl = useMemo(() => {
    if (!safePdfUrl) return null;
    return `https://docs.google.com/gview?url=${encodeURIComponent(safePdfUrl)}&embedded=true`;
  }, [safePdfUrl]);

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingBlob, setLoadingBlob] = useState(false);
  const [viewerMode, setViewerMode] = useState<'blob' | 'google'>('blob');
  const [blobFailed, setBlobFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!safePdfUrl) {
      setBlobUrl(null);
      setLoadingBlob(false);
      setBlobFailed(true);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    const controller = new AbortController();

    setLoadingBlob(true);
    setBlobFailed(false);
    setViewerMode('blob');
    setBlobUrl(null);

    (async () => {
      try {
        const res = await fetch(safePdfUrl, {
          mode: 'cors',
          credentials: 'omit',
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const rawBlob = await res.blob();
        const pdfBlob =
          rawBlob.type === 'application/pdf'
            ? rawBlob
            : new Blob([rawBlob], {type: 'application/pdf'});

        if (cancelled) return;
        createdUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(createdUrl);
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setBlobFailed(true);
        setViewerMode('google');
      } finally {
        if (!cancelled) {
          setLoadingBlob(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [safePdfUrl]);

  const handleDownload = async () => {
    if (!safePdfUrl) return;
    setDownloading(true);
    try {
      if (blobUrl) {
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = fileName || `${title}.pdf`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        return;
      }

      const response = await fetch(safePdfUrl, {mode: 'cors', credentials: 'omit'});
      if (!response.ok) throw new Error('Download failed');
      const rawBlob = await response.blob();
      const pdfBlob =
        rawBlob.type === 'application/pdf'
          ? rawBlob
          : new Blob([rawBlob], {type: 'application/pdf'});
      const url = URL.createObjectURL(pdfBlob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName || `${title}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      const anchor = document.createElement('a');
      anchor.href = safePdfUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.download = fileName || `${title}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setDownloading(false);
    }
  };

  if (!safePdfUrl) {
    return null;
  }

  const activeIframeSrc =
    viewerMode === 'google' ? googleViewerUrl : blobUrl || (blobFailed ? googleViewerUrl : null);

  return (
    <div className="flex flex-col">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.02]">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
          <span className="text-xs font-mono text-slate-600 dark:text-zinc-300 truncate max-w-[220px] sm:max-w-xs">
            {fileName || title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!blobFailed && (
            <button
              type="button"
              onClick={() => setViewerMode((m) => (m === 'blob' ? 'google' : 'blob'))}
              className="liquid-btn liquid-btn-glass min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
              title={viewerMode === 'blob' ? t.googleViewerMode : t.directPdfMode}
            >
              {viewerMode === 'blob' ? (
                <>
                  <Globe className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
                  <span>{t.googleViewerMode}</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-lime-700 dark:text-[#d1fe17]" />
                  <span>{t.directPdfMode}</span>
                </>
              )}
            </button>
          )}

          <a
            href={safePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="liquid-btn liquid-btn-glass min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{t.openInNewTab}</span>
          </a>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloading}
            className="liquid-btn liquid-btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold disabled:opacity-60 whitespace-nowrap"
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{t.downloadPdf}</span>
          </button>

          {extraHeaderActions}
        </div>
      </div>

      {/* Sandboxed-free Iframe PDF Viewport (Blob primary, Google Docs Viewer fallback) */}
      <div className={`relative bg-slate-100 dark:bg-[#090a0c] w-full ${heightClassName}`}>
        {loadingBlob && viewerMode === 'blob' ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-lime-700 dark:text-[#d1fe17]" />
            <p className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              {t.loadingPdf}
            </p>
          </div>
        ) : activeIframeSrc ? (
          <iframe
            key={`${viewerMode}-${activeIframeSrc}`}
            title={title}
            src={activeIframeSrc}
            className="w-full h-full border-0 bg-white dark:bg-[#090a0c] block"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
            <FileText className="h-10 w-10 text-lime-700 dark:text-[#d1fe17]" />
            <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
              {fileName || title}
            </p>
          </div>
        )}
      </div>

      {/* Persistent Bottom Quick-Action Bar (Essential for Mobile & Blocked Embeds) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0b0d10]">
        <span className="text-xs text-slate-500 dark:text-zinc-400">
          {viewerMode === 'google' ? t.googleViewerHint : t.pdfFallbackHint}
        </span>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={safePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="liquid-btn liquid-btn-glass min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{t.openInNewTab}</span>
          </a>
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloading}
            className="liquid-btn liquid-btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.downloadPdf}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
