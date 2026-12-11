import React, {useMemo, useRef} from 'react';

interface MobileCodeEditorProps {
  value: string;
  label: string;
  placeholder: string;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onPaste: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onSelectionChange: (selection: {start: number; end: number}) => void;
}

export const MobileCodeEditor: React.FC<MobileCodeEditorProps> = ({
  value,
  label,
  placeholder,
  textareaRef,
  onChange,
  onPaste,
  onKeyDown,
  onSelectionChange,
}) => {
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lineCount = useMemo(() => {
    if (!value) return 1;
    return Math.max(1, value.split('\n').length);
  }, [value]);

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  return (
    <div dir="ltr" className="relative flex-1 min-h-0 flex overflow-hidden">
      {/* Crisp Studio Line-Number Gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-10 py-3.5 pe-2 ps-1.5 bg-black/[0.03] dark:bg-white/[0.025] border-e border-black/[0.06] dark:border-white/[0.08] font-mono text-[11px] leading-[26px] text-end text-[#777777] dark:text-white/35 select-none overflow-hidden shrink-0 tabular-nums"
      >
        {Array.from({length: lineCount}, (_, idx) => (
          <div key={idx + 1} className="h-[26px]">
            {idx + 1}
          </div>
        ))}
      </div>

      {/* Touch-Friendly Monospace Code Textarea (16px prevents iOS zoom) */}
      <textarea
        ref={textareaRef}
        dir="ltr"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={syncScroll}
        onPaste={onPaste}
        onKeyDown={onKeyDown}
        onSelect={(e) =>
          onSelectionChange({
            start: e.currentTarget.selectionStart,
            end: e.currentTarget.selectionEnd,
          })
        }
        onBlur={(e) =>
          onSelectionChange({
            start: e.currentTarget.selectionStart,
            end: e.currentTarget.selectionEnd,
          })
        }
        autoCorrect="off"
        autoCapitalize="off"
        autoComplete="off"
        spellCheck={false}
        inputMode="text"
        enterKeyHint="enter"
        aria-label={label}
        placeholder={placeholder}
        className="mobile-code-textarea ios-scroll-area flex-1 w-full h-full resize-none bg-transparent text-[#171717] dark:text-[#F8FAFC] placeholder:text-[#777777] dark:placeholder:text-white/30 px-3.5 py-3.5 leading-[26px] focus:outline-none"
      />
    </div>
  );
};
