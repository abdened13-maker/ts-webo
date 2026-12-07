import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Editor, {type BeforeMount, type OnMount} from '@monaco-editor/react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  Download,
  BookmarkPlus,
  FolderCode,
  Trash2,
  Code2,
  Eye,
  Columns2,
  Terminal,
  Sparkles,
  Wand2,
  Smartphone,
  Monitor,
  ChevronDown,
  ChevronUp,
  Save,
  X,
  AlertCircle,
  AlertTriangle,
  Info,
  Zap,
  ClipboardPaste,
} from 'lucide-react';
import type {CodeSnippet, ThemeMode} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {isSupabaseConfigured, supabase} from '../../lib/supabase';

const DEFAULT_HTML = `<main class="studio-card">
  <span class="badge">TS WEBO · HIGHFIELD LAB</span>
  <h1>Build &amp; Preview Live</h1>
  <p>Edit HTML, CSS, and JS in real time or inspect logs in the console drawer below.</p>
  <button id="counterBtn" type="button">Clicked 0 times</button>
</main>`;

const DEFAULT_CSS = `:root {
  color-scheme: dark;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  padding: 1.5rem;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at top right, rgba(245, 217, 0, 0.14), transparent 48%),
    #090909;
  color: #ffffff;
  font-family: system-ui, -apple-system, sans-serif;
}

.studio-card {
  width: min(100%, 420px);
  padding: 2rem;
  border-radius: 1.5rem;
  border: 1px solid rgba(245, 217, 0, 0.35);
  background: #171717;
  box-shadow: 0 24px 48px -18px rgba(0, 0, 0, 0.6);
  text-align: center;
}

.badge {
  display: inline-block;
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #f5d900;
  background: rgba(245, 217, 0, 0.14);
  border: 1px solid rgba(245, 217, 0, 0.35);
}

h1 {
  margin: 1rem 0 0.5rem;
  font-size: 1.5rem;
}

p {
  margin: 0;
  color: #a3a3a3;
  font-size: 0.92rem;
  line-height: 1.6;
}

button {
  margin-top: 1.25rem;
  padding: 0.75rem 1.4rem;
  border: 0;
  border-radius: 0.875rem;
  background: #f5d900;
  color: #090909;
  font-weight: 700;
  cursor: pointer;
  transition: transform 150ms ease, box-shadow 150ms ease;
}

button:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 24px -8px rgba(245, 217, 0, 0.45);
}`;

const DEFAULT_JS = `let count = 0;
const btn = document.getElementById('counterBtn');

console.log('Highfield Playground ready');

btn?.addEventListener('click', () => {
  count += 1;
  btn.textContent = \`Clicked \${count} times\`;
  console.log('Button clicked:', { count });
});`;

