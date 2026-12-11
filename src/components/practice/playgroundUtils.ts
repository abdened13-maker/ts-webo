export type EditorTab = 'html' | 'css' | 'js';
export type StudioLayoutMode = 'stacked' | 'split' | 'code' | 'preview';
export type DevicePreset = 'phone' | 'tablet' | 'desktop';
export type DeviceOrientation = 'portrait' | 'landscape';
export type PreviewZoom = 'fit' | '75' | '100';

export interface ConsoleEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error';
  message: string;
  timestamp: string;
}

export interface StarterTemplate {
  id: string;
  key: 'templateGlassCard' | 'templateCounter' | 'templateTodo';
  html: string;
  css: string;
  js: string;
}

export const DEFAULT_HTML = `<main class="studio-card">
  <h1>Build &amp; Preview Live</h1>
  <p>Edit HTML, CSS, and JS below or paste any full HTML page to preview instantly inside Android-style device frames.</p>
  <button id="counterBtn" type="button">Clicked 0 times</button>
</main>`;

export function stripLegacyPlaygroundBadge(rawHtml: string): string {
  return rawHtml
    .replace(/\s*<span[^>]*class=["'][^"']*badge[^"']*["'][^>]*>\s*TS WEBO\s*·\s*(?:HIGHFIELD|STUDIO)\s*LAB\s*<\/span>\s*/gi, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const DEFAULT_CSS = `:root {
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
  background:
    radial-gradient(circle at top right, rgba(245, 217, 0, 0.16), transparent 48%),
    radial-gradient(circle at bottom left, rgba(56, 189, 248, 0.12), transparent 52%),
    #090b10;
  color: #ffffff;
  font-family: system-ui, -apple-system, sans-serif;
}

.studio-card {
  width: min(100%, 380px);
  padding: 2rem;
  border-radius: 1.75rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(160deg, rgba(28, 32, 46, 0.72), rgba(14, 17, 24, 0.86));
  backdrop-filter: blur(22px);
  box-shadow:
    0 24px 52px -16px rgba(0, 0, 0, 0.72),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  text-align: center;
}

h1 {
  margin: 0 0 0.65rem;
  font-size: 1.45rem;
}

p {
  margin: 0;
  color: #a4a4b0;
  font-size: 0.9rem;
  line-height: 1.6;
}

button {
  margin-top: 1.35rem;
  padding: 0.78rem 1.5rem;
  border: 0;
  border-radius: 0.95rem;
  background: linear-gradient(180deg, #ffe852, #f5cc00);
  color: #090909;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 10px 24px -8px rgba(245, 217, 0, 0.45);
  transition: transform 150ms ease, box-shadow 150ms ease;
}

button:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px -8px rgba(245, 217, 0, 0.6);
}`;

export const DEFAULT_JS = `let count = 0;
const btn = document.getElementById('counterBtn');

console.log('TS Webo Studio ready');

btn?.addEventListener('click', () => {
  count += 1;
  btn.textContent = \`Clicked \${count} times\`;
  console.log('Button clicked:', { count });
});`;

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'glass-card',
    key: 'templateGlassCard',
    html: `<section class="profile-glass">
  <div class="avatar">TW</div>
  <h2>Liquid Glass UI Card</h2>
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
  background: radial-gradient(circle at 20% 20%, rgba(245, 217, 0, 0.14), transparent 45%), #090b10;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}
.profile-glass {
  width: min(100%, 340px);
  padding: 1.75rem;
  border-radius: 1.5rem;
  background: rgba(24, 27, 36, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.14);
  text-align: center;
  transition: box-shadow 220ms ease, border-color 220ms ease;
}
.profile-glass.glow {
  border-color: rgba(245, 217, 0, 0.75);
  box-shadow: 0 0 36px -6px rgba(245, 217, 0, 0.45);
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
  background: rgba(255, 255, 255, 0.05);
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
  background: #090b10;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}
.counter-box {
  width: min(100%, 340px);
  padding: 2rem;
  border-radius: 1.5rem;
  background: #141720;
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
  background: #090b10;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}
.todo-app {
  width: min(100%, 400px);
  padding: 1.5rem;
  border-radius: 1.5rem;
  background: #141720;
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
  background: #090b10;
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

export const CONSOLE_BRIDGE_SCRIPT = `<script>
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

export interface SmartSplitResult {
  didSplitFullDocument: boolean;
  html: string;
  css: string;
  js: string;
}

/**
 * Automatically detects and splits a standalone HTML document (or snippet with inline
 * <style> and <script> blocks) into independent HTML, CSS, and JS tabs while preserving
 * external Google Fonts / CDN <link> and <script src="..."> tags seamlessly.
 */
export function smartSplitHtmlDocument(raw: string): SmartSplitResult {
  const input = raw.replace(/\r\n/g, '\n').trim();
  const isStandaloneOrWrapped =
    /<!doctype/i.test(input) ||
    /<html[\s>]/i.test(input) ||
    /<head[\s>]/i.test(input) ||
    /<body[\s>]/i.test(input) ||
    (/<style[\s>]/i.test(input) && /<script(?![^>]*\bsrc=)/i.test(input)) ||
    /<style[\s>]/i.test(input);

  if (!isStandaloneOrWrapped) {
    return {didSplitFullDocument: false, html: input, css: '', js: ''};
  }

  const cssChunks: string[] = [];
  const jsChunks: string[] = [];
  const headExtras: string[] = [];

  let working = input;

  // Extract inline <style> blocks
  working = working.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, inner: string) => {
    const cleaned = inner.trim();
    if (cleaned) cssChunks.push(cleaned);
    return '';
  });

  // Extract inline <script> blocks (keep external CDN scripts with src= or JSON/importmap)
  working = working.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs: string, inner: string) => {
    const hasSrc = /\bsrc\s*=/i.test(attrs);
    const isDataScript = /\btype\s*=\s*["']?(?:application\/json|application\/ld\+json|importmap)["']?/i.test(attrs);
    if (hasSrc || isDataScript) {
      return full;
    }
    const cleaned = inner.trim();
    if (cleaned) jsChunks.push(cleaned);
    return '';
  });

  // Preserve external head resources (<link>, external <script src=...>) if document had <head>
  const headMatch = working.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  if (headMatch) {
    const headBody = headMatch[1];
    const links = headBody.match(/<link\b[^>]*>/gi) || [];
    const extScripts = headBody.match(/<script\b[^>]*\bsrc\s*=[^>]*>[\s\S]*?<\/script>/gi) || [];
    headExtras.push(...links, ...extScripts);
  }

  // Extract inner <body> content when present so the HTML tab stays ultra clean
  const bodyMatch = working.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  let htmlPart = '';
  if (bodyMatch) {
    const bodyInner = bodyMatch[1].trim();
    htmlPart = headExtras.length > 0 ? `${headExtras.join('\n')}\n\n${bodyInner}` : bodyInner;
  } else {
    htmlPart = working
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?html[^>]*>/gi, '')
      .replace(/<\/?head[^>]*>/gi, '')
      .replace(/<meta[^>]*>/gi, '')
      .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
      .trim();
  }

  return {
    didSplitFullDocument: true,
    html: htmlPart.trim(),
    css: cssChunks.join('\n\n').trim(),
    js: jsChunks.join('\n\n').trim(),
  };
}

