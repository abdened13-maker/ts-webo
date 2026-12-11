import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Editor, {type BeforeMount, type OnMount} from '@monaco-editor/react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Code2,
  Columns2,
  Download,
  Eye,
  FolderCode,
  Info,
  Play,
  RotateCcw,
  Rows2,
  Save,
  Sparkles,
  Terminal,
  Trash2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type {CodeSnippet, ThemeMode} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {isSupabaseConfigured, supabase} from '../../lib/supabase';
import {MobileCodeEditor} from './MobileCodeEditor';
import {PreviewStage} from './PreviewStage';
import {
  buildPlaygroundSrcDoc,
  type ConsoleEntry,
  DEFAULT_CSS,
  DEFAULT_HTML,
  DEFAULT_JS,
  type DeviceOrientation,
  type DevicePreset,
  type EditorTab,
  formatSimpleCssOrJs,
  formatSimpleHtml,
  type PreviewZoom,
  smartSplitHtmlDocument,
  STARTER_TEMPLATES,
  stripLegacyPlaygroundBadge,
  type StarterTemplate,
  type StudioLayoutMode,
} from './playgroundUtils';

interface PracticePlaygroundProps {
  userId: string;
  theme: ThemeMode;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  snippets?: CodeSnippet[];
  onSnippetsChange?: (next: CodeSnippet[]) => void;
  externalSnippet?: CodeSnippet | null;
  onConsumeExternalSnippet?: () => void;
}

