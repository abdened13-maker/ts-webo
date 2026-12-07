import React, {useState} from 'react';
import {Check, Copy, Terminal} from 'lucide-react';

interface ChatCodeBlockProps {
  code: string;
  language: string;
  copyLabel: string;
  copiedLabel: string;
}

const KEYWORD_SET = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'async',
  'await',
  'import',
  'export',
  'from',
  'default',
  'class',
  'new',
  'try',
  'catch',
  'true',
  'false',
  'null',
  'undefined',
  'select',
  'from',
  'where',
  'insert',
  'into',
  'values',
  'update',
  'set',
  'delete',
  'create',
  'table',
  'alter',
  'drop',
  'join',
  'on',
  'order',
  'by',
  'group',
  'and',
  'or',
  'not',
  'as',
  'primary',
  'key',
  'references',
  'display',
  'flex',
  'grid',
  'position',
  'color',
  'background',
  'padding',
  'margin',
  'border',
]);

function renderHighlightedLine(line: string, lang: string): React.ReactNode {
  if (!line) return ' ';
  const trimmed = line.trim();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('--') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('<!--')
  ) {
    return <span className="text-[#777777] italic">{line}</span>;
  }

  // Safe token splitter (tags, strings, comments, words, numbers, punctuation)
  const tokenRegex =
    /(<\/?[a-zA-Z0-9-]+>?|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b\d+(?:\.\d+)?(?:px|rem|em|%)?\b|\b[a-zA-Z_][a-zA-Z0-9_-]*\b)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <span key={`p_${keyIdx++}`} className="text-[#A3A3A3]">
          {line.slice(lastIndex, match.index)}
        </span>,
      );
    }

    const token = match[0];
    let cls = 'text-white';

    if (token.startsWith('<')) {
      cls = 'text-[#F5D900] font-semibold';
    } else if (
      (token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("'") && token.endsWith("'")) ||
      (token.startsWith('`') && token.endsWith('`'))
    ) {
      cls = 'text-green-300';
    } else if (/^\d/.test(token)) {
      cls = 'text-amber-300';
    } else if (
      KEYWORD_SET.has(token.toLowerCase()) ||
      (lang === 'css' && line.includes(`${token}:`))
    ) {
      cls = 'text-[#FDE68A] font-semibold';
    }

    parts.push(
      <span key={`t_${keyIdx++}`} className={cls}>
        {token}
      </span>,
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(
      <span key={`e_${keyIdx++}`} className="text-[#A3A3A3]">
        {line.slice(lastIndex)}
      </span>,
    );
  }

  return parts;
}

export const ChatCodeBlock: React.FC<ChatCodeBlockProps> = ({
  code,
  language,
  copyLabel,
  copiedLabel,
}) => {
  const [copied, setCopied] = useState(false);
  const normalizedLang = (language || 'code').toUpperCase();
  const lines = code.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <div
      dir="ltr"
      className="ios-chat-code my-1.5 rounded-2xl overflow-hidden text-start max-w-full"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white/[0.04] border-b border-white/[0.09]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Terminal className="h-3.5 w-3.5 text-[#F5D900] shrink-0" />
          <span className="font-mono text-[10px] font-bold tracking-wider text-[#F5D900] truncate">
            {normalizedLang}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[32px] inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold bg-white/[0.06] hover:bg-[#F5D900]/16 text-[#E5E5E5] hover:text-[#F5D900] border border-white/[0.1] hover:border-[#F5D900]/40 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-green-400" />
              <span className="text-green-300">{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto px-3 py-2.5 font-mono text-[12px] leading-relaxed">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-white/[0.03]">
                <td className="select-none pe-3 text-end text-[10px] text-[#777777] tabular-nums align-top w-6">
                  {idx + 1}
                </td>
                <td className="whitespace-pre text-white">
                  {renderHighlightedLine(line, normalizedLang.toLowerCase())}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface MessageContentRendererProps {
  content: string;
  copyLabel: string;
  copiedLabel: string;
}

export const MessageContentRenderer: React.FC<MessageContentRendererProps> = ({
  content,
  copyLabel,
  copiedLabel,
}) => {
  const segments: Array<{type: 'text'; value: string} | {type: 'code'; lang: string; value: string}> = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      const before = content.slice(lastIdx, match.index).trim();
      if (before) segments.push({type: 'text', value: before});
    }
    segments.push({
      type: 'code',
      lang: match[1] || 'code',
      value: match[2] || '',
    });
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < content.length) {
    const rest = content.slice(lastIdx).trim();
    if (rest) segments.push({type: 'text', value: rest});
  }

  if (segments.length === 0) {
    return (
      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
        {content}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {segments.map((seg, i) =>
        seg.type === 'code' ? (
          <ChatCodeBlock
            key={i}
            code={seg.value}
            language={seg.lang}
            copyLabel={copyLabel}
            copiedLabel={copiedLabel}
          />
        ) : (
          <p key={i} className="text-sm whitespace-pre-wrap break-words leading-relaxed">
            {seg.value}
          </p>
        ),
      )}
    </div>
  );
};
