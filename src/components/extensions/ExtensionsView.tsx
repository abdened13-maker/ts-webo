import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Camera,
  Upload,
  ScanLine,
  Copy,
  Check,
  Download,
  BookmarkPlus,
  BookmarkCheck,
  Trash2,
  X,
  ArrowRight,
  ArrowLeft,
  BookMarked,
  FileCode2,
  Lightbulb,
  Puzzle,
  Loader2,
  RotateCcw,
  AlertCircle,
  Sparkles,
  ListChecks,
} from 'lucide-react';
import type {Language, Lesson, StudyNoteSection, VisualStudyNote} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {supabase} from '../../lib/supabase';
import {ChatCodeBlock} from '../chat/ChatCodeBlock';
import {LessonQuizGenerator} from './LessonQuizGenerator';

interface ExtensionsViewProps {
  userId: string;
  uiLanguage: Language;
  lessons?: Lesson[];
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

interface SparkParticle {
  id: number;
  dx: number;
  dy: number;
  size: number;
}

const IOS_SPRING = {type: 'spring' as const, stiffness: 440, damping: 30, mass: 0.85};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isLatinCodeToken(value: string): boolean {
  return /[a-zA-Z0-9_<>{}()[\];:=/.#-]/.test(value) && !/[\u0600-\u06FF]/.test(value);
}

const NOTE_LANGUAGE_OPTIONS: Array<{code: Language; label: string}> = [
  {code: 'ar', label: 'العربية'},
  {code: 'fr', label: 'Français'},
  {code: 'en', label: 'English'},
];

function buildMarkdownFromNote(note: VisualStudyNote, takeawaysLabel: string): string {
  const lines: string[] = [
    `# ${note.title}`,
    `${note.subjectTag} · ${note.dateLabel}`,
    '',
    note.overview,
    '',
  ];

  for (const sec of note.sections) {
    lines.push(`## ${sec.number}. ${sec.heading}`);
    if (sec.summary) lines.push(sec.summary);
    for (const pt of sec.points) {
      lines.push(`- ${pt.highlight ? `**${pt.highlight}** — ` : ''}${pt.text}`);
    }
    if (sec.diagramFlow && sec.diagramFlow.steps.length > 0) {
      lines.push(`Flow (${sec.diagramFlow.title}): ${sec.diagramFlow.steps.join(' -> ')}`);
    }
    if (sec.codeBlock) {
      lines.push('');
      lines.push(`\`\`\`${sec.codeBlock.language}`);
      lines.push(sec.codeBlock.code);
      lines.push('```');
    }
    if (sec.callout) {
      lines.push(`> ${sec.callout.label}: ${sec.callout.text}`);
    }
    lines.push('');
  }

  if (note.keyTakeaways.length > 0) {
    lines.push(`## ${takeawaysLabel}`);
    for (const item of note.keyTakeaways) {
      lines.push(`- ${item}`);
    }
  }

  return lines.join('\n').trim();
}

function buildStandaloneHtmlSheet(note: VisualStudyNote, takeawaysLabel: string): string {
  const dir = note.language === 'ar' ? 'rtl' : 'ltr';
  const sectionsHtml = note.sections
    .map((sec) => {
      const pointsHtml = sec.points
        .map(
          (pt) => `
          <li>
            ${
              pt.highlight
                ? `<mark${isLatinCodeToken(pt.highlight) ? ' dir="ltr"' : ''}>${escapeHtml(pt.highlight)}</mark> `
                : ''
            }
            <span>${escapeHtml(pt.text)}</span>
          </li>`,
        )
        .join('');

      const flowHtml =
        sec.diagramFlow && sec.diagramFlow.steps.length > 0
          ? `<div class="flow-box">
              <div class="flow-title">${escapeHtml(sec.diagramFlow.title)}</div>
              <div class="flow-steps">
                ${sec.diagramFlow.steps
                  .map(
                    (step, i) =>
                      `<span class="flow-step">${escapeHtml(step)}</span>${
                        i < sec.diagramFlow!.steps.length - 1
                          ? `<span class="flow-arrow">${dir === 'rtl' ? '←' : '→'}</span>`
                          : ''
                      }`,
                  )
                  .join('')}
              </div>
            </div>`
          : '';

      const codeHtml = sec.codeBlock
        ? `<div class="code-card" dir="ltr">
            <div class="code-head">${escapeHtml(sec.codeBlock.language.toUpperCase())}${
              sec.codeBlock.caption ? ` · ${escapeHtml(sec.codeBlock.caption)}` : ''
            }</div>
            <pre><code>${escapeHtml(sec.codeBlock.code)}</code></pre>
          </div>`
        : '';

      const calloutHtml = sec.callout
        ? `<div class="callout">
            <strong>${escapeHtml(sec.callout.label)}:</strong>
            <span>${escapeHtml(sec.callout.text)}</span>
          </div>`
        : '';

      return `
        <section class="note-section">
          <div class="sec-head">
            <span class="sec-num">${escapeHtml(sec.number)}</span>
            <h2>${escapeHtml(sec.heading)}</h2>
          </div>
          ${sec.summary ? `<p class="sec-summary">${escapeHtml(sec.summary)}</p>` : ''}
          ${pointsHtml ? `<ul class="points">${pointsHtml}</ul>` : ''}
          ${flowHtml}
          ${codeHtml}
          ${calloutHtml}
        </section>`;
    })
    .join('\n');

  const takeawaysHtml =
    note.keyTakeaways.length > 0
      ? `<footer class="takeaways">
          <h3>${escapeHtml(takeawaysLabel)}</h3>
          <ul>${note.keyTakeaways.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>
        </footer>`
      : '';

  return `<!doctype html>
<html lang="${escapeHtml(note.language)}" dir="${dir}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(note.title)} — TS Webo Study Sheet</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 32px 18px;
    background: #090909;
    color: #f5f5f5;
    font-family: "Cairo", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    line-height: 1.65;
  }
  .sheet {
    max-width: 860px;
    margin: 0 auto;
    background: #141417;
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 22px;
    padding: 28px;
  }
  header {
    border-bottom: 1px solid rgba(255,255,255,0.1);
    padding-bottom: 18px;
    margin-bottom: 22px;
  }
  .meta { font-size: 13px; color: #f5d900; font-weight: 700; margin-bottom: 6px; }
  h1 { margin: 0 0 8px; font-size: 26px; line-height: 1.3; }
  .overview { margin: 0; color: #b5b5be; font-size: 15px; }
  .note-section {
    padding: 18px 0;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .note-section:last-of-type { border-bottom: 0; }
  .sec-head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .sec-num {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 30px; height: 30px; border-radius: 9px;
    background: #f5d900; color: #090909; font-weight: 800; font-size: 13px;
    font-family: monospace;
  }
  h2 { margin: 0; font-size: 18px; }
  .sec-summary { margin: 0 0 10px; color: #c9c9d1; font-size: 14px; }
  .points { margin: 0 0 12px; padding-inline-start: 20px; }
  .points li { margin-bottom: 6px; font-size: 14.5px; }
  mark {
    background: rgba(245, 217, 0, 0.18);
    color: #f5d900;
    padding: 1px 6px;
    border-radius: 5px;
    font-weight: 700;
  }
  .code-card {
    margin: 12px 0;
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 14px;
    background: #0a0a0c;
    overflow: hidden;
  }
  .code-head {
    padding: 7px 12px;
    font-family: monospace;
    font-size: 11px;
    font-weight: 700;
    color: #f5d900;
    background: rgba(255,255,255,0.04);
    border-bottom: 1px solid rgba(255,255,255,0.09);
  }
  pre { margin: 0; padding: 12px 14px; overflow-x: auto; font-size: 13px; }
  code { font-family: "JetBrains Mono", ui-monospace, monospace; }
  .callout {
    margin-top: 10px;
    padding: 12px 14px;
    border-radius: 14px;
    border: 1px solid rgba(245,217,0,0.32);
    background: rgba(245,217,0,0.08);
    font-size: 14px;
  }
  .callout strong { color: #f5d900; margin-inline-end: 6px; }
  .flow-box {
    margin: 12px 0;
    padding: 12px;
    border-radius: 14px;
    border: 1px solid rgba(255,255,255,0.1);
    background: rgba(255,255,255,0.03);
  }
  .flow-title { font-size: 12px; color: #a3a3a3; font-weight: 700; margin-bottom: 8px; }
  .flow-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .flow-step {
    padding: 5px 10px;
    border-radius: 8px;
    border: 1px solid rgba(245,217,0,0.28);
    background: rgba(245,217,0,0.08);
    font-size: 13px;
    font-weight: 600;
  }
  .flow-arrow { color: #f5d900; font-weight: 800; }
  .takeaways {
    margin-top: 18px;
    padding: 16px;
    border-radius: 16px;
    border: 1px solid rgba(255,255,255,0.12);
    background: rgba(255,255,255,0.03);
  }
  .takeaways h3 { margin: 0 0 8px; font-size: 15px; color: #f5d900; }
  .takeaways ul { margin: 0; padding-inline-start: 20px; }
  @media print {
    body { background: #ffffff; color: #171717; padding: 0; }
    .sheet { background: #ffffff; border: 0; }
    .meta, mark, .callout strong, .takeaways h3, .code-head { color: #8a7000; }
    .code-card { background: #f7f7f7; border-color: #d4d4d8; }
    pre { color: #171717; }
  }
</style>
</head>
<body>
  <article class="sheet">
    <header>
      <div class="meta">${escapeHtml(note.subjectTag)} · ${escapeHtml(note.dateLabel)}</div>
      <h1>${escapeHtml(note.title)}</h1>
      <p class="overview">${escapeHtml(note.overview)}</p>
    </header>
    ${sectionsHtml}
    ${takeawaysHtml}
  </article>
</body>
</html>`;
}

function readRawFileAsDataUrl(file: File): Promise<{dataUrl: string; mimeType: string}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty file read result'));
        return;
      }
      const mimeMatch = result.match(/^data:([^;]+);base64,/i);
      const detectedMime = file.type || mimeMatch?.[1] || 'image/jpeg';
      resolve({dataUrl: result, mimeType: detectedMime});
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageFilePayload(
  source: File,
): Promise<{dataUrl: string; mimeType: string}> {
  const rawUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image element failed to decode'));
      el.src = rawUrl;
    });

    const maxDim = 1600;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return await readRawFileAsDataUrl(source);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Keep exact MIME type when PNG/WebP, normalize JPEG otherwise
    const targetMime =
      source.type === 'image/png' || source.type === 'image/webp'
        ? source.type
        : 'image/jpeg';
    const dataUrl = canvas.toDataURL(targetMime, 0.88);
    return {dataUrl, mimeType: targetMime};
  } catch (decodeErr) {
    console.warn('[Extensions] Canvas resize fallback to raw FileReader:', decodeErr);
    return await readRawFileAsDataUrl(source);
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

export const ExtensionsView: React.FC<ExtensionsViewProps> = ({
  userId,
  uiLanguage,
  lessons = [],
  t,
  onNotify,
}) => {
  const storageKey = `tswebo_study_notes_${userId}`;
  const [activeTool, setActiveTool] = useState<'quiz' | 'scanner'>('quiz');

  const [savedNotes, setSavedNotes] = useState<VisualStudyNote[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as VisualStudyNote[]) : [];
    } catch {
      return [];
    }
  });

  const [outputLang, setOutputLang] = useState<Language>(uiLanguage);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [previewMimeType, setPreviewMimeType] = useState<string>('image/jpeg');
  const [uploadStage, setUploadStage] = useState<'idle' | 'loading' | 'ready'>('idle');
  const [scanning, setScanning] = useState(false);
  const [scanStepIdx, setScanStepIdx] = useState(0);
  const [scanError, setScanError] = useState<string>('');
  const [activeNote, setActiveNote] = useState<VisualStudyNote | null>(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);
  const [noteImageSources, setNoteImageSources] = useState<
    Record<string, {dataUrl: string; mimeType: string}>
  >({});

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimerRef = useRef<number | null>(null);
  const sparkTimerRef = useRef<number | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
      if (uploadTimerRef.current) window.clearTimeout(uploadTimerRef.current);
      if (sparkTimerRef.current) window.clearTimeout(sparkTimerRef.current);
    };
  }, [stopCameraStream]);

  // Cycle animated micro-step labels while scanning
  const scanSteps = useMemo(
    () => [t.extStepReading, t.extStepHandwriting, t.extStepFixing, t.extStepFormatting],
    [t.extStepFixing, t.extStepFormatting, t.extStepHandwriting, t.extStepReading],
  );

  useEffect(() => {
    if (!scanning) {
      setScanStepIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setScanStepIdx((prev) => (prev + 1) % scanSteps.length);
    }, 1350);
    return () => window.clearInterval(id);
  }, [scanning, scanSteps.length]);

  const persistSavedNotes = useCallback(
    (next: VisualStudyNote[]) => {
      setSavedNotes(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [storageKey],
  );

  const triggerUploadReadyOverlay = useCallback(() => {
    if (uploadTimerRef.current) window.clearTimeout(uploadTimerRef.current);
    setUploadStage('ready');
    uploadTimerRef.current = window.setTimeout(() => {
      setUploadStage('idle');
    }, 1150);
  }, []);

  const triggerSparkBurst = useCallback(() => {
    if (sparkTimerRef.current) window.clearTimeout(sparkTimerRef.current);
    const generated: SparkParticle[] = Array.from({length: 10}, (_, idx) => {
      const angle = (idx / 10) * Math.PI * 2 + (Math.random() * 0.35 - 0.175);
      const dist = 34 + Math.random() * 28;
      return {
        id: Date.now() + idx,
        dx: Math.round(Math.cos(angle) * dist),
        dy: Math.round(Math.sin(angle) * dist),
        size: idx % 2 === 0 ? 6 : 4,
      };
    });
    setSparks(generated);
    sparkTimerRef.current = window.setTimeout(() => {
      setSparks([]);
    }, 720);
  }, []);

  const handleSelectedFile = useCallback(
    async (file: File) => {
      const looksLikeImage =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(file.name);
      if (!looksLikeImage) {
        console.error('[Extensions Upload Rejected]', {name: file.name, type: file.type});
        setScanError(t.extErrImage);
        onNotify('error', t.extErrImage);
        return;
      }

      try {
        setScanError('');
        setUploadStage('loading');
        const prepared = await prepareImageFilePayload(file);
        setPreviewDataUrl(prepared.dataUrl);
        setPreviewMimeType(prepared.mimeType || file.type || 'image/jpeg');
        triggerUploadReadyOverlay();
      } catch (err) {
        console.error('[Extensions Image Read Failed]', {
          name: file.name,
          type: file.type,
          size: file.size,
          err,
        });
        setUploadStage('idle');
        setScanError(t.extErrImage);
        onNotify('error', t.extErrImage);
      }
    },
    [onNotify, t.extErrImage, triggerUploadReadyOverlay],
  );

  const handleOpenCamera = async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      nativeCameraInputRef.current?.click();
      return;
    }

    setCameraOpen(true);
    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: {ideal: 'environment'}},
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      console.error('[Extensions Camera Error]', err);
      setCameraOpen(false);
      stopCameraStream();
      onNotify('info', t.extCameraError);
      nativeCameraInputRef.current?.click();
    } finally {
      setCameraStarting(false);
    }
  };

  const handleCaptureCameraFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxDim = 1600;
    let width = video.videoWidth;
    let height = video.videoHeight;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setScanError('');
    setPreviewDataUrl(dataUrl);
    setPreviewMimeType('image/jpeg');
    setCameraOpen(false);
    stopCameraStream();
    triggerUploadReadyOverlay();
  };

  const resolveFriendlyScanError = useCallback(
    (code?: string, serverError?: string, httpStatus?: number): string => {
      const cleanDetail = serverError ? serverError.trim() : '';
      switch (code) {
        case 'MISSING_KEY':
          return t.extErrMissingKey;
        case 'INVALID_KEY':
          return cleanDetail ? `${t.extErrInvalidKey} (${cleanDetail})` : t.extErrInvalidKey;
        case 'UNAUTHORIZED':
          return t.extErrAuth;
        case 'MODEL_NOT_FOUND':
          return cleanDetail ? `${t.extErrModel} (${cleanDetail})` : t.extErrModel;
        case 'INVALID_IMAGE':
          return cleanDetail ? `${t.extErrImage} (${cleanDetail})` : t.extErrImage;
        case 'QUOTA_EXCEEDED':
          return t.extErrQuota;
        case 'NETWORK_ERROR':
          return t.extErrNetwork;
        case 'UNREADABLE':
          return cleanDetail ? `${t.extErrUnreadable} (${cleanDetail})` : t.extErrUnreadable;
        case 'SERVER_ERROR':
          return cleanDetail ? `${t.extErrServerPrefix}: ${cleanDetail}` : t.extScanErrorFallback;
        default: {
          const msg = cleanDetail.toLowerCase();
          if (httpStatus === 401 && !msg.includes('api')) return t.extErrAuth;
          if (msg.includes('api_key') || msg.includes('api key')) {
            return cleanDetail ? `${t.extErrInvalidKey} (${cleanDetail})` : t.extErrInvalidKey;
          }
          if (msg.includes('not_found') || (msg.includes('model') && msg.includes('not found'))) {
            return cleanDetail ? `${t.extErrModel} (${cleanDetail})` : t.extErrModel;
          }
          if (msg.includes('quota') || msg.includes('429') || msg.includes('rate')) {
            return t.extErrQuota;
          }
          if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
            return t.extErrNetwork;
          }
          return cleanDetail ? `${t.extErrServerPrefix}: ${cleanDetail}` : t.extScanErrorFallback;
        }
      }
    },
    [
      t.extErrAuth,
      t.extErrImage,
      t.extErrInvalidKey,
      t.extErrMissingKey,
      t.extErrModel,
      t.extErrNetwork,
      t.extErrQuota,
      t.extErrServerPrefix,
      t.extErrUnreadable,
      t.extScanErrorFallback,
    ],
  );

  const handleScanLesson = async (
    targetLangOverride?: Language,
    sourceOverride?: {dataUrl: string; mimeType: string},
    withSpark = false,
  ) => {
    const targetLang = targetLangOverride ?? outputLang;
    const sourceDataUrl = sourceOverride?.dataUrl ?? previewDataUrl;
    const sourceMime = (sourceOverride?.mimeType ?? previewMimeType) || 'image/jpeg';

    if (!sourceDataUrl || scanning) return;

    if (withSpark) {
      triggerSparkBurst();
    }

    if (targetLangOverride && targetLangOverride !== outputLang) {
      setOutputLang(targetLangOverride);
    }

    setScanning(true);
    setScanError('');
    try {
      const {data: sessionData} = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        console.error('[Extensions Scan Failed] Missing Supabase access token');
        const msg = t.extErrAuth;
        setScanError(msg);
        onNotify('error', msg);
        return;
      }

      // Cleanly strip any data URI header before sending inlineData-ready base64
      const strippedBase64 = sourceDataUrl.replace(/^data:[^;]+;base64,/i, '').trim();

      const resp = await fetch('/api/extensions/scan-lesson', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          imageBase64: strippedBase64,
          mimeType: sourceMime,
          language: targetLang,
        }),
      });

      const payload = (await resp.json().catch((parseErr) => {
        console.error('[Extensions Scan Failed] Non-JSON error response from server:', parseErr);
        return {};
      })) as {
        note?: VisualStudyNote;
        code?: string;
        error?: string;
      };

      if (!resp.ok || !payload.note) {
        console.error('[Extensions Scan Failed]', {
          status: resp.status,
          code: payload.code,
          error: payload.error,
          mimeType: sourceMime,
        });
        const friendlyMsg = resolveFriendlyScanError(payload.code, payload.error, resp.status);
        setScanError(friendlyMsg);
        onNotify('error', friendlyMsg);
        return;
      }

      setActiveNote(payload.note);
      setNoteImageSources((prev) => ({
        ...prev,
        [payload.note!.id]: {dataUrl: sourceDataUrl, mimeType: sourceMime},
      }));
      setScanError('');
      onNotify('success', t.extScanSuccess);
    } catch (err) {
      console.error('[Extensions Scan Exception]', err);
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const errMsg = err instanceof Error ? err.message : '';
      const friendlyMsg =
        isOffline || err instanceof TypeError
          ? t.extErrNetwork
          : errMsg
            ? `${t.extErrServerPrefix}: ${errMsg}`
            : t.extScanErrorFallback;
      setScanError(friendlyMsg);
      onNotify('error', friendlyMsg);
    } finally {
      setScanning(false);
    }
  };

  const regenerateSource = useMemo(() => {
    if (activeNote && noteImageSources[activeNote.id]) {
      return noteImageSources[activeNote.id];
    }
    if (previewDataUrl) {
      return {dataUrl: previewDataUrl, mimeType: previewMimeType};
    }
    return null;
  }, [activeNote, noteImageSources, previewDataUrl, previewMimeType]);

  const handleSelectLanguagePill = (langCode: Language) => {
    setOutputLang(langCode);
    const currentNoteMatchesPreview =
      Boolean(activeNote && noteImageSources[activeNote.id]) &&
      noteImageSources[activeNote!.id].dataUrl === previewDataUrl;
    if (currentNoteMatchesPreview && activeNote?.language !== langCode && !scanning) {
      void handleScanLesson(langCode, noteImageSources[activeNote!.id]);
    }
  };

  const isActiveNoteSaved = useMemo(() => {
    if (!activeNote) return false;
    return savedNotes.some((item) => item.id === activeNote.id);
  }, [activeNote, savedNotes]);

  const handleSaveNote = () => {
    if (!activeNote || isActiveNoteSaved) return;
    const next = [activeNote, ...savedNotes];
    persistSavedNotes(next);
    onNotify('success', t.extSavedNote);
  };

  const handleDeleteSavedNote = (id: string) => {
    const next = savedNotes.filter((n) => n.id !== id);
    persistSavedNotes(next);
    if (activeNote?.id === id) {
      setActiveNote(null);
    }
  };

  const handleCopyNote = async () => {
    if (!activeNote) return;
    try {
      const markdown = buildMarkdownFromNote(activeNote, t.extKeyTakeaways);
      await navigator.clipboard.writeText(markdown);
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 1800);
    } catch {
      onNotify('error', t.extScanErrorFallback);
    }
  };

  const handleDownloadHtml = () => {
    if (!activeNote) return;
    const htmlDoc = buildStandaloneHtmlSheet(activeNote, t.extKeyTakeaways);
    const blob = new Blob([htmlDoc], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeSlug =
      activeNote.title
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06ff_-]+/gi, '-')
        .replace(/^-+|-+$/g, '') || 'ts-webo-study-sheet';
    a.download = `${safeSlug}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const noteDir = activeNote?.language === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="space-y-5 min-w-0 max-w-full pb-6 sm:pb-8">
      {/* Clean iOS 18+ Editorial Header with Glowing AI Powered Badge */}
      <motion.div
        initial={{opacity: 0, y: 8}}
        animate={{opacity: 1, y: 0}}
        transition={IOS_SPRING}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white tracking-tight">
              {t.extTitle}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide border border-[#E6C200]/45 dark:border-[#F5D900]/40 bg-[#E6C200]/14 dark:bg-[#F5D900]/12 text-[#8C7300] dark:text-[#F5D900] shadow-[0_0_18px_-4px_rgba(245,217,0,0.45)] backdrop-blur-md">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span dir="ltr">{t.extAiPoweredBadge}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#777777] dark:text-[#A3A3A3] mt-1.5 max-w-3xl leading-relaxed">
            {t.extSubtitle}
          </p>
        </div>

        {/* Interactive Extensions Tool Switcher */}
        <div
          role="tablist"
          aria-label={t.tabExtensions}
          className="inline-flex items-center gap-1 rounded-2xl backdrop-blur-md bg-black/[0.06] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.11] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] overflow-x-auto max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTool === 'quiz'}
            onClick={() => setActiveTool('quiz')}
            className={`relative min-h-[38px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-2 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
              activeTool === 'quiz'
                ? 'text-[#171717] dark:text-[#090909]'
                : 'text-[#5C5C66] dark:text-[#B5B5C0] hover:text-[#171717] dark:hover:text-white'
            }`}
          >
            {activeTool === 'quiz' && (
              <motion.span
                layoutId="extActiveToolTab"
                transition={IOS_SPRING}
                className="absolute inset-0 rounded-xl bg-[#E6C200] dark:bg-[#F5D900] shadow-sm"
              />
            )}
            <ListChecks className="relative z-10 h-3.5 w-3.5 shrink-0" />
            <span className="relative z-10">
              {uiLanguage === 'ar'
                ? 'مولّد اختبارات الدرس'
                : uiLanguage === 'fr'
                  ? 'Quiz Express (5 Q.)'
                  : '5-Question Quiz'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTool === 'scanner'}
            onClick={() => setActiveTool('scanner')}
            className={`relative min-h-[38px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-2 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
              activeTool === 'scanner'
                ? 'text-[#171717] dark:text-[#090909]'
                : 'text-[#5C5C66] dark:text-[#B5B5C0] hover:text-[#171717] dark:hover:text-white'
            }`}
          >
            {activeTool === 'scanner' && (
              <motion.span
                layoutId="extActiveToolTab"
                transition={IOS_SPRING}
                className="absolute inset-0 rounded-xl bg-[#E6C200] dark:bg-[#F5D900] shadow-sm"
              />
            )}
            <ScanLine className="relative z-10 h-3.5 w-3.5 shrink-0" />
            <span className="relative z-10">
              {uiLanguage === 'ar'
                ? 'ماسح الدروس الذكي'
                : uiLanguage === 'fr'
                  ? 'Scanner de Cours'
                  : 'Lesson Scanner'}
            </span>
          </button>
        </div>
      </motion.div>

      {activeTool === 'quiz' ? (
        <LessonQuizGenerator
          userId={userId}
          uiLanguage={uiLanguage}
          lessons={lessons}
          onNotify={onNotify}
        />
      ) : (
      /* Main Two-Zone Workspace */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left / Capture & Saved Notes Column */}
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{...IOS_SPRING, delay: 0.04}}
          className="lg:col-span-5 space-y-4 min-w-0"
        >
          <div className="glass-toolbar rounded-3xl p-4 sm:p-5 space-y-4 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)]">
            {/* Hidden File Inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleSelectedFile(file);
                e.target.value = '';
              }}
            />
            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleSelectedFile(file);
                e.target.value = '';
              }}
            />

            {/* Primary Capture Actions with Spring Press + Sheen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileHover={{y: -1.5}}
                whileTap={{scale: 0.95}}
                transition={IOS_SPRING}
                onClick={() => void handleOpenCamera()}
                className="ext-btn-sheen liquid-btn liquid-btn-primary min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer shadow-[0_8px_22px_-8px_rgba(230,194,0,0.55)]"
              >
                <Camera className="h-4 w-4 shrink-0" />
                <span>{t.extOpenCamera}</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{y: -1.5}}
                whileTap={{scale: 0.95}}
                transition={IOS_SPRING}
                onClick={() => fileInputRef.current?.click()}
                className="ext-btn-sheen liquid-btn liquid-btn-tint min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span>{t.extUploadImage}</span>
              </motion.button>
            </div>

            {/* 3D Pulsing Scanner Aperture Dropzone / Live Scanline Preview */}
            <motion.div
              layout
              transition={IOS_SPRING}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleSelectedFile(file);
              }}
              className={`relative rounded-2xl transition-colors overflow-hidden ${
                previewDataUrl
                  ? 'border border-[#E6C200]/45 dark:border-[#F5D900]/40 bg-black/[0.06] dark:bg-black/65 shadow-[0_0_32px_-12px_rgba(245,217,0,0.38)]'
                  : dragOver
                    ? 'border border-dashed border-[#E6C200] dark:border-[#F5D900] bg-[#E6C200]/12 dark:bg-[#F5D900]/12 scale-[1.01]'
                    : 'border border-dashed border-black/15 dark:border-white/[0.15] bg-black/[0.03] dark:bg-black/45 hover:border-[#E6C200]/55 dark:hover:border-[#F5D900]/45'
              }`}
            >
              <AnimatePresence mode="wait">
                {previewDataUrl ? (
                  <motion.div
                    key="scanner-aperture"
                    initial={{opacity: 0, scale: 0.96}}
                    animate={{opacity: 1, scale: 1}}
                    exit={{opacity: 0, scale: 0.96}}
                    transition={IOS_SPRING}
                    className="relative p-3"
                  >
                    {/* 3D Pulsing Aperture Frame */}
                    <div className="relative rounded-xl overflow-hidden bg-black/50 border border-white/10">
                      <img
                        src={previewDataUrl}
                        alt={t.extUploadImage}
                        referrerPolicy="no-referrer"
                        className="w-full max-h-64 object-contain mx-auto block"
                      />

                      {/* Subtle Tech Grid & Corner Brackets */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 ext-aperture-glow"
                        style={{
                          backgroundImage:
                            'linear-gradient(rgba(245,217,0,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(245,217,0,0.06) 1px, transparent 1px)',
                          backgroundSize: '26px 26px',
                        }}
                      />

                      {/* 4 Illuminated Scanner Reticle Corners */}
                      <span className="pointer-events-none absolute top-2 start-2 h-4 w-4 border-t-2 border-s-2 border-[#F5D900] rounded-ss-md" />
                      <span className="pointer-events-none absolute top-2 end-2 h-4 w-4 border-t-2 border-e-2 border-[#F5D900] rounded-se-md" />
                      <span className="pointer-events-none absolute bottom-2 start-2 h-4 w-4 border-b-2 border-s-2 border-[#F5D900] rounded-bs-md" />
                      <span className="pointer-events-none absolute bottom-2 end-2 h-4 w-4 border-b-2 border-e-2 border-[#F5D900] rounded-be-md" />

                      {/* Live Horizontal Gold Scanline Sweep */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 bottom-0 overflow-hidden"
                      >
                        <div className="ext-scanline-beam h-[3px] w-full absolute top-1/2 -translate-y-1/2" />
                      </div>

                      {/* Upload Done / Loading Interactive Overlay */}
                      <AnimatePresence>
                        {uploadStage !== 'idle' && (
                          <motion.div
                            initial={{opacity: 0, y: 8}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -8}}
                            transition={IOS_SPRING}
                            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-sm"
                          >
                            <div className="flex items-center gap-2 rounded-2xl border border-[#F5D900]/45 bg-black/80 px-4 py-2 text-xs font-bold text-white shadow-lg">
                              {uploadStage === 'loading' ? (
                                <Loader2 className="h-4 w-4 animate-spin text-[#F5D900]" />
                              ) : (
                                <motion.span
                                  initial={{scale: 0.4}}
                                  animate={{scale: 1}}
                                  transition={IOS_SPRING}
                                  className="h-5 w-5 rounded-full bg-[#F5D900] text-[#090909] flex items-center justify-center"
                                >
                                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                                </motion.span>
                              )}
                              <span>
                                {uploadStage === 'loading'
                                  ? t.extStepReading
                                  : t.extUploadReadyLabel}
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Holographic Processing Overlay with Circular Ring & Micro-Steps */}
                      <AnimatePresence>
                        {scanning && (
                          <motion.div
                            initial={{opacity: 0}}
                            animate={{opacity: 1}}
                            exit={{opacity: 0}}
                            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/70 backdrop-blur-md p-4 text-center"
                          >
                            <div className="relative h-14 w-14 flex items-center justify-center">
                              <motion.span
                                animate={{rotate: 360}}
                                transition={{repeat: Infinity, duration: 1.4, ease: 'linear'}}
                                className="absolute inset-0 rounded-full border-2 border-white/15 border-t-[#F5D900] border-e-[#F5D900]/65 shadow-[0_0_22px_rgba(245,217,0,0.45)]"
                              />
                              <Sparkles className="h-5 w-5 text-[#F5D900]" />
                            </div>
                            <AnimatePresence mode="wait">
                              <motion.p
                                key={scanStepIdx}
                                initial={{opacity: 0, y: 6}}
                                animate={{opacity: 1, y: 0}}
                                exit={{opacity: 0, y: -6}}
                                transition={{duration: 0.22}}
                                className="text-xs font-extrabold text-[#F5D900] tracking-wide"
                              >
                                {scanSteps[scanStepIdx]}
                              </motion.p>
                            </AnimatePresence>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Clear / Retake Icon Button */}
                    <motion.button
                      type="button"
                      whileHover={{scale: 1.06}}
                      whileTap={{scale: 0.92}}
                      onClick={() => {
                        setPreviewDataUrl('');
                        setScanError('');
                        setUploadStage('idle');
                      }}
                      title={t.extRetakeOrClear}
                      aria-label={t.extRetakeOrClear}
                      className="absolute top-5 end-5 z-20 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-black/75 backdrop-blur-md text-white hover:bg-black border border-white/20 transition-colors cursor-pointer shadow-md"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="scanner-empty"
                    type="button"
                    initial={{opacity: 0}}
                    animate={{opacity: 1}}
                    exit={{opacity: 0}}
                    whileHover={{scale: 1.01}}
                    whileTap={{scale: 0.985}}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-9 px-4 flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer"
                  >
                    <motion.span
                      animate={{scale: [1, 1.05, 1]}}
                      transition={{repeat: Infinity, duration: 3.2, ease: 'easeInOut'}}
                      className="h-12 w-12 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/35 dark:border-[#F5D900]/35 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] shadow-[0_0_24px_-6px_rgba(245,217,0,0.45)]"
                    >
                      <ScanLine className="h-5 w-5" />
                    </motion.span>
                    <span className="text-xs font-medium text-[#777777] dark:text-[#A3A3A3] max-w-xs leading-relaxed">
                      {t.extDropHint}
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Magnetic Elastic Segmented Language Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
                {t.extOutputLangLabel}
              </span>
              <div className="relative inline-flex items-center gap-1 rounded-2xl backdrop-blur-md bg-black/[0.06] dark:bg-white/[0.06] border border-black/[0.09] dark:border-white/[0.12] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                {NOTE_LANGUAGE_OPTIONS.map(({code: langCode, label}) => {
                  const active = outputLang === langCode;
                  return (
                    <motion.button
                      key={langCode}
                      type="button"
                      disabled={scanning}
                      whileTap={{scale: 0.94}}
                      onClick={() => handleSelectLanguagePill(langCode)}
                      className={`relative min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                        active
                          ? 'text-[#171717] dark:text-[#090909]'
                          : 'text-[#777777] dark:text-[#B5B5C0] hover:text-[#171717] dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="extCaptureLangPill"
                          transition={IOS_SPRING}
                          className="absolute inset-0 rounded-xl bg-[#E6C200] dark:bg-[#F5D900] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Primary Scan CTA with Particle Sparks Burst */}
            <div className="relative">
              <AnimatePresence>
                {sparks.map((spark) => (
                  <motion.span
                    key={spark.id}
                    aria-hidden="true"
                    initial={{opacity: 1, scale: 0.6, x: 0, y: 0}}
                    animate={{opacity: 0, scale: 1.35, x: spark.dx, y: spark.dy}}
                    exit={{opacity: 0}}
                    transition={{duration: 0.62, ease: 'easeOut'}}
                    style={{width: spark.size, height: spark.size}}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full bg-[#F5D900] shadow-[0_0_10px_#F5D900]"
                  />
                ))}
              </AnimatePresence>

              <motion.button
                type="button"
                disabled={!previewDataUrl || scanning}
                whileHover={previewDataUrl && !scanning ? {y: -1.5} : undefined}
                whileTap={previewDataUrl && !scanning ? {scale: 0.96} : undefined}
                transition={IOS_SPRING}
                onClick={() => void handleScanLesson(undefined, undefined, true)}
                className="ext-btn-sheen liquid-btn liquid-btn-primary w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-[0_10px_28px_-10px_rgba(230,194,0,0.65)]"
              >
                {scanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>{t.extGeneratingBtn}</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="h-4 w-4 shrink-0" />
                    <span>{t.extGenerateBtn}</span>
                  </>
                )}
              </motion.button>
            </div>

            <AnimatePresence>
              {scanning && (
                <motion.p
                  initial={{opacity: 0, y: -4}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -4}}
                  className="text-xs text-center text-[#777777] dark:text-[#A3A3A3]"
                >
                  {t.extGeneratingHint}
                </motion.p>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {scanError && !scanning && (
                <motion.div
                  role="alert"
                  initial={{opacity: 0, y: 6, scale: 0.98}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={{opacity: 0, y: -4, scale: 0.98}}
                  transition={IOS_SPRING}
                  className="rounded-2xl border border-red-500/35 bg-red-500/10 backdrop-blur-md px-3.5 py-3 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300 leading-relaxed"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500 dark:text-red-400" />
                  <span className="flex-1 min-w-0 font-medium break-words">{scanError}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Saved Study Sheets List */}
          <div className="glass-toolbar rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
                <h2 className="text-sm font-bold text-[#171717] dark:text-white">
                  {t.extSavedNotesTitle}
                </h2>
              </div>
              <span className="text-xs font-mono text-[#777777] dark:text-[#A3A3A3] tabular-nums">
                {savedNotes.length}
              </span>
            </div>

            {savedNotes.length === 0 ? (
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3] py-2">
                {t.extNoSavedNotes}
              </p>
            ) : (
              <div className="ios-scroll-area max-h-64 overflow-y-auto space-y-2 pe-1">
                {savedNotes.map((item) => {
                  const isCurrent = activeNote?.id === item.id;
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      whileHover={{y: -1}}
                      transition={IOS_SPRING}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                        isCurrent
                          ? 'border-[#E6C200] dark:border-[#F5D900]/55 bg-[#E6C200]/12 dark:bg-[#F5D900]/10'
                          : 'border-black/10 dark:border-white/[0.1] bg-[#F7F7F7]/80 dark:bg-black/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveNote(item)}
                        className="flex-1 min-w-0 text-start cursor-pointer"
                      >
                        <p className="text-xs font-bold text-[#171717] dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#777777] dark:text-[#A3A3A3] truncate mt-0.5">
                          {item.subjectTag} · {item.dateLabel}
                        </p>
                      </button>

                      <motion.button
                        type="button"
                        whileTap={{scale: 0.9}}
                        onClick={() => handleDeleteSavedNote(item.id)}
                        title={t.extDeleteSavedNote}
                        aria-label={t.extDeleteSavedNote}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#777777] hover:text-red-500 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </motion.button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>

        {/* Right / Visual Study Note Sheet Column */}
        <motion.div
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{...IOS_SPRING, delay: 0.08}}
          className="lg:col-span-7 min-w-0"
        >
          <div className="glass-toolbar rounded-3xl overflow-hidden shadow-[0_22px_52px_-26px_rgba(0,0,0,0.72)]">
            <AnimatePresence mode="wait">
              {!activeNote ? (
                <motion.div
                  key="empty-sheet"
                  initial={{opacity: 0, scale: 0.98}}
                  animate={{opacity: 1, scale: 1}}
                  exit={{opacity: 0, scale: 0.98}}
                  transition={IOS_SPRING}
                  className="p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-4 min-h-[420px]"
                >
                  <motion.div
                    animate={{y: [0, -4, 0]}}
                    transition={{repeat: Infinity, duration: 3.6, ease: 'easeInOut'}}
                    className="h-14 w-14 rounded-2xl bg-[#E6C200]/15 dark:bg-[#F5D900]/14 border border-[#E6C200]/35 dark:border-[#F5D900]/30 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] shadow-[0_0_26px_-6px_rgba(245,217,0,0.4)]"
                  >
                    <Puzzle className="h-7 w-7" />
                  </motion.div>
                  <div className="space-y-1.5 max-w-md">
                    <h2 className="text-base sm:text-lg font-extrabold text-[#171717] dark:text-white">
                      {t.extEmptyTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#777777] dark:text-[#A3A3A3] leading-relaxed">
                      {t.extEmptyDesc}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={activeNote.id}
                  initial={{opacity: 0, y: 12}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -8}}
                  transition={IOS_SPRING}
                  dir={noteDir}
                  className="divide-y divide-black/[0.08] dark:divide-white/[0.09]"
                >
                  {/* Sheet Action Header + Elastic One-Tap Language Switcher */}
                  <div className="px-4 sm:px-5 py-3.5 bg-black/[0.02] dark:bg-white/[0.03] flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="text-xs font-semibold text-[#B89B00] dark:text-[#F5D900]">
                        {activeNote.subjectTag} <span aria-hidden="true">·</span>{' '}
                        <span className="text-[#777777] dark:text-[#A3A3A3]">
                          {activeNote.dateLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <motion.button
                          type="button"
                          whileTap={{scale: 0.94}}
                          onClick={() => void handleCopyNote()}
                          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/45 px-3 py-1.5 text-xs font-semibold text-[#171717] dark:text-[#E5E5E5] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {copiedNote ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-green-500" />
                              <span>{t.extCopiedNote}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>{t.extCopyNote}</span>
                            </>
                          )}
                        </motion.button>

                        <motion.button
                          type="button"
                          whileTap={{scale: 0.94}}
                          onClick={handleDownloadHtml}
                          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/45 px-3 py-1.5 text-xs font-semibold text-[#171717] dark:text-[#E5E5E5] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{t.extDownloadHtml}</span>
                        </motion.button>

                        <motion.button
                          type="button"
                          disabled={isActiveNoteSaved}
                          whileTap={!isActiveNoteSaved ? {scale: 0.94} : undefined}
                          onClick={handleSaveNote}
                          className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            isActiveNoteSaved
                              ? 'border border-green-500/35 bg-green-500/12 text-green-600 dark:text-green-400 cursor-default'
                              : 'liquid-btn liquid-btn-primary cursor-pointer'
                          }`}
                        >
                          {isActiveNoteSaved ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5" />
                              <span>{t.extSavedNote}</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="h-3.5 w-3.5" />
                              <span>{t.extSaveNote}</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>

                    {regenerateSource && (
                      <div
                        dir={noteDir}
                        className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]"
                      >
                        <span className="text-[11px] font-semibold text-[#777777] dark:text-[#A3A3A3]">
                          {t.extSwitchLangHint}
                        </span>
                        <div className="relative inline-flex items-center gap-1 rounded-2xl backdrop-blur-md bg-black/[0.05] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.11] p-1">
                          {NOTE_LANGUAGE_OPTIONS.map(({code: langCode, label}) => {
                            const isCurrent = activeNote.language === langCode;
                            const isPendingTarget = scanning && outputLang === langCode;
                            return (
                              <motion.button
                                key={langCode}
                                type="button"
                                disabled={scanning}
                                whileTap={{scale: 0.94}}
                                onClick={() => void handleScanLesson(langCode, regenerateSource)}
                                className={`relative min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-65 ${
                                  isCurrent
                                    ? 'text-[#171717] dark:text-[#090909]'
                                    : 'text-[#777777] dark:text-[#B5B5C0] hover:text-[#171717] dark:hover:text-white'
                                }`}
                              >
                                {isCurrent && (
                                  <motion.span
                                    layoutId="extSheetLangPill"
                                    transition={IOS_SPRING}
                                    className="absolute inset-0 rounded-xl bg-[#E6C200] dark:bg-[#F5D900] shadow-sm"
                                  />
                                )}
                                <span className="relative z-10 inline-flex items-center gap-1.5">
                                  {isPendingTarget && <Loader2 className="h-3 w-3 animate-spin" />}
                                  <span>{label}</span>
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Study Sheet Body */}
                  <div className="p-5 sm:p-7 space-y-6">
                    {/* Title & Overview */}
                    <div className="space-y-2">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white tracking-tight">
                        {activeNote.title}
                      </h2>
                      {activeNote.overview && (
                        <p className="text-sm text-[#555555] dark:text-[#B8B8C2] leading-relaxed">
                          {activeNote.overview}
                        </p>
                      )}
                    </div>

                    {/* Numbered Visual Sections */}
                    <div className="space-y-6">
                      {activeNote.sections.map((section: StudyNoteSection, idx: number) => (
                        <motion.section
                          key={`${section.number}-${idx}`}
                          initial={{opacity: 0, y: 10}}
                          animate={{opacity: 1, y: 0}}
                          transition={{...IOS_SPRING, delay: Math.min(idx * 0.05, 0.25)}}
                          className="pt-5 border-t border-black/[0.08] dark:border-white/[0.08] space-y-3"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="h-7 min-w-[28px] px-1.5 rounded-lg bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] font-mono text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                              {section.number}
                            </span>
                            <h3 className="text-base sm:text-lg font-extrabold text-[#171717] dark:text-white">
                              {section.heading}
                            </h3>
                          </div>

                          {section.summary && (
                            <p className="text-sm text-[#555555] dark:text-[#C5C5CE] leading-relaxed">
                              {section.summary}
                            </p>
                          )}

                          {section.points.length > 0 && (
                            <ul className="space-y-2 ps-4 list-disc marker:text-[#B89B00] dark:marker:text-[#F5D900]">
                              {section.points.map((pt, pIdx) => (
                                <li
                                  key={pIdx}
                                  className="text-sm text-[#171717] dark:text-[#EAEAEF] leading-relaxed"
                                >
                                  {pt.highlight && (
                                    <span
                                      dir={isLatinCodeToken(pt.highlight) ? 'ltr' : undefined}
                                      className="inline-block rounded-md bg-[#E6C200]/20 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] px-1.5 py-0.5 font-mono text-xs font-bold me-1.5"
                                    >
                                      {pt.highlight}
                                    </span>
                                  )}
                                  <span>{pt.text}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {section.diagramFlow && section.diagramFlow.steps.length > 0 && (
                            <div className="rounded-2xl border border-black/[0.09] dark:border-white/[0.1] bg-black/[0.03] dark:bg-white/[0.03] p-3.5 space-y-2">
                              {section.diagramFlow.title && (
                                <p className="text-xs font-bold text-[#777777] dark:text-[#A3A3A3]">
                                  {section.diagramFlow.title}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                {section.diagramFlow.steps.map((step, sIdx) => (
                                  <React.Fragment key={sIdx}>
                                    <span className="rounded-xl border border-[#E6C200]/35 dark:border-[#F5D900]/30 bg-[#E6C200]/10 dark:bg-[#F5D900]/10 px-3 py-1.5 text-xs font-bold text-[#171717] dark:text-white">
                                      {step}
                                    </span>
                                    {sIdx < section.diagramFlow!.steps.length - 1 &&
                                      (noteDir === 'rtl' ? (
                                        <ArrowLeft className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
                                      ) : (
                                        <ArrowRight className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
                                      ))}
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>
                          )}

                          {section.codeBlock && (
                            <div className="space-y-1">
                              {section.codeBlock.caption && (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#777777] dark:text-[#A3A3A3]">
                                  <FileCode2 className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                                  <span>{section.codeBlock.caption}</span>
                                </div>
                              )}
                              <ChatCodeBlock
                                code={section.codeBlock.code}
                                language={section.codeBlock.language}
                                copyLabel={t.copyCode}
                                copiedLabel={t.copiedCode}
                              />
                            </div>
                          )}

                          {section.callout && (
                            <div className="rounded-2xl border border-[#E6C200]/35 dark:border-[#F5D900]/30 bg-[#E6C200]/10 dark:bg-[#F5D900]/[0.07] p-3.5 flex items-start gap-2.5">
                              <Lightbulb className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900] shrink-0 mt-0.5" />
                              <div className="text-xs sm:text-sm leading-relaxed text-[#171717] dark:text-[#F2F2F5]">
                                <strong className="text-[#9A7B00] dark:text-[#F5D900] me-1.5">
                                  {section.callout.label}:
                                </strong>
                                <span>{section.callout.text}</span>
                              </div>
                            </div>
                          )}
                        </motion.section>
                      ))}
                    </div>

                    {/* Key Takeaways Footer */}
                    {activeNote.keyTakeaways.length > 0 && (
                      <div className="rounded-2xl border border-black/[0.09] dark:border-white/[0.11] bg-black/[0.03] dark:bg-white/[0.03] p-4 space-y-2">
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#B89B00] dark:text-[#F5D900]">
                          {t.extKeyTakeaways}
                        </h4>
                        <ul className="space-y-1.5 ps-4 list-disc marker:text-[#B89B00] dark:marker:text-[#F5D900]">
                          {activeNote.keyTakeaways.map((item, kIdx) => (
                            <li
                              key={kIdx}
                              className="text-xs sm:text-sm text-[#171717] dark:text-[#E5E5EA] leading-relaxed"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
      )}

      {/* Live Camera Capture Modal */}
      <AnimatePresence>
        {cameraOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto"
          >
            <motion.div
              initial={{opacity: 0, scale: 0.94, y: 12}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.94, y: 12}}
              transition={IOS_SPRING}
              className="ios-glass-menu w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Camera className="h-4 w-4 text-[#F5D900]" />
                  {t.extOpenCamera}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCameraOpen(false);
                    stopCameraStream();
                  }}
                  aria-label={t.close}
                  className="h-9 w-9 rounded-xl bg-white/[0.08] text-white hover:bg-white/[0.14] flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] border border-white/10">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />
                {cameraStarting && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <Loader2 className="h-6 w-6 animate-spin text-[#F5D900]" />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCameraOpen(false);
                    stopCameraStream();
                  }}
                  className="min-h-[42px] rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-bold text-white hover:bg-white/[0.12] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <motion.button
                  type="button"
                  whileTap={{scale: 0.95}}
                  onClick={() => void handleCaptureCameraFrame()}
                  className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-extrabold cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <span>{t.extCaptureFrame}</span>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