export const PracticePlayground: React.FC<PracticePlaygroundProps> = ({
  userId,
  theme,
  t,
  onNotify,
  snippets: externalSnippets,
  onSnippetsChange,
  externalSnippet,
  onConsumeExternalSnippet,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const storageKey = `tswebo_snippets_${userId}`;
  const draftKey = `tswebo_draft_${userId}`;

  const [html, setHtml] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const raw = String(JSON.parse(saved).html ?? DEFAULT_HTML);
        return stripLegacyPlaygroundBadge(raw) || DEFAULT_HTML;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_HTML;
  });
  const [css, setCss] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return String(JSON.parse(saved).css ?? DEFAULT_CSS);
    } catch {
      // ignore
    }
    return DEFAULT_CSS;
  });
  const [js, setJs] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const rawJs = String(JSON.parse(saved).js ?? DEFAULT_JS);
        return rawJs.replace(/Highfield Playground ready/g, 'TS Webo Studio ready');
      }
    } catch {
      // ignore
    }
    return DEFAULT_JS;
  });

  const [activeTab, setActiveTab] = useState<EditorTab>('html');
  // Signature Stacked Studio layout (Top Preview + Bottom Editor) on both Desktop & Mobile
  const [layoutMode, setLayoutMode] = useState<StudioLayoutMode>('stacked');
  const [autoRun, setAutoRun] = useState(true);
  const [devicePreset, setDevicePreset] = useState<DevicePreset>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'phone' : 'desktop',
  );
  const [orientation, setOrientation] = useState<DeviceOrientation>('portrait');
  const [zoom, setZoom] = useState<PreviewZoom>('fit');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [compiledDoc, setCompiledDoc] = useState('');

  const [localSnippets, setLocalSnippets] = useState<CodeSnippet[]>(() => {
    if (externalSnippets) return externalSnippets;
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const snippets = externalSnippets ?? localSnippets;

  const updateSnippetsList = useCallback(
    (next: CodeSnippet[]) => {
      setLocalSnippets(next);
      onSnippetsChange?.(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [onSnippetsChange, storageKey],
  );

  const [activeSnippetId, setActiveSnippetId] = useState<string | null>(null);
  const [snippetName, setSnippetName] = useState('');
  const [showSnippetsDrawer, setShowSnippetsDrawer] = useState(false);
  const [savingSnippet, setSavingSnippet] = useState(false);

  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const runCounterRef = useRef(0);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const mobileTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mobileSelectionRef = useRef<{start: number; end: number} | null>(null);
  const desktopEditorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const snippetInputRef = useRef<HTMLInputElement | null>(null);

  const latestCodeRef = useRef({html, css, js});
  latestCodeRef.current = {html, css, js};
  const activeTabRef = useRef<EditorTab>(activeTab);
  activeTabRef.current = activeTab;
  const autoRunRef = useRef<boolean>(autoRun);
  autoRunRef.current = autoRun;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const baselineHeight = window.innerHeight;
    const onResize = () => {
      if (window.innerWidth >= 768) {
        setIsKeyboardOpen(false);
        return;
      }
      setIsKeyboardOpen(vv.height < baselineHeight * 0.78);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  // Sync snippets from Supabase when mounted if parent didn't already load them
  useEffect(() => {
    if (externalSnippets !== undefined) return;
    if (!isSupabaseConfigured || !userId) return;
    let active = true;
    supabase
      .from('code_snippets')
      .select('id, name, html, css, js, updated_at')
      .eq('user_id', userId)
      .order('updated_at', {ascending: false})
      .then(({data, error}) => {
        if (!active || error || !data) return;
        const normalized: CodeSnippet[] = data.map((row) => ({
          id: String(row.id),
          name: String(row.name || 'Snippet'),
          html: String(row.html ?? ''),
          css: String(row.css ?? ''),
          js: String(row.js ?? ''),
          updatedAt: String(row.updated_at || new Date().toISOString()),
        }));
        updateSnippetsList(normalized);
      });
    return () => {
      active = false;
    };
  }, [externalSnippets, userId, updateSnippetsList]);

  // Load snippet triggered externally (e.g. Ctrl+K Command Palette)
  useEffect(() => {
    if (!externalSnippet) return;
    setHtml(externalSnippet.html);
    setCss(externalSnippet.css);
    setJs(externalSnippet.js);
    setActiveSnippetId(externalSnippet.id);
    setSnippetName(externalSnippet.name);
    onConsumeExternalSnippet?.();
  }, [externalSnippet, onConsumeExternalSnippet]);

  // Listen to console messages posted by sandboxed preview iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const payload = event.data;
      if (!payload || typeof payload !== 'object' || payload.source !== 'tswebo-playground') {
        return;
      }
      const level =
        payload.level === 'error' || payload.level === 'warn' || payload.level === 'info'
          ? payload.level
          : 'log';
      const now = new Date();
      const timestamp = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setConsoleLogs((prev) => [
        ...prev.slice(-79),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          level,
          message: String(payload.message ?? ''),
          timestamp,
        },
      ]);
      if (level === 'error') {
        setConsoleOpen(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Initial mount compile
  useEffect(() => {
    runCounterRef.current += 1;
    setCompiledDoc(buildPlaygroundSrcDoc(html, css, js, runCounterRef.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-run with 320ms debounce & persist local draft
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({html, css, js}));
    } catch {
      // ignore quota errors
    }
    if (!autoRun) return;
    const timer = setTimeout(() => {
      runCounterRef.current += 1;
      setCompiledDoc(buildPlaygroundSrcDoc(html, css, js, runCounterRef.current));
    }, 320);
    return () => clearTimeout(timer);
  }, [html, css, js, autoRun, draftKey]);

  const runNow = useCallback(() => {
    setConsoleLogs([]);
    runCounterRef.current += 1;
    const {html: curHtml, css: curCss, js: curJs} = latestCodeRef.current;
    setCompiledDoc(buildPlaygroundSrcDoc(curHtml, curCss, curJs, runCounterRef.current));
  }, []);

  const flushPreviewImmediately = useCallback(
    (nextHtml: string, nextCss: string, nextJs: string) => {
      runCounterRef.current += 1;
      setCompiledDoc(buildPlaygroundSrcDoc(nextHtml, nextCss, nextJs, runCounterRef.current));
    },
    [],
  );

  // Smart Paste: auto-detects and splits full HTML documents into HTML / CSS / JS tabs
  const handleSmartPaste = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.readText !== 'function'
    ) {
      if (isMobileViewport) {
        mobileTextareaRef.current?.focus();
      } else {
        desktopEditorRef.current?.focus();
      }
      onNotify('info', t.pastePermissionHint);
      return;
    }

    try {
      const raw = await navigator.clipboard.readText();
      const pasted = raw.replace(/\r\n/g, '\n');
      if (!pasted.trim()) {
        if (isMobileViewport) {
          mobileTextareaRef.current?.focus();
        } else {
          desktopEditorRef.current?.focus();
        }
        onNotify('info', t.pastePermissionHint);
        return;
      }

      const splitResult = smartSplitHtmlDocument(pasted);
      if (splitResult.didSplitFullDocument) {
        setHtml(splitResult.html);
        setCss(splitResult.css);
        setJs(splitResult.js);
        setActiveTab('html');
        latestCodeRef.current = {
          html: splitResult.html,
          css: splitResult.css,
          js: splitResult.js,
        };
        setConsoleLogs([]);
        flushPreviewImmediately(splitResult.html, splitResult.css, splitResult.js);
        onNotify('success', t.smartPastedSplit);
        return;
      }

      let nextHtml = latestCodeRef.current.html;
      let nextCss = latestCodeRef.current.css;
      let nextJs = latestCodeRef.current.js;

      const applyInsertion = (current: string, defaultTemplate: string): string => {
        if (!current.trim() || current.trim() === defaultTemplate.trim()) {
          return pasted;
        }
        const sel = mobileSelectionRef.current;
        if (sel && sel.start >= 0 && sel.end >= sel.start && sel.end <= current.length) {
          return `${current.slice(0, sel.start)}${pasted}${current.slice(sel.end)}`;
        }
        return `${current.trimEnd()}\n${pasted}`;
      };

      const editor = !isMobileViewport ? desktopEditorRef.current : null;
      const model = editor?.getModel();

      if (editor && model) {
        const current = model.getValue();
        const defaultTpl =
          activeTab === 'html' ? DEFAULT_HTML : activeTab === 'css' ? DEFAULT_CSS : DEFAULT_JS;
        const shouldReplaceAll = !current.trim() || current.trim() === defaultTpl.trim();
        const targetRange = shouldReplaceAll
          ? model.getFullModelRange()
          : editor.getSelection() || model.getFullModelRange();

        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('tswebo-smart-paste', [
          {range: targetRange, text: pasted, forceMoveMarkers: true},
        ]);
        editor.pushUndoStop();

        const updatedVal = model.getValue();
        if (activeTab === 'html') {
          nextHtml = updatedVal;
          setHtml(updatedVal);
        } else if (activeTab === 'css') {
          nextCss = updatedVal;
          setCss(updatedVal);
        } else {
          nextJs = updatedVal;
          setJs(updatedVal);
        }
      } else {
        if (activeTab === 'html') {
          nextHtml = applyInsertion(nextHtml, DEFAULT_HTML);
          setHtml(nextHtml);
        } else if (activeTab === 'css') {
          nextCss = applyInsertion(nextCss, DEFAULT_CSS);
          setCss(nextCss);
        } else {
          nextJs = applyInsertion(nextJs, DEFAULT_JS);
          setJs(nextJs);
        }
      }

      latestCodeRef.current = {html: nextHtml, css: nextCss, js: nextJs};
      setConsoleLogs([]);
      flushPreviewImmediately(nextHtml, nextCss, nextJs);
      onNotify('success', t.pastedAndUpdated);
    } catch {
      if (isMobileViewport) {
        mobileTextareaRef.current?.focus();
      } else {
        desktopEditorRef.current?.focus();
      }
      onNotify('info', t.pastePermissionHint);
    }
  }, [
    activeTab,
    flushPreviewImmediately,
    isMobileViewport,
    onNotify,
    t.pastePermissionHint,
    t.pastedAndUpdated,
    t.smartPastedSplit,
  ]);

  const handleReset = useCallback(() => {
    setConsoleLogs([]);
    setHtml(DEFAULT_HTML);
    setCss(DEFAULT_CSS);
    setJs(DEFAULT_JS);
    setActiveSnippetId(null);
    setSnippetName('');
    runCounterRef.current += 1;
    setCompiledDoc(
      buildPlaygroundSrcDoc(DEFAULT_HTML, DEFAULT_CSS, DEFAULT_JS, runCounterRef.current),
    );
  }, []);

  const handleFormat = useCallback(() => {
    if (activeTab === 'html') {
      setHtml((prev) => formatSimpleHtml(prev));
    } else if (activeTab === 'css') {
      setCss((prev) => formatSimpleCssOrJs(prev));
    } else {
      setJs((prev) => formatSimpleCssOrJs(prev));
    }
    onNotify('info', `${t.formatCode}: ${activeTab.toUpperCase()}`);
  }, [activeTab, onNotify, t.formatCode]);

  const handleDownloadHtml = () => {
    const hasFullHtml = /<html[\s>]/i.test(html) || /<!doctype/i.test(html);
    const content = hasFullHtml
      ? html
      : `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${snippetName.trim() || 'TS Webo Project'}</title>
  <style>\n${css}\n  </style>
</head>
<body>
${html}
  <script>\n${js}\n  </script>
</body>
</html>`;
    const blob = new Blob([content], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(snippetName.trim() || 'ts-webo-project').toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveSnippet = useCallback(
    async (updateExisting = false) => {
      const targetId = updateExisting && activeSnippetId ? activeSnippetId : null;
      const existing = targetId ? snippets.find((s) => s.id === targetId) : null;
      const title =
        snippetName.trim() || existing?.name || `Project ${snippets.length + 1}`;
      const nowIso = new Date().toISOString();

      setSavingSnippet(true);
      try {
        if (targetId && existing) {
          let updated: CodeSnippet = {
            ...existing,
            name: title,
            html,
            css,
            js,
            updatedAt: nowIso,
          };

          if (isSupabaseConfigured && userId) {
            const {data, error} = await supabase
              .from('code_snippets')
              .update({name: title, html, css, js, updated_at: nowIso})
              .eq('id', targetId)
              .eq('user_id', userId)
              .select('id, name, html, css, js, updated_at')
              .maybeSingle();
            if (!error && data) {
              updated = {
                id: String(data.id),
                name: String(data.name),
                html: String(data.html ?? ''),
                css: String(data.css ?? ''),
                js: String(data.js ?? ''),
                updatedAt: String(data.updated_at || nowIso),
              };
            }
          }

          const next = [updated, ...snippets.filter((s) => s.id !== updated.id)];
          updateSnippetsList(next);
          onNotify('success', `${t.updateSnippet}: ${title}`);
        } else {
          let created: CodeSnippet = {
            id: `${Date.now()}`,
            name: title,
            html,
            css,
            js,
            updatedAt: nowIso,
          };

          if (isSupabaseConfigured && userId) {
            const {data, error} = await supabase
              .from('code_snippets')
              .insert({
                user_id: userId,
                name: title,
                html,
                css,
                js,
                updated_at: nowIso,
              })
              .select('id, name, html, css, js, updated_at')
              .maybeSingle();
            if (!error && data) {
              created = {
                id: String(data.id),
                name: String(data.name),
                html: String(data.html ?? ''),
                css: String(data.css ?? ''),
                js: String(data.js ?? ''),
                updatedAt: String(data.updated_at || nowIso),
              };
            }
          }

          const next = [created, ...snippets];
          updateSnippetsList(next);
          setActiveSnippetId(created.id);
          setSnippetName(created.name);
          onNotify('success', `${t.saveSnippet}: ${title}`);
        }
      } catch {
        onNotify('error', 'Failed to save snippet.');
      } finally {
        setSavingSnippet(false);
      }
    },
    [
      activeSnippetId,
      css,
      html,
      js,
      onNotify,
      snippetName,
      snippets,
      t.saveSnippet,
      t.updateSnippet,
      updateSnippetsList,
      userId,
    ],
  );

  const handleQuickSaveAction = () => {
    if (activeSnippetId) {
      void handleSaveSnippet(true);
      return;
    }
    if (snippetName.trim()) {
      void handleSaveSnippet(false);
      return;
    }
    setShowSnippetsDrawer(true);
    setTimeout(() => snippetInputRef.current?.focus(), 140);
  };

  const handleLoadSnippet = (item: CodeSnippet) => {
    setConsoleLogs([]);
    setHtml(item.html);
    setCss(item.css);
    setJs(item.js);
    setActiveSnippetId(item.id);
    setSnippetName(item.name);
    setShowSnippetsDrawer(false);
    runCounterRef.current += 1;
    setCompiledDoc(
      buildPlaygroundSrcDoc(item.html, item.css, item.js, runCounterRef.current),
    );
    onNotify('info', item.name);
  };

  const handleLoadTemplate = (tpl: StarterTemplate) => {
    setConsoleLogs([]);
    setHtml(tpl.html);
    setCss(tpl.css);
    setJs(tpl.js);
    setActiveSnippetId(null);
    setSnippetName('');
    setShowSnippetsDrawer(false);
    runCounterRef.current += 1;
    setCompiledDoc(
      buildPlaygroundSrcDoc(tpl.html, tpl.css, tpl.js, runCounterRef.current),
    );
    onNotify('info', t[tpl.key]);
  };

  const handleDeleteSnippet = async (id: string) => {
    const next = snippets.filter((s) => s.id !== id);
    updateSnippetsList(next);
    if (activeSnippetId === id) {
      setActiveSnippetId(null);
    }
    if (isSupabaseConfigured && userId) {
      await supabase.from('code_snippets').delete().eq('id', id).eq('user_id', userId);
    }
  };

  // Keyboard shortcuts: Ctrl/Cmd+Enter to Run, Ctrl/Cmd+S to Save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runNow();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSaveSnippet(Boolean(activeSnippetId));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [runNow, handleSaveSnippet, activeSnippetId]);

  const handleBeforeMount: BeforeMount = useCallback((monaco) => {
    monaco.editor.defineTheme('tswebo-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        {token: 'comment', foreground: '6B7280', fontStyle: 'italic'},
        {token: 'keyword', foreground: 'F5D900', fontStyle: 'bold'},
        {token: 'tag', foreground: 'FDE68A'},
        {token: 'attribute.name', foreground: '38BDF8'},
        {token: 'attribute.value', foreground: '4ADE80'},
        {token: 'string', foreground: '4ADE80'},
        {token: 'number', foreground: 'FBBF24'},
      ],
      colors: {
        'editor.background': '#0B0E16',
        'editor.foreground': '#F8FAFC',
        'editor.lineHighlightBackground': '#141926',
        'editorLineNumber.foreground': '#64748B',
        'editorLineNumber.activeForeground': '#F5D900',
        'editor.selectionBackground': '#F5D90033',
        'editorCursor.foreground': '#F5D900',
        'editorGutter.background': '#0B0E16',
      },
    });

    monaco.editor.defineTheme('tswebo-light', {
      base: 'vs',
      inherit: true,
      rules: [
        {token: 'comment', foreground: '64748B', fontStyle: 'italic'},
        {token: 'keyword', foreground: '9A7B00', fontStyle: 'bold'},
        {token: 'tag', foreground: '0F172A'},
        {token: 'attribute.name', foreground: '0284C7'},
        {token: 'string', foreground: '15803D'},
      ],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#171717',
        'editor.lineHighlightBackground': '#F7F7F9',
        'editorLineNumber.foreground': '#94A3B8',
        'editorLineNumber.activeForeground': '#B89B00',
        'editor.selectionBackground': '#E6C2002E',
        'editorCursor.foreground': '#B89B00',
      },
    });
  }, []);

  const activeValue = useMemo(() => {
    if (activeTab === 'html') return html;
    if (activeTab === 'css') return css;
    return js;
  }, [activeTab, html, css, js]);

  const activeLineCount = useMemo(
    () => (activeValue ? Math.max(1, activeValue.split('\n').length) : 1),
    [activeValue],
  );

  const activeLang = activeTab === 'js' ? 'javascript' : activeTab;
  const errorCount = useMemo(
    () => consoleLogs.filter((entry) => entry.level === 'error').length,
    [consoleLogs],
  );

  const handleEditorChange = (val: string | undefined) => {
    const next = val ?? '';
    if (activeTab === 'html') setHtml(next);
    else if (activeTab === 'css') setCss(next);
    else setJs(next);
  };

  const handleMobileTextareaPaste = () => {
    setTimeout(() => {
      const el = mobileTextareaRef.current;
      if (!el) return;
      const nextVal = el.value;
      const nextHtml = activeTab === 'html' ? nextVal : latestCodeRef.current.html;
      const nextCss = activeTab === 'css' ? nextVal : latestCodeRef.current.css;
      const nextJs = activeTab === 'js' ? nextVal : latestCodeRef.current.js;
      if (autoRun) {
        flushPreviewImmediately(nextHtml, nextCss, nextJs);
      }
    }, 16);
  };

  const handleMobileTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${target.value.slice(0, start)}  ${target.value.slice(end)}`;
      handleEditorChange(next);
      requestAnimationFrame(() => {
        if (mobileTextareaRef.current) {
          mobileTextareaRef.current.selectionStart = start + 2;
          mobileTextareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const showPreviewPane = layoutMode !== 'code';
  const showEditorPane = layoutMode !== 'preview';

  const previewHeightClass = isFullscreen
    ? layoutMode === 'stacked'
      ? 'h-[45dvh] min-h-[220px]'
      : 'h-full min-h-[260px]'
    : layoutMode === 'stacked'
      ? isMobileViewport && isKeyboardOpen
        ? 'h-[28dvh] min-h-[180px]'
        : 'h-[46dvh] min-h-[300px] sm:h-[430px] md:h-[460px]'
      : layoutMode === 'preview'
        ? 'h-[66dvh] min-h-[340px] md:h-[calc(100vh-15rem)] md:min-h-[480px]'
        : 'h-[44dvh] min-h-[280px] md:h-[calc(100vh-15.5rem)] md:min-h-[480px]';

  const editorHeightClass = isFullscreen
    ? layoutMode === 'stacked'
      ? 'flex-1 min-h-[220px]'
      : 'h-full min-h-[260px]'
    : layoutMode === 'stacked'
      ? isMobileViewport && isKeyboardOpen
        ? 'h-[calc(100dvh-14rem)] min-h-[220px]'
        : 'h-[360px] sm:h-[380px] md:h-[410px]'
      : layoutMode === 'code'
        ? 'h-[64dvh] min-h-[340px] md:h-[calc(100vh-15rem)] md:min-h-[480px]'
        : 'h-[44dvh] min-h-[280px] md:h-[calc(100vh-15.5rem)] md:min-h-[480px]';

  const gridContainerClass =
    layoutMode === 'split'
      ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch min-w-0'
      : 'flex flex-col gap-3.5 min-w-0';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 h-[100dvh] bg-[#FFFFFF] dark:bg-[#07090F] p-2.5 sm:p-4 flex flex-col gap-2.5 overflow-y-auto'
          : 'space-y-3 min-w-0 max-w-full overflow-x-hidden'
      }
    >
      {/* Header (hidden in fullscreen or while mobile keyboard is active) */}
      {!isFullscreen && !(isMobileViewport && isKeyboardOpen) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-extrabold text-[#171717] dark:text-white tracking-tight truncate">
              {t.playgroundTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#777777] dark:text-[#A3A3A3] mt-0.5 truncate">
              {t.playgroundSubtitle}
            </p>
          </div>
          <span className="hidden xl:inline-flex items-center gap-2 rounded-full border border-black/[0.08] dark:border-white/[0.14] bg-white/75 dark:bg-white/[0.04] backdrop-blur-xl px-3.5 py-1.5 font-mono text-[11px] text-[#5C5C66] dark:text-[#A4A4B0] shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
            <Sparkles className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
            {t.shortcutsHint}
          </span>
        </div>
      )}

      {/* Glow iOS Liquid Glass Studio Action Bar */}
      <div className="studio-liquid-glass relative rounded-[22px] p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-black/10 dark:via-white/30 to-transparent"
        />

        {/* Start: Run + Auto-Run + Smart Paste + Save + Saved Projects + Export */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={runNow}
            className="ios-liquid-glass-gold-cta ext-btn-sheen min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-[#090909] whitespace-nowrap cursor-pointer"
          >
            <Play className="relative z-10 h-3.5 w-3.5 fill-current" />
            <span className="relative z-10">{t.runCode}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRun((v) => !v)}
            aria-pressed={autoRun}
            title={t.autoRunLabel}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
              autoRun
                ? 'border-[#E6C200]/65 dark:border-[#F5D900]/45 bg-[#E6C200]/16 dark:bg-[#F5D900]/14 text-[#171717] dark:text-[#F5D900] shadow-[0_0_18px_-6px_rgba(245,217,0,0.38)]'
                : 'border-black/10 dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.04] text-[#5C5C66] dark:text-[#A4A4B0]'
            }`}
          >
            <Zap className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{t.autoRunLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSmartPaste()}
            title={t.smartPasteLabel}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/[0.14] bg-black/[0.04] dark:bg-white/[0.06] hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 px-3 py-1.5 text-xs font-bold text-[#171717] dark:text-white active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            <span>{t.smartPasteLabel}</span>
          </button>

          <button
            type="button"
            disabled={savingSnippet}
            onClick={handleQuickSaveAction}
            title={`${t.saveProjectBtn} (Ctrl+S)`}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/[0.14] bg-black/[0.04] dark:bg-white/[0.06] hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 px-3 py-1.5 text-xs font-bold text-[#171717] dark:text-white active:scale-95 transition-all whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            <span className="hidden sm:inline">{t.saveProjectBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSnippetsDrawer((v) => !v)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
              showSnippetsDrawer
                ? 'border-[#E6C200]/60 dark:border-[#F5D900]/50 bg-[#E6C200]/16 dark:bg-[#F5D900]/15 text-[#171717] dark:text-[#F5D900]'
                : 'border-black/10 dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] text-[#171717] dark:text-[#E5E5E5] hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/40'
            }`}
          >
            <FolderCode className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            <span>
              {t.snippets} ({snippets.length})
            </span>
          </button>
        </div>

        {/* End: Desktop Stacked/Split Layout Switcher + Export + Reset */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 rounded-xl bg-black/[0.05] dark:bg-black/50 border border-black/[0.08] dark:border-white/[0.1] p-0.5">
            {(
              [
                {id: 'stacked', label: t.layoutStacked, Icon: Rows2, desktopOnly: false},
                {id: 'split', label: t.splitView, Icon: Columns2, desktopOnly: true},
                {id: 'preview', label: t.previewView, Icon: Eye, desktopOnly: false},
                {id: 'code', label: t.codeView, Icon: Code2, desktopOnly: false},
              ] as const
            ).map(({id, label, Icon, desktopOnly}) => {
              const active = layoutMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayoutMode(id)}
                  className={`${
                    desktopOnly ? 'hidden md:inline-flex' : 'inline-flex'
                  } min-h-[34px] items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E6C200]/22 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/40 dark:border-[#F5D900]/35'
                      : 'border border-transparent text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-0.5 rounded-xl bg-black/[0.05] dark:bg-black/50 border border-black/[0.08] dark:border-white/[0.1] p-0.5">
            <button
              type="button"
              onClick={handleDownloadHtml}
              title={t.downloadHtml}
              aria-label={t.downloadHtml}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-[11px] font-bold text-[#171717] dark:text-[#E5E5E5] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] active:scale-95 transition-all cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
              <span className="hidden lg:inline">{t.downloadHtml}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              title={t.resetCode}
              aria-label={t.resetCode}
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] active:scale-90 transition-all cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Saved Projects & Starter Templates Drawer */}
      <AnimatePresence>
        {showSnippetsDrawer && (
          <motion.div
            initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: -8}}
            animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0}}
            exit={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: -8}}
            transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
            className="studio-liquid-glass rounded-[22px] p-4 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderCode className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
                <h2 className="text-sm font-bold text-[#171717] dark:text-white">
                  {t.snippets}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSnippetsDrawer(false)}
                className="ds-icon-btn h-10 w-10 rounded-xl"
                aria-label={t.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={snippetInputRef}
                type="text"
                value={snippetName}
                onChange={(e) => setSnippetName(e.target.value)}
                placeholder={t.snippetNamePlaceholder}
                className="ds-input flex-1 min-w-[200px] min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm"
              />
              {activeSnippetId && (
                <button
                  type="button"
                  disabled={savingSnippet}
                  onClick={() => void handleSaveSnippet(true)}
                  className="liquid-btn liquid-btn-tint min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{t.updateSnippet}</span>
                </button>
              )}
              <button
                type="button"
                disabled={savingSnippet}
                onClick={() => void handleSaveSnippet(false)}
                className="ios-liquid-glass-gold-cta min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-[#090909] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>{t.saveSnippet}</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#777777] dark:text-[#A3A3A3]">
                {t.starterTemplates}
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplate(tpl)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.04] dark:bg-white/[0.05] px-3 py-2 text-xs font-semibold text-[#171717] dark:text-[#E5E5E5] hover:border-[#E6C200] dark:hover:border-[#F5D900] hover:text-[#B89B00] dark:hover:text-[#F5D900] transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                    <span>{t[tpl.key]}</span>
                  </button>
                ))}
              </div>
            </div>

            {snippets.length === 0 ? (
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3]">{t.noSnippets}</p>
            ) : (
              <div className="ios-scroll-area grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pe-1">
                {snippets.map((item) => {
                  const isActive = activeSnippetId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                        isActive
                          ? 'border-[#E6C200] dark:border-[#F5D900]/60 bg-[#E6C200]/12 dark:bg-[#F5D900]/12'
                          : 'border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.04]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadSnippet(item)}
                        className="flex-1 min-h-[36px] text-start min-w-0 cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[#171717] dark:text-white hover:text-[#B89B00] dark:hover:text-[#F5D900] truncate">
                          {item.name}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSnippet(item.id)}
                        aria-label={t.deleteSnippet}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#777777] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Stacked / Split Studio Workspace: Top Live Preview + Bottom Code Editor */}
      <div className={gridContainerClass}>
        {/* Top Live Preview Stage (or Right Pane in Split) */}
        {showPreviewPane && (
          <div className={layoutMode === 'split' ? 'md:order-2 min-w-0' : 'min-w-0'}>
            <PreviewStage
              compiledDoc={compiledDoc}
              devicePreset={devicePreset}
              orientation={orientation}
              zoom={zoom}
              isFullscreen={isFullscreen}
              heightClass={previewHeightClass}
              t={t}
              onChangeDevice={setDevicePreset}
              onToggleOrientation={() =>
                setOrientation((prev) => (prev === 'portrait' ? 'landscape' : 'portrait'))
              }
              onChangeZoom={setZoom}
              onReload={runNow}
              onToggleFullscreen={() => setIsFullscreen((v) => !v)}
            />
          </div>
        )}

        {/* Bottom Code Editor Card (Glow iOS Liquid Glass + macOS Studio Header) */}
        {showEditorPane && (
          <section
            dir="ltr"
            className={`studio-liquid-glass relative rounded-[24px] overflow-hidden flex flex-col min-w-0 ${
              layoutMode === 'split' ? 'md:order-1' : ''
            } ${editorHeightClass}`}
          >
            {/* Top Specular Highlight Rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-black/15 dark:via-white/35 to-transparent z-10"
            />

            {/* Studio Editor Header Bar: macOS Dots + HTML/CSS/JS Tabs + Smart Paste & Format */}
            <div className="studio-liquid-subbar px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                </div>

                {/* Segmented Liquid Glass Language Tabs */}
                <div className="flex items-center gap-0.5 rounded-xl bg-black/[0.06] dark:bg-black/50 border border-black/[0.08] dark:border-white/[0.1] p-0.5">
                  {(['html', 'css', 'js'] as EditorTab[]).map((tab) => {
                    const active = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`relative min-h-[34px] px-3 py-1 rounded-lg font-mono text-xs font-extrabold uppercase tracking-wide transition-colors active:scale-95 cursor-pointer ${
                          active
                            ? 'text-[#090909]'
                            : 'text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#171717] dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="playgroundLangPill"
                            transition={{type: 'spring', stiffness: 420, damping: 32}}
                            className="absolute inset-0 rounded-lg bg-[#E6C200] dark:bg-[#F5D900] shadow-[0_2px_10px_rgba(245,217,0,0.35)]"
                          />
                        )}
                        <span className="relative z-10">{tab}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-[#5C5C66] dark:text-white/50 truncate">
                  <span className="truncate">
                    {activeTab === 'js'
                      ? 'script.js'
                      : activeTab === 'css'
                        ? 'styles.css'
                        : 'index.html'}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">{activeLineCount}L</span>
                  {activeSnippetId && snippetName && (
                    <span className="truncate max-w-[140px] text-[#B89B00] dark:text-[#F5D900] font-semibold">
                      · {snippetName}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleSmartPaste()}
                  title={t.smartPasteLabel}
                  className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.06] hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 px-2.5 py-1 text-[11px] font-bold text-[#171717] dark:text-white active:scale-95 transition-all cursor-pointer"
                >
                  <ClipboardPaste className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                  <span>{t.smartPasteLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={handleFormat}
                  title={t.formatCode}
                  aria-label={t.formatCode}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl border border-black/[0.08] dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.06] text-[#B89B00] dark:text-[#F5D900] hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 active:scale-90 transition-all cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Code Editing Canvas (Line-Numbered Mobile Editor / Monaco Studio on Desktop) */}
            <div
              className="flex-1 min-h-0 flex flex-col bg-white/85 dark:bg-[#0B0E16]/90"
              onClick={() => {
                if (!isMobileViewport) {
                  desktopEditorRef.current?.focus();
                }
              }}
            >
              {isMobileViewport ? (
                <MobileCodeEditor
                  value={activeValue}
                  label={activeTab}
                  placeholder={t.codeContentPlaceholder}
                  textareaRef={mobileTextareaRef}
                  onChange={handleEditorChange}
                  onPaste={handleMobileTextareaPaste}
                  onKeyDown={handleMobileTextareaKeyDown}
                  onSelectionChange={(sel) => {
                    mobileSelectionRef.current = sel;
                  }}
                />
              ) : (
                <Editor
                  height="100%"
                  language={activeLang}
                  value={activeValue}
                  onChange={handleEditorChange}
                  beforeMount={handleBeforeMount}
                  onMount={(editor) => {
                    desktopEditorRef.current = editor;
                    editor.updateOptions({
                      readOnly: false,
                      domReadOnly: false,
                    });

                    editor.addAction({
                      id: 'tswebo-context-paste',
                      label: t.desktopPasteCode,
                      contextMenuGroupId: '9_cutcopypaste',
                      contextMenuOrder: 3.5,
                      run: async (ed) => {
                        try {
                          if (!navigator.clipboard?.readText) {
                            onNotify('info', t.pastePermissionHint);
                            return;
                          }
                          const raw = await navigator.clipboard.readText();
                          const pasted = raw.replace(/\r\n/g, '\n');
                          if (!pasted) return;
                          const split = smartSplitHtmlDocument(pasted);
                          if (split.didSplitFullDocument) {
                            setHtml(split.html);
                            setCss(split.css);
                            setJs(split.js);
                            setActiveTab('html');
                            latestCodeRef.current = {
                              html: split.html,
                              css: split.css,
                              js: split.js,
                            };
                            if (autoRunRef.current) {
                              flushPreviewImmediately(split.html, split.css, split.js);
                            }
                            onNotify('success', t.smartPastedSplit);
                            return;
                          }
                          const model = ed.getModel();
                          if (!model) return;
                          const selection = ed.getSelection() || model.getFullModelRange();
                          ed.pushUndoStop();
                          ed.executeEdits('tswebo-context-paste', [
                            {range: selection, text: pasted, forceMoveMarkers: true},
                          ]);
                          ed.pushUndoStop();
                          const committed = model.getValue();
                          const curTab = activeTabRef.current;
                          const nextHtml =
                            curTab === 'html' ? committed : latestCodeRef.current.html;
                          const nextCss =
                            curTab === 'css' ? committed : latestCodeRef.current.css;
                          const nextJs =
                            curTab === 'js' ? committed : latestCodeRef.current.js;
                          if (curTab === 'html') setHtml(committed);
                          else if (curTab === 'css') setCss(committed);
                          else setJs(committed);
                          latestCodeRef.current = {html: nextHtml, css: nextCss, js: nextJs};
                          if (autoRunRef.current) {
                            flushPreviewImmediately(nextHtml, nextCss, nextJs);
                          }
                        } catch {
                          onNotify('info', t.pastePermissionHint);
                        }
                      },
                    });

                    editor.onDidPaste(() => {
                      const committed = editor.getValue();
                      const curTab = activeTabRef.current;
                      const nextHtml =
                        curTab === 'html' ? committed : latestCodeRef.current.html;
                      const nextCss =
                        curTab === 'css' ? committed : latestCodeRef.current.css;
                      const nextJs =
                        curTab === 'js' ? committed : latestCodeRef.current.js;

                      if (curTab === 'html') setHtml(committed);
                      else if (curTab === 'css') setCss(committed);
                      else setJs(committed);

                      latestCodeRef.current = {html: nextHtml, css: nextCss, js: nextJs};
                      if (autoRunRef.current) {
                        flushPreviewImmediately(nextHtml, nextCss, nextJs);
                      }
                    });
                  }}
                  theme={theme === 'dark' ? 'tswebo-dark' : 'tswebo-light'}
                  loading={
                    <div className="h-full w-full p-5 space-y-3 bg-white dark:bg-[#0B0E16]">
                      <div className="h-4 w-1/3 rounded bg-black/5 dark:bg-white/5 animate-pulse" />
                      <div className="h-4 w-2/3 rounded bg-black/5 dark:bg-white/5 animate-pulse" />
                      <div className="h-4 w-1/2 rounded bg-black/5 dark:bg-white/5 animate-pulse" />
                    </div>
                  }
                  options={{
                    minimap: {enabled: false},
                    fontSize: 15,
                    lineHeight: 24,
                    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                    lineNumbers: 'on',
                    readOnly: false,
                    domReadOnly: false,
                    contextmenu: true,
                    dragAndDrop: true,
                    tabSize: 2,
                    insertSpaces: true,
                    smoothScrolling: true,
                    wordWrap: 'on',
                    automaticLayout: true,
                    autoClosingBrackets: 'always',
                    autoClosingQuotes: 'always',
                    suggestOnTriggerCharacters: true,
                    scrollBeyondLastLine: false,
                    padding: {top: 14, bottom: 14},
                  }}
                />
              )}
            </div>
          </section>
        )}
      </div>

      {/* Collapsible Live Console Drawer (Glow iOS Liquid Glass) */}
      <div className="studio-liquid-glass rounded-[22px] overflow-hidden shrink-0">
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-black/[0.08] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setConsoleOpen((v) => !v)}
            className="min-h-[36px] flex items-center gap-2 text-xs font-bold text-[#171717] dark:text-white cursor-pointer"
          >
            <Terminal className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
            <span>{t.consoleTitle}</span>
            <span className="rounded-full bg-black/[0.05] dark:bg-black/45 border border-black/10 dark:border-white/12 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#777777] dark:text-[#A3A3A3]">
              {consoleLogs.length}
            </span>
            {errorCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-red-600 dark:text-red-400">
                <AlertCircle className="h-3 w-3" />
                {errorCount}
              </span>
            )}
            {consoleOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-[#777777] dark:text-[#A3A3A3]" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5 text-[#777777] dark:text-[#A3A3A3]" />
            )}
          </button>

          {consoleLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setConsoleLogs([])}
              className="min-h-[36px] rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#777777] dark:text-[#A3A3A3] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              {t.clearConsole}
            </button>
          )}
        </div>

        <AnimatePresence initial={false}>
          {consoleOpen && (
            <motion.div
              initial={prefersReducedMotion ? {opacity: 0} : {height: 0, opacity: 0}}
              animate={{height: 'auto', opacity: 1}}
              exit={prefersReducedMotion ? {opacity: 0} : {height: 0, opacity: 0}}
              transition={{duration: 0.16}}
              className="overflow-hidden"
            >
              <div
                dir="ltr"
                className="ios-scroll-area max-h-44 overflow-y-auto p-2.5 space-y-1 bg-white/85 dark:bg-[#090C12]/90 font-mono text-xs"
              >
                {consoleLogs.length === 0 ? (
                  <p className="py-4 text-center text-[#777777] dark:text-[#A3A3A3]">
                    {t.noConsoleLogs}
                  </p>
                ) : (
                  consoleLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 ${
                        entry.level === 'error'
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                          : entry.level === 'warn'
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : entry.level === 'info'
                              ? 'bg-[#E6C200]/14 dark:bg-[#F5D900]/14 text-[#171717] dark:text-[#F5D900]'
                              : 'text-[#171717] dark:text-[#E5E5E5]'
                      }`}
                    >
                      <span className="text-[10px] text-[#777777] dark:text-[#A3A3A3] shrink-0 pt-0.5 tabular-nums">
                        {entry.timestamp}
                      </span>
                      {entry.level === 'error' && (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      )}
                      {entry.level === 'warn' && (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      )}
                      {entry.level === 'info' && (
                        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      )}
                      <pre className="whitespace-pre-wrap break-words flex-1 leading-relaxed">
                        {entry.message}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