interface StarterTemplate {
  id: string;
  key: 'templateGlassCard' | 'templateCounter' | 'templateTodo';
  html: string;
  css: string;
  js: string;
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'glass-card',
    key: 'templateGlassCard',
    html: `<section class="profile-glass">
  <div class="avatar">TW</div>
  <h2>Highfield UI Card</h2>
  <p class="role">Frontend Developer · TS Webo</p>
  <div class="stats">
    <div><strong>24</strong><span>Labs</span></div>
    <div><strong>98%</strong><span>Score</span></div>
    <div><strong>JS</strong><span>Track</span></div>
  </div>
  <button id="glowToggle" type="button">Toggle Accent Glow</button>
</section>`,
    css: `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  padding: 1.5rem;
  display: grid;
  place-items: center;
  background: #090909;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}
.profile-glass {
  width: min(100%, 360px);
  padding: 1.75rem;
  border-radius: 1.5rem;
  background: #171717;
  border: 1px solid rgba(255, 255, 255, 0.12);
  text-align: center;
  transition: box-shadow 220ms ease, border-color 220ms ease;
}
.profile-glass.glow {
  border-color: rgba(245, 217, 0, 0.75);
  box-shadow: 0 0 36px -6px rgba(245, 217, 0, 0.4);
}
.avatar {
  width: 60px;
  height: 60px;
  margin: 0 auto 1rem;
  border-radius: 1rem;
  display: grid;
  place-items: center;
  font-weight: 800;
  background: #f5d900;
  color: #090909;
}
.role { color: #a3a3a3; font-size: 0.875rem; margin-top: 0.25rem; }
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin: 1.25rem 0;
  padding: 0.75rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.04);
}
.stats strong { display: block; color: #f5d900; }
.stats span { font-size: 0.75rem; color: #a3a3a3; }
button {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 0;
  border-radius: 0.875rem;
  background: #f5d900;
  color: #090909;
  font-weight: 700;
  cursor: pointer;
}`,
    js: `const card = document.querySelector('.profile-glass');
const btn = document.getElementById('glowToggle');
btn?.addEventListener('click', () => {
  const active = card?.classList.toggle('glow');
  console.log('Glow state:', active);
});`,
  },
  {
    id: 'interactive-counter',
    key: 'templateCounter',
    html: `<div class="counter-box">
  <span class="label">STATE COUNTER</span>
  <div id="value" class="value">0</div>
  <div class="actions">
    <button id="decBtn" type="button">-1</button>
    <button id="resetBtn" type="button" class="muted">Reset</button>
    <button id="incBtn" type="button">+1</button>
  </div>
</div>`,
    css: `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  padding: 1.5rem;
  display: grid;
  place-items: center;
  background: #090909;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}
.counter-box {
  width: min(100%, 340px);
  padding: 2rem;
  border-radius: 1.5rem;
  background: #171717;
  border: 1px solid rgba(245, 217, 0, 0.3);
  text-align: center;
}
.label {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #a3a3a3;
}
.value {
  font-size: 4rem;
  font-weight: 800;
  margin: 0.75rem 0 1.25rem;
  color: #f5d900;
  font-variant-numeric: tabular-nums;
}
.actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}
button {
  padding: 0.7rem;
  border: 0;
  border-radius: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  background: #f5d900;
  color: #090909;
}
button.muted {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}`,
    js: `let count = 0;
const el = document.getElementById('value');
const render = () => {
  if (el) el.textContent = String(count);
};
document.getElementById('incBtn')?.addEventListener('click', () => {
  count += 1;
  render();
  console.log('Incremented ->', count);
});
document.getElementById('decBtn')?.addEventListener('click', () => {
  count -= 1;
  render();
  console.log('Decremented ->', count);
});
document.getElementById('resetBtn')?.addEventListener('click', () => {
  count = 0;
  render();
  console.info('Counter reset');
});`,
  },
  {
    id: 'dom-todo',
    key: 'templateTodo',
    html: `<main class="todo-app">
  <h2>DOM Task Board</h2>
  <form id="todoForm">
    <input id="todoInput" type="text" placeholder="Add a web dev task..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="todoList"></ul>
</main>`,
    css: `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  padding: 1.5rem;
  display: grid;
  place-items: center;
  background: #090909;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}
.todo-app {
  width: min(100%, 400px);
  padding: 1.5rem;
  border-radius: 1.5rem;
  background: #171717;
  border: 1px solid rgba(245, 217, 0, 0.3);
}
h2 { margin: 0 0 1rem; font-size: 1.2rem; }
form { display: flex; gap: 0.5rem; }
input {
  flex: 1;
  min-width: 0;
  padding: 0.65rem 0.85rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: #090909;
  color: #ffffff;
}
button {
  padding: 0.65rem 1rem;
  border: 0;
  border-radius: 0.75rem;
  background: #f5d900;
  color: #090909;
  font-weight: 700;
  cursor: pointer;
}
ul {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: grid;
  gap: 0.5rem;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.65rem 0.85rem;
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.04);
  font-size: 0.9rem;
}
li.done span {
  text-decoration: line-through;
  color: #777777;
}`,
    js: `const form = document.getElementById('todoForm');
const input = document.getElementById('todoInput');
const list = document.getElementById('todoList');

const addTask = (text) => {
  const li = document.createElement('li');
  const label = document.createElement('span');
  label.textContent = text;
  label.style.cursor = 'pointer';
  label.addEventListener('click', () => li.classList.toggle('done'));

  const del = document.createElement('button');
  del.textContent = '×';
  del.type = 'button';
  del.style.padding = '0.2rem 0.55rem';
  del.addEventListener('click', () => li.remove());

  li.append(label, del);
  list?.appendChild(li);
};

['Build responsive layout', 'Test console logger'].forEach(addTask);

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = input?.value.trim();
  if (!value) return;
  addTask(value);
  console.log('Added task:', value);
  input.value = '';
});`,
  },
];