export function buildPlaygroundSrcDoc(
  h: string,
  c: string,
  j: string,
  runTag?: number,
): string {
  const hasFullHtml = /<html[\s>]/i.test(h) || /<!doctype/i.test(h);
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(h);
  const viewportMeta = '<meta name="viewport" content="width=device-width, initial-scale=1.0" />';
  const referrerMeta = '<meta name="referrer" content="no-referrer" />';
  const isolationBaseCss = `<style data-tswebo-isolation="true">
html, body { max-width: 100%; overflow-x: auto; box-sizing: border-box; }
img, video, canvas, svg { max-width: 100%; height: auto; }
</style>`;

  const trimmedJs = j.trim();
  const userJsBlock = trimmedJs
    ? `<script>
try {
${j}
} catch (err) {
  console.error(err);
}
</script>`
    : '';

  if (hasFullHtml) {
    let doc = h;
    const headInject = `${!hasViewport ? `${viewportMeta}\n` : ''}${referrerMeta}\n${CONSOLE_BRIDGE_SCRIPT}\n${isolationBaseCss}${c.trim() ? `\n<style>\n${c}\n</style>` : ''}`;
    if (/<head[^>]*>/i.test(doc)) {
      doc = doc.replace(/<head([^>]*)>/i, `<head$1>\n${headInject}`);
    } else {
      doc = doc.replace(/<html([^>]*)>/i, `<html$1>\n<head>${headInject}</head>`);
    }
    if (userJsBlock) {
      if (/<\/body>/i.test(doc)) {
        doc = doc.replace(/<\/body>/i, `${userJsBlock}\n</body>`);
      } else {
        doc = `${doc}\n${userJsBlock}`;
      }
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
${c.trim() ? `<style>\n${c}\n</style>` : ''}
</head>
<body>
${h}
${userJsBlock}
</body>
</html>
<!-- run:${runTag ?? 0} -->`;
}

export function formatSimpleHtml(raw: string): string {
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

export function formatSimpleCssOrJs(raw: string): string {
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
