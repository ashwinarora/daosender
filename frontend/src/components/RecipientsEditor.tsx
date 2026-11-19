import { useMemo, useRef } from 'react';
import { getAddress, keccak256, toHex } from 'viem';
import type { LineError } from '../lib/recipients';
import { plural } from '../lib/format';
import { SectionHeading } from './AssetField';

const EXAMPLE_AMOUNTS = ['250', '120.5', '75', '1000', '42'];

/// Placeholder addresses for the example list; they belong to nobody you know
const exampleList = () =>
  EXAMPLE_AMOUNTS.map((amount, i) => `${getAddress(`0x${keccak256(toHex(`daosender-example-${i}`)).slice(26)}`)}, ${amount}`).join('\n');

const PLACEHOLDER = exampleList().split('\n').slice(0, 2).join('\n');

export const RecipientsEditor = ({
  text,
  onChange,
  count,
  errors,
  skippedHeader,
  onRemoveLines,
  onMergeDuplicates,
  locked,
}: {
  text: string;
  onChange: (text: string) => void;
  count: number;
  errors: LineError[];
  skippedHeader: boolean;
  onRemoveLines: (lines: Set<number>) => void;
  onMergeDuplicates: () => void;
  locked?: boolean;
}) => {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const lineCount = Math.max(text.split('\n').length, 12);
  const problemLines = useMemo(() => new Set(errors.map((e) => e.line)), [errors]);
  const invalid = errors.filter((e) => e.kind === 'invalid');
  const duplicates = errors.filter((e) => e.kind === 'duplicate');

  const jumpTo = (line: number) => {
    const el = textarea.current;
    if (!el) return;
    const lines = el.value.split('\n');
    const start = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
    el.focus();
    el.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
    el.scrollTop = Math.max(0, (line - 4) * lineHeight);
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    onChange((await file.text()).trim());
    if (fileInput.current) fileInput.current.value = '';
  };

  return (
    <section aria-labelledby="recipients-heading">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <SectionHeading id="recipients-heading" step={3}>
          Who receives it?
        </SectionHeading>
        {!locked && (
          <div className="ml-auto flex gap-1 text-sm">
            <button onClick={() => fileInput.current?.click()} className="px-2.5 py-1.5 font-medium text-blue hover:bg-blue-wash">
              Upload CSV
            </button>
            <button onClick={() => onChange(exampleList())} className="px-2.5 py-1.5 font-medium text-blue hover:bg-blue-wash">
              Fill in an example
            </button>
            <input ref={fileInput} type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={(e) => upload(e.target.files?.[0])} />
          </div>
        )}
      </div>
      <p id="recipients-help" className="mt-1.5 text-ink-soft">
        One wallet per line: the address, then the amount. Commas, spaces and tabs all work, so you can paste straight from a
        spreadsheet.
      </p>

      <div className="mt-4 flex border border-line bg-field focus-within:border-blue">
        {/* Absolutely positioned so hundreds of line numbers never stretch the editor; scrolled in step with it */}
        <div
          aria-hidden
          className="relative w-11 shrink-0 overflow-hidden border-r border-line font-mono text-[12px] leading-[1.7] text-muted select-none sm:w-12 sm:text-[13px]"
        >
          <div ref={gutter} className="absolute inset-x-0 top-0 py-3 text-right will-change-transform">
            {Array.from({ length: lineCount }, (_, i) => (
              <div
                key={i}
                className={`pr-2 sm:pr-2.5 ${problemLines.has(i + 1) ? 'border-l-[3px] border-red bg-red-wash font-semibold text-red-text' : ''}`}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>
        <textarea
          ref={textarea}
          value={text}
          readOnly={locked}
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (gutter.current) gutter.current.style.transform = `translateY(${-e.currentTarget.scrollTop}px)`;
          }}
          aria-labelledby="recipients-heading"
          aria-describedby="recipients-help recipients-status"
          spellCheck={false}
          autoComplete="off"
          wrap="off"
          rows={12}
          placeholder={PLACEHOLDER}
          className="h-[calc(20.4em+1.5rem)] max-h-[70vh] min-h-[10em] w-full resize-y bg-transparent px-3 py-3 font-mono text-[12px] leading-[1.7] whitespace-pre outline-none placeholder:text-muted sm:text-[13px]"
        />
      </div>

      <div id="recipients-status" aria-live="polite" className="mt-3 space-y-2">
        {skippedHeader && <p className="text-sm text-ink-soft">Line 1 looks like column names, so it's skipped.</p>}
        {count > 0 && errors.length === 0 && <p className="font-medium text-green-text">{plural(count, 'wallet')}, all valid.</p>}
        {errors.length > 0 && (
          <div className="border-l-[3px] border-red bg-red-wash px-4 py-3">
            <p className="font-semibold text-red-text">
              {plural(errors.length, 'line needs', 'lines need')} fixing before you can send
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {errors.slice(0, 6).map((e) => (
                <li key={e.line}>
                  <button onClick={() => jumpTo(e.line)} className="text-left hover:underline">
                    <span className="font-semibold tabular">Line {e.line}</span>
                    <span className="text-ink-soft">: {e.message}</span>
                  </button>
                </li>
              ))}
              {errors.length > 6 && <li className="text-ink-soft">and {plural(errors.length - 6, 'more line')}</li>}
            </ul>
            {!locked && (
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {invalid.length > 0 && (
                  <FixButton onClick={() => onRemoveLines(new Set(invalid.map((e) => e.line)))}>
                    {`Remove ${plural(invalid.length, 'line')} with problems`}
                  </FixButton>
                )}
                {duplicates.length > 0 && (
                  <>
                    <FixButton onClick={() => onRemoveLines(new Set(duplicates.map((e) => e.line)))}>
                      Keep only the first line for each repeated address
                    </FixButton>
                    <FixButton onClick={onMergeDuplicates}>Pay repeated addresses once, with the amounts added up</FixButton>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

const FixButton = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button onClick={onClick} className="border border-line bg-sheet px-3 py-1.5 text-left font-medium hover:border-ink-soft">
    {children}
  </button>
);