export interface ConsoleEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error';
  message: string;
  timestamp: string;
}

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

type EditorTab = 'html' | 'css' | 'js';
type ViewMode = 'code' | 'split' | 'preview';
type PreviewViewport = 'full' | 'mobile';

const CONSOLE_BRIDGE_SCRIPT = `<script>
(function(){
  if (window.__tsweboConsoleHooked) return;
  window.__tsweboConsoleHooked = true;
  function formatArg(val) {
    if (val instanceof Error) return val.stack || val.message;
    if (typeof val === 'string') return val;
    if (typeof val === 'undefined') return 'undefined';
    try { return JSON.stringify(val, null, 2); } catch (_) { return String(val); }
  }
  function send(level, args) {
    try {
      window.parent.postMessage({
        source: 'tswebo-playground',
        level: level,
        message: Array.prototype.slice.call(args).map(formatArg).join(' ')
      }, '*');
    } catch (_) {}
  }
  ['log', 'info', 'warn', 'error'].forEach(function(fn) {
    var orig = console[fn];
    console[fn] = function() {
      send(fn, arguments);
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(e) {
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(e) {
    send('error', ['Unhandled Promise Rejection: ' + formatArg(e.reason)]);
  });
})();
</script>`;

function formatSimpleHtml(raw: string): string {
  const voidTags = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ]);
  const tokens = raw.replace(/>\s+</g, '><').replace(/</g, '\n<').replace(/>/g, '>\n').split('\n');
  let indent = 0;
  const lines: string[] = [];
  for (const token of tokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    if (/^<\/[^>]+>$/.test(trimmed)) {
      indent = Math.max(0, indent - 1);
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
    } else if (/^<[^!?/][^>]*>$/.test(trimmed)) {
      const tagName = trimmed.match(/^<([a-zA-Z0-9-]+)/)?.[1]?.toLowerCase() || '';
      const selfClosing = trimmed.endsWith('/>') || voidTags.has(tagName);
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
      if (!selfClosing) indent += 1;
    } else {
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
    }
  }
  return lines.join('\n');
}

