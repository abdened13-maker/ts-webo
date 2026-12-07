import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {sanitizePdfUrl} from './sanitize';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface PdfThumbnailMeta {
  pageCount: number | null;
  thumbnailUrl: string | null;
}

const thumbnailCache = new Map<string, Promise<PdfThumbnailMeta>>();

export function dataUrlToPdfBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = (commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl).replace(/\s+/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], {type: 'application/pdf'});
}

export async function fetchPdfBytes(pdfUrl: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  const safeUrl = sanitizePdfUrl(pdfUrl);
  if (!safeUrl) {
    throw new Error('Invalid PDF URL');
  }

  if (safeUrl.startsWith('data:')) {
    return dataUrlToPdfBlob(safeUrl).arrayBuffer();
  }

  try {
    const response = await fetch(safeUrl, {
      mode: 'cors',
      credentials: 'omit',
      signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.arrayBuffer();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    const fallbackResp = await fetch(safeUrl, {signal});
    if (!fallbackResp.ok) {
      throw new Error(`HTTP ${fallbackResp.status}`);
    }
    return fallbackResp.arrayBuffer();
  }
}

export async function loadPdfDocument(
  pdfUrl: string,
  signal?: AbortSignal,
): Promise<{doc: pdfjsLib.PDFDocumentProxy; bytes: ArrayBuffer; destroy: () => Promise<void>}> {
  const bytes = await fetchPdfBytes(pdfUrl, signal);
  const loadingTask = pdfjsLib.getDocument({data: bytes.slice(0)});
  if (signal) {
    const onAbort = () => {
      void loadingTask.destroy();
    };
    if (signal.aborted) {
      void loadingTask.destroy();
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onAbort, {once: true});
  }
  const doc = await loadingTask.promise;
  return {doc, bytes, destroy: () => loadingTask.destroy()};
}

export function loadPdfThumbnailMeta(pdfUrl: string): Promise<PdfThumbnailMeta> {
  const safeUrl = sanitizePdfUrl(pdfUrl);
  if (!safeUrl) {
    return Promise.resolve({pageCount: null, thumbnailUrl: null});
  }

  const cached = thumbnailCache.get(safeUrl);
  if (cached) return cached;

  const promise = (async (): Promise<PdfThumbnailMeta> => {
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    try {
      const bytes = await fetchPdfBytes(safeUrl);
      loadingTask = pdfjsLib.getDocument({data: bytes.slice(0)});
      const doc = await loadingTask.promise;
      const pageCount = doc.numPages || null;
      const page = await doc.getPage(1);
      const baseViewport = page.getViewport({scale: 1});
      const targetWidth = 420;
      const scale = Math.min(2, Math.max(0.5, targetWidth / Math.max(1, baseViewport.width)));
      const viewport = page.getViewport({scale});

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        thumbnailCache.delete(safeUrl);
        return {pageCount, thumbnailUrl: null};
      }

      // Fill solid white prior to PDF.js render so transparent layers never turn black
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        canvas,
        viewport,
        background: '#ffffff',
      }).promise;

      // Composite onto an opaque white canvas after render in case PDF.js cleared alpha pixels
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const exportCtx = exportCanvas.getContext('2d');
      if (exportCtx) {
        exportCtx.fillStyle = '#ffffff';
        exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        exportCtx.drawImage(canvas, 0, 0);
      }

      const thumbnailUrl = (exportCtx ? exportCanvas : canvas).toDataURL('image/jpeg', 0.88);
      page.cleanup();
      return {pageCount, thumbnailUrl};
    } catch {
      thumbnailCache.delete(safeUrl);
      return {pageCount: null, thumbnailUrl: null};
    } finally {
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
    }
  })();

  thumbnailCache.set(safeUrl, promise);
  return promise;
}

export async function downloadPdfFile(
  pdfUrl: string,
  title: string,
  fileName?: string,
  existingBytes?: ArrayBuffer | null,
): Promise<void> {
  const safeUrl = sanitizePdfUrl(pdfUrl);
  if (!safeUrl) return;
  const resolvedName = (fileName && fileName.trim()) || `${title || 'document'}.pdf`;

  let objectUrl: string | null = null;
  try {
    let blob: Blob;
    if (existingBytes && existingBytes.byteLength > 0) {
      blob = new Blob([existingBytes], {type: 'application/pdf'});
    } else if (safeUrl.startsWith('data:')) {
      blob = dataUrlToPdfBlob(safeUrl);
    } else {
      const response = await fetch(safeUrl, {mode: 'cors', credentials: 'omit'});
      if (!response.ok) throw new Error('Download failed');
      const rawBlob = await response.blob();
      blob =
        rawBlob.type === 'application/pdf'
          ? rawBlob
          : new Blob([rawBlob], {type: 'application/pdf'});
    }

    objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = resolvedName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } catch {
    if (!safeUrl.startsWith('data:') && !safeUrl.startsWith('blob:')) {
      const anchor = document.createElement('a');
      anchor.href = safeUrl;
      anchor.download = resolvedName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }
  } finally {
    if (objectUrl) {
      const toRevoke = objectUrl;
      setTimeout(() => URL.revokeObjectURL(toRevoke), 1500);
    }
  }
}