function formatSimpleCssOrJs(raw: string): string {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/\{\s*/g, ' {\n')
    .replace(/\s*\}/g, '\n}\n')
    .replace(/;\s*(?=[^\n}])/g, ';\n');
  const rawLines = normalized.split('\n');
  let indent = 0;
  const output: string[] = [];
  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('}')) indent = Math.max(0, indent - 1);
    output.push(`${'  '.repeat(indent)}${line}`);
    if (line.endsWith('{')) indent += 1;
  }
  return output.join('\n').replace(/\n\}\n(?=[a-zA-Z.#[:@])/g, '\n}\n\n');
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
  const storageKey = `tswebo_snippets_${userId}`;
  const draftKey = `tswebo_draft_${userId}`;

  const [html, setHtml] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return String(JSON.parse(saved).html ?? DEFAULT_HTML);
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
      if (saved) return String(JSON.parse(saved).js ?? DEFAULT_JS);
    } catch {
      // ignore
    }
    return DEFAULT_JS;
  });

  const [activeTab, setActiveTab] = useState<EditorTab>('html');
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'code' : 'split',
  );
  const [autoRun, setAutoRun] = useState(true);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('full');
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

  // Mobile touch-editor & soft-keyboard viewport awareness
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const mobileTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mobileSelectionRef = useRef<{start: number; end: number} | null>(null);
  const desktopEditorRef = useRef<Parameters<OnMount>[0] | null>(null);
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

  // Build sandboxed srcDoc with guaranteed viewport meta tag, referrer policy, isolation base CSS & console interceptor
  const buildDocument = useCallback((h: string, c: string, j: string, runTag?: number) => {
    const hasFullHtml = /<html[\s>]/i.test(h) || /<!doctype/i.test(h);
    const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(h);
    const viewportMeta = '<meta name="viewport" content="width=device-width, initial-scale=1.0" />';
    const referrerMeta = '<meta name="referrer" content="no-referrer" />';
    const isolationBaseCss = `<style data-tswebo-isolation="true">
html, body { max-width: 100%; overflow-x: auto; box-sizing: border-box; }
img, video, canvas, svg { max-width: 100%; height: auto; }
</style>`;

    const userJsBlock = `<script>
try {
${j}
} catch (err) {
  console.error(err);
}
</script>`;

    if (hasFullHtml) {
      let doc = h;
      const headInject = `${!hasViewport ? `${viewportMeta}\n` : ''}${referrerMeta}\n${CONSOLE_BRIDGE_SCRIPT}\n${isolationBaseCss}\n<style>${c}</style>`;
      if (/<head[^>]*>/i.test(doc)) {
        doc = doc.replace(/<head([^>]*)>/i, `<head$1>\n${headInject}`);
      } else {
        doc = doc.replace(/<html([^>]*)>/i, `<html$1>\n<head>${headInject}</head>`);
      }
      if (/<\/body>/i.test(doc)) {
        doc = doc.replace(/<\/body>/i, `${userJsBlock}\n</body>`);
      } else {
        doc = `${doc}\n${userJsBlock}`;
      }
      return `${doc}\n<!-- run:${runTag ?? 0} -->`;
    }

    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
${viewportMeta}
${referrerMeta}
${CONSOLE_BRIDGE_SCRIPT}
${isolationBaseCss}
<style>${c}</style>
</head>
<body>
${h}
${userJsBlock}
</body>
</html>
<!-- run:${runTag ?? 0} -->`;
  }, []);

  // Initial mount compile
  useEffect(() => {
    runCounterRef.current += 1;
    setCompiledDoc(buildDocument(html, css, js, runCounterRef.current));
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
      setCompiledDoc(buildDocument(html, css, js, runCounterRef.current));
    }, 320);
    return () => clearTimeout(timer);
  }, [html, css, js, autoRun, buildDocument, draftKey]);

  const runNow = useCallback(() => {
    setConsoleLogs([]);
    runCounterRef.current += 1;
    const {html: curHtml, css: curCss, js: curJs} = latestCodeRef.current;
    setCompiledDoc(buildDocument(curHtml, curCss, curJs, runCounterRef.current));
  }, [buildDocument]);

  const flushPreviewImmediately = useCallback(
    (nextHtml: string, nextCss: string, nextJs: string) => {
      runCounterRef.current += 1;
      setCompiledDoc(buildDocument(nextHtml, nextCss, nextJs, runCounterRef.current));
    },
    [buildDocument],
  );

  const handlePasteAndRun = useCallback(async () => {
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

      let nextHtml = latestCodeRef.current.html;
      let nextCss = latestCodeRef.current.css;
      let nextJs = latestCodeRef.current.js;

      const applyInsertion = (current: string, defaultTemplate: string): string => {
        const isFullDoc = /<html[\s>]|<!doctype/i.test(pasted);
        if (isFullDoc || !current.trim() || current.trim() === defaultTemplate.trim()) {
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
        const isFullDoc = /<html[\s>]|<!doctype/i.test(pasted);
        const shouldReplaceAll =
          isFullDoc || !current.trim() || current.trim() === defaultTpl.trim();
        const targetRange = shouldReplaceAll
          ? model.getFullModelRange()
          : editor.getSelection() || model.getFullModelRange();

        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('tswebo-desktop-paste', [
          {
            range: targetRange,
            text: pasted,
            forceMoveMarkers: true,
          },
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

      if (isMobileViewport && viewMode === 'code') {
        setViewMode('preview');
      }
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
    viewMode,
  ]);

  const handleReset = useCallback(() => {
    setConsoleLogs([]);
    setHtml(DEFAULT_HTML);
    setCss(DEFAULT_CSS);
    setJs(DEFAULT_JS);
    setActiveSnippetId(null);
    setSnippetName('');
    runCounterRef.current += 1;
    setCompiledDoc(buildDocument(DEFAULT_HTML, DEFAULT_CSS, DEFAULT_JS, runCounterRef.current));
  }, [buildDocument]);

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
  <title>TS Webo Project</title>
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
        snippetName.trim() || existing?.name || `Snippet ${snippets.length + 1}`;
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

  const handleLoadSnippet = (item: CodeSnippet) => {
    setConsoleLogs([]);
    setHtml(item.html);
    setCss(item.css);
    setJs(item.js);
    setActiveSnippetId(item.id);
    setSnippetName(item.name);
    setShowSnippetsDrawer(false);
    runCounterRef.current += 1;
    setCompiledDoc(buildDocument(item.html, item.css, item.js, runCounterRef.current));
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
    setCompiledDoc(buildDocument(tpl.html, tpl.css, tpl.js, runCounterRef.current));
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
    monaco.editor.defineTheme('highfield-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        {token: 'comment', foreground: '777777', fontStyle: 'italic'},
        {token: 'keyword', foreground: 'F5D900', fontStyle: 'bold'},
        {token: 'tag', foreground: 'FDE68A'},
        {token: 'attribute.name', foreground: 'F5D900'},
        {token: 'attribute.value', foreground: '4ADE80'},
        {token: 'string', foreground: '4ADE80'},
        {token: 'number', foreground: 'FBBF24'},
      ],
      colors: {
        'editor.background': '#090909',
        'editor.foreground': '#FFFFFF',
        'editor.lineHighlightBackground': '#171717',
        'editorLineNumber.foreground': '#777777',
        'editorLineNumber.activeForeground': '#F5D900',
        'editor.selectionBackground': '#F5D90033',
        'editorCursor.foreground': '#F5D900',
        'editorGutter.background': '#090909',
      },
    });

    monaco.editor.defineTheme('highfield-light', {
      base: 'vs',
      inherit: true,
      rules: [
        {token: 'comment', foreground: '777777', fontStyle: 'italic'},
        {token: 'keyword', foreground: '9A7B00', fontStyle: 'bold'},
        {token: 'tag', foreground: '171717'},
        {token: 'attribute.name', foreground: '9A7B00'},
        {token: 'string', foreground: '15803D'},
      ],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#171717',
        'editor.lineHighlightBackground': '#F7F7F7',
        'editorLineNumber.foreground': '#777777',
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
    // Allow native paste to commit cleanly, then immediately flush preview without waiting for 320ms debounce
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

  const showEditorPane = viewMode === 'code' || viewMode === 'split';
  const showPreviewPane = viewMode === 'preview' || viewMode === 'split';

  const paneHeightClass = isFullscreen
    ? 'h-full min-h-[240px]'
    : viewMode === 'split' && isMobileViewport
      ? 'h-[35dvh] min-h-[210px]'
      : isKeyboardOpen && isMobileViewport
        ? 'h-[calc(100dvh-10.5rem)] min-h-[210px]'
        : 'h-[calc(100dvh-16.5rem)] min-h-[260px] md:h-[calc(100vh-15.5rem)] md:min-h-[440px]';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 h-[100dvh] bg-[#FFFFFF] dark:bg-[#090909] p-2.5 sm:p-4 flex flex-col gap-2.5 overflow-hidden'
          : 'space-y-2.5 sm:space-y-3 min-w-0 max-w-full overflow-x-hidden'
      }
    >
      {/* Minimal Header (hidden in fullscreen or while mobile keyboard is active to maximize editor room) */}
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
          <span className="hidden xl:inline-flex items-center gap-2 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-[#F7F7F7]/80 dark:bg-white/[0.04] backdrop-blur-md px-3.5 py-1.5 font-mono text-[11px] text-[#777777] dark:text-[#A3A3A3] shrink-0">
            <Sparkles className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
            {t.shortcutsHint}
          </span>
        </div>
      )}

      {/* Minimal Frosted Glass Editor Toolbar */}
      <div className="glass-toolbar rounded-2xl p-2 flex flex-wrap items-center justify-between gap-2">
        {/* Start Group: Language Tabs + View Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* Language Tabs with Animated Pill */}
          <div className="flex items-center gap-0.5 rounded-xl bg-black/[0.05] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.1] p-1">
            {(['html', 'css', 'js'] as EditorTab[]).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    if (viewMode === 'preview') {
                      setViewMode(
                        typeof window !== 'undefined' && window.innerWidth < 768 ? 'code' : 'split',
                      );
                    }
                  }}
                  className={`relative min-h-[36px] px-3 py-1 rounded-lg font-mono text-xs font-extrabold uppercase tracking-wide transition-colors active:scale-95 cursor-pointer ${
                    active
                      ? 'text-[#171717] dark:text-[#090909]'
                      : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="playgroundLangPill"
                      transition={{type: 'spring', stiffness: 420, damping: 32}}
                      className="absolute inset-0 rounded-lg bg-[#E6C200] dark:bg-[#F5D900] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              );
            })}
          </div>

          {/* View Mode Switcher (Code / Split / Preview on both mobile & desktop) */}
          <div className="flex items-center gap-0.5 rounded-xl bg-black/[0.05] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.1] p-1">
            <button
              type="button"
              onClick={() => setViewMode('code')}
              className={`min-h-[36px] inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                viewMode === 'code'
                  ? 'bg-[#E6C200]/20 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/40 dark:border-[#F5D900]/35'
                  : 'border border-transparent text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5 shrink-0" />
              <span>{t.codeView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`min-h-[36px] inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                viewMode === 'split'
                  ? 'bg-[#E6C200]/20 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/40 dark:border-[#F5D900]/35'
                  : 'border border-transparent text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5 shrink-0" />
              <span>{t.splitView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`min-h-[36px] inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                viewMode === 'preview'
                  ? 'bg-[#E6C200]/20 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border border-[#E6C200]/40 dark:border-[#F5D900]/35'
                  : 'border border-transparent text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>{t.previewView}</span>
            </button>
          </div>
        </div>

        {/* End Group: Run + One-Tap Paste & Run + Auto-Run + Projects + Compact Tool Capsule */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={runNow}
            className="liquid-btn liquid-btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{t.runCode}</span>
          </button>

          <button
            type="button"
            onClick={() => void handlePasteAndRun()}
            title={t.pasteAndRun}
            className="liquid-btn liquid-btn-tint min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <ClipboardPaste className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pasteAndRun}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRun((v) => !v)}
            aria-pressed={autoRun}
            title={t.autoRunLabel}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
              autoRun
                ? 'border-[#E6C200]/60 dark:border-[#F5D900]/45 bg-[#E6C200]/15 dark:bg-[#F5D900]/14 text-[#171717] dark:text-[#F5D900]'
                : 'border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-black/40 text-[#777777] dark:text-[#A3A3A3]'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.autoRunLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSnippetsDrawer((v) => !v)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
              showSnippetsDrawer
                ? 'border-[#E6C200]/60 dark:border-[#F5D900]/50 bg-[#E6C200]/16 dark:bg-[#F5D900]/15 text-[#171717] dark:text-[#F5D900]'
                : 'border-black/10 dark:border-white/[0.1] bg-black/[0.04] dark:bg-black/40 text-[#171717] dark:text-[#E5E5E5] hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/40'
            }`}
          >
            <FolderCode className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
            <span>
              {t.snippets} ({snippets.length})
            </span>
          </button>

          {/* Compact Utility Capsule: Format / Reset / Download / Fullscreen */}
          <div className="flex items-center gap-0.5 rounded-xl bg-black/[0.05] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.1] p-1">
            <button
              type="button"
              onClick={handleFormat}
              title={t.formatCode}
              aria-label={t.formatCode}
              className="min-h-[34px] min-w-[36px] flex items-center justify-center rounded-lg text-[#B89B00] dark:text-[#F5D900] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:scale-90 transition-all cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleReset}
              title={t.resetCode}
              aria-label={t.resetCode}
              className="min-h-[34px] min-w-[36px] flex items-center justify-center rounded-lg text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:scale-90 transition-all cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              title={t.downloadHtml}
              aria-label={t.downloadHtml}
              className="min-h-[34px] min-w-[36px] flex items-center justify-center rounded-lg text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:scale-90 transition-all cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? t.exitFullscreen : t.fullscreen}
              aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
              className="min-h-[34px] min-w-[36px] flex items-center justify-center rounded-lg text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:scale-90 transition-all cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Snippets & Starter Templates Drawer */}
      <AnimatePresence>
        {showSnippetsDrawer && (
          <motion.div
            initial={{opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.18}}
            className="glass-toolbar rounded-2xl p-4 space-y-4"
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

            {/* Save / Update Input Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <input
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
                className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>{t.saveSnippet}</span>
              </button>
            </div>

            {/* 3 Quick Starter Templates */}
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
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F7F7] dark:bg-[#090909]/70 px-3 py-2 text-xs font-semibold text-[#171717] dark:text-[#E5E5E5] hover:border-[#E6C200] dark:hover:border-[#F5D900] hover:text-[#B89B00] dark:hover:text-[#F5D900] transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                    <span>{t[tpl.key]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Snippets List */}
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
                          : 'border-black/10 dark:border-white/10 bg-[#F7F7F7] dark:bg-[#090909]/70'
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

      {/* Main Workspace: Monaco Editor + Sandboxed Preview */}
      <div
        className={`grid gap-3 items-stretch min-w-0 ${
          isFullscreen ? 'flex-1 min-h-0' : ''
        } ${
          viewMode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {/* Code Editor Pane */}
        {showEditorPane && (
          <div
            dir="ltr"
            className={`rounded-2xl border border-black/10 dark:border-white/[0.13] bg-[#FFFFFF] dark:bg-[#090909] overflow-hidden shadow-md flex flex-col min-w-0 ${paneHeightClass}`}
          >
            <div className="h-10 px-3.5 border-b border-black/[0.08] dark:border-white/[0.1] bg-[#F3F3F5] dark:bg-[#141418] flex items-center justify-between gap-2 text-[11px] font-mono text-[#5C5C66] dark:text-[#A4A4B0] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full bg-[#E6C200] dark:bg-[#F5D900] shrink-0" />
                <span className="uppercase font-bold text-[#171717] dark:text-white truncate">
                  {activeTab === 'js' ? 'script.js' : activeTab === 'css' ? 'styles.css' : 'index.html'}
                </span>
                {activeSnippetId && (
                  <span className="truncate max-w-[160px] text-[#B89B00] dark:text-[#F5D900]">
                    {snippetName}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handlePasteAndRun()}
                title={t.desktopPasteCode}
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-black/10 dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.06] hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 hover:text-[#171717] dark:hover:text-[#F5D900] px-2.5 py-1 text-[11px] font-sans font-semibold text-[#171717] dark:text-[#E5E5E5] transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                <span>{t.desktopPasteCode}</span>
              </button>
            </div>

            <div
              className="flex-1 min-h-0 flex flex-col"
              onClick={() => {
                if (!isMobileViewport) {
                  desktopEditorRef.current?.focus();
                }
              }}
            >
              {isMobileViewport ? (
                <textarea
                  ref={mobileTextareaRef}
                  dir="ltr"
                  value={activeValue}
                  onChange={(e) => handleEditorChange(e.target.value)}
                  onPaste={handleMobileTextareaPaste}
                  onKeyDown={handleMobileTextareaKeyDown}
                  onSelect={(e) => {
                    mobileSelectionRef.current = {
                      start: e.currentTarget.selectionStart,
                      end: e.currentTarget.selectionEnd,
                    };
                  }}
                  onBlur={(e) => {
                    mobileSelectionRef.current = {
                      start: e.currentTarget.selectionStart,
                      end: e.currentTarget.selectionEnd,
                    };
                  }}
                  autoCorrect="off"
                  autoCapitalize="off"
                  autoComplete="off"
                  spellCheck={false}
                  inputMode="text"
                  enterKeyHint="enter"
                  aria-label={activeTab}
                  placeholder={t.codeContentPlaceholder}
                  className="mobile-code-textarea ios-scroll-area flex-1 w-full h-full resize-none bg-transparent text-[#171717] dark:text-[#FFFFFF] placeholder:text-[#777777] dark:placeholder:text-[#777777] p-3.5 focus:outline-none"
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
                  theme={theme === 'dark' ? 'highfield-dark' : 'highfield-light'}
                  loading={
                    <div className="h-full w-full p-5 space-y-3 bg-[#FFFFFF] dark:bg-[#090909]">
                      <div className="h-4 w-1/3 rounded bg-[#F7F7F7] dark:bg-[#171717] animate-pulse" />
                      <div className="h-4 w-2/3 rounded bg-[#F7F7F7] dark:bg-[#171717] animate-pulse" />
                      <div className="h-4 w-1/2 rounded bg-[#F7F7F7] dark:bg-[#171717] animate-pulse" />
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
          </div>
        )}

        {/* Sandboxed Isolated Live Preview Pane */}
        {showPreviewPane && (
          <div
            className={`rounded-2xl border border-black/10 dark:border-white/[0.13] bg-[#F7F7F7] dark:bg-[#111114] overflow-hidden shadow-md flex flex-col min-w-0 max-w-full ${paneHeightClass}`}
          >
            {/* Preview Top Bar with Viewport Width Switcher */}
            <div className="h-10 px-3.5 border-b border-black/[0.08] dark:border-white/[0.1] bg-[#F3F3F5] dark:bg-[#141418] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#171717] dark:text-[#E5E5E5] min-w-0">
                <span className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                <span className="truncate">{t.previewView}</span>
              </div>

              <div className="flex items-center gap-0.5 rounded-lg bg-black/[0.05] dark:bg-black/45 p-0.5 border border-black/10 dark:border-white/[0.1] shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('full')}
                  className={`min-h-[28px] inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-all active:scale-95 cursor-pointer ${
                    previewViewport === 'full'
                      ? 'bg-[#E6C200]/22 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900]'
                      : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  <Monitor className="h-3 w-3" />
                  <span>{t.viewportFull}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`min-h-[28px] inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-all active:scale-95 cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-[#E6C200]/22 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900]'
                      : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  <span>{t.viewportMobile}</span>
                </button>
              </div>
            </div>

            {/* Responsive Isolated Scrollable Preview Frame */}
            <div className="ios-scroll-area flex-1 min-h-0 w-full max-w-full overflow-auto flex justify-center bg-[#EBEBEB] dark:bg-[#090909]">
              <div
                className={`h-full transition-all duration-200 bg-white overflow-hidden ${
                  previewViewport === 'mobile'
                    ? 'w-full max-w-[390px] border-x border-black/15 dark:border-white/15 shadow-2xl'
                    : 'w-full'
                }`}
              >
                <iframe
                  title="Live Code Preview"
                  sandbox="allow-scripts allow-modals"
                  referrerPolicy="no-referrer"
                  srcDoc={compiledDoc}
                  className="w-full h-full min-h-[200px] border-0 bg-white block"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Live Console Drawer */}
      <div className="glass-toolbar rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-black/[0.08] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setConsoleOpen((v) => !v)}
            className="min-h-[36px] flex items-center gap-2 text-xs font-bold text-[#171717] dark:text-white cursor-pointer"
          >
            <Terminal className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
            <span>{t.consoleTitle}</span>
            <span className="rounded-full bg-black/[0.05] dark:bg-black/45 border border-black/10 dark:border-white/10 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#777777] dark:text-[#A3A3A3]">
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
              initial={{height: 0, opacity: 0}}
              animate={{height: 'auto', opacity: 1}}
              exit={{height: 0, opacity: 0}}
              transition={{duration: 0.16}}
              className="overflow-hidden"
            >
              <div
                dir="ltr"
                className="ios-scroll-area max-h-44 overflow-y-auto p-2.5 space-y-1 bg-[#FFFFFF] dark:bg-[#090909]/90 font-mono text-xs"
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
