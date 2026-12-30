import React, { useEffect, useRef } from 'react';
import { CheckCircle2, Edit3, Eye, RotateCcw, ShieldCheck } from 'lucide-react';
import type {
  ConfirmedItem,
  QuoteGateReport,
  SourceSpan,
  UnclearItem,
} from '../types/brief';

interface SourcePaneProps {
  rawText: string;
  channel: string;
  clientLabel: string;
  receivedAt: string;
  wordCount: number;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  gateReport: QuoteGateReport;
  isEditingRaw: boolean;
  isScanning: boolean;
  activeSpan: SourceSpan | null;
  onToggleEdit: (editing: boolean) => void;
  onRawTextChange: (nextText: string) => void;
  onRunScan: () => void;
  onSelectSpan: (span: SourceSpan) => void;
  onClearText: () => void;
}

interface RenderToken {
  type: 'text' | 'confirmed' | 'unclear';
  text: string;
  start: number;
  end: number;
  annotation?: string;
  span?: SourceSpan;
}

function buildAnnotatedTokens(
  rawText: string,
  confirmed: ConfirmedItem[],
  unclear: UnclearItem[]
): RenderToken[] {
  const annotations: Array<{
    type: 'confirmed' | 'unclear';
    start: number;
    end: number;
    annotation: string;
    span: SourceSpan;
  }> = [
    ...unclear.map((u) => ({
      type: 'unclear' as const,
      start: u.span.start,
      end: u.span.end,
      annotation: u.shortTag,
      span: u.span,
    })),
    ...confirmed.map((c) => ({
      type: 'confirmed' as const,
      start: c.span.start,
      end: c.span.end,
      annotation: c.category.replace(/^Confirmed\s+/i, '').toLowerCase(),
      span: c.span,
    })),
  ].sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  // Keep non-overlapping spans for clean inline rendering
  const nonOverlapping: typeof annotations = [];
  let lastEnd = 0;
  for (const item of annotations) {
    if (item.start >= lastEnd && item.end <= rawText.length) {
      nonOverlapping.push(item);
      lastEnd = item.end;
    }
  }

  const tokens: RenderToken[] = [];
  let cursor = 0;
  for (const ann of nonOverlapping) {
    if (ann.start > cursor) {
      tokens.push({
        type: 'text',
        text: rawText.slice(cursor, ann.start),
        start: cursor,
        end: ann.start,
      });
    }
    tokens.push({
      type: ann.type,
      text: rawText.slice(ann.start, ann.end),
      start: ann.start,
      end: ann.end,
      annotation: ann.annotation,
      span: ann.span,
    });
    cursor = ann.end;
  }

  if (cursor < rawText.length) {
    tokens.push({
      type: 'text',
      text: rawText.slice(cursor),
      start: cursor,
      end: rawText.length,
    });
  }

  return tokens;
}

export const SourcePane: React.FC<SourcePaneProps> = ({
  rawText,
  channel,
  clientLabel,
  receivedAt,
  wordCount,
  confirmed,
  unclear,
  gateReport,
  isEditingRaw,
  isScanning,
  activeSpan,
  onToggleEdit,
  onRawTextChange,
  onRunScan,
  onSelectSpan,
  onClearText,
}) => {
  const spanRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!activeSpan || isEditingRaw) return;
    const key = `${activeSpan.start}-${activeSpan.end}`;
    const el = spanRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeSpan, isEditingRaw]);

  const tokens = buildAnnotatedTokens(rawText, confirmed, unclear);

  return (
    <section
      aria-label="Original Client Request"
      className="relative flex flex-col rounded-[6px] border border-[#cfc4b0] bg-[#fbf8f1] shadow-[0_6px_22px_rgba(45,36,22,0.08)]"
    >
      {/* Physical clipboard clip centered at top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 left-1/2 z-20 -translate-x-1/2"
      >
        <svg width="78" height="26" viewBox="0 0 78 26" fill="none">
          <path
            d="M27 10C27 4.477 32.373 1 39 1C45.627 1 51 4.477 51 10"
            stroke="#7e725f"
            strokeWidth="2.4"
            fill="#e8dfd0"
          />
          <circle cx="39" cy="8.5" r="3" fill="#fbf8f1" stroke="#7e725f" strokeWidth="1.6" />
          <rect
            x="4"
            y="10"
            width="70"
            height="14"
            rx="3"
            fill="#e2d7c5"
            stroke="#7e725f"
            strokeWidth="1.8"
          />
          <line x1="12" y1="17" x2="66" y2="17" stroke="#b6a890" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Top clipboard header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dad0be] bg-[#f7f2e7] px-5 pt-5 pb-3 rounded-t-[6px]">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-[13px] font-bold tracking-[0.12em] text-[#221e19] uppercase">
            Raw Client Intake
          </h2>
          <span className="rounded-[3px] border border-[#d4c8b4] bg-[#fbf8f1] px-2 py-0.5 font-mono-doc text-[10px] font-medium text-[#665e53]">
            INPUT · {wordCount} {wordCount === 1 ? 'WORD' : 'WORDS'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleEdit(false)}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              !isEditingRaw
                ? 'border-[#26221d] bg-[#26221d] text-[#fbf8f1]'
                : 'border-[#d4c8b4] bg-[#fbf8f1] text-[#5c5449] hover:bg-[#efe8d8]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Annotated
          </button>
          <button
            type="button"
            onClick={() => onToggleEdit(true)}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              isEditingRaw
                ? 'border-[#26221d] bg-[#26221d] text-[#fbf8f1]'
                : 'border-[#d4c8b4] bg-[#fbf8f1] text-[#5c5449] hover:bg-[#efe8d8]'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Paste / Edit
          </button>
        </div>
      </div>

      {/* Sub-header metadata strip */}
      <div className="flex items-center justify-between border-b border-[#e4dbc9] bg-[#faf6ee] px-5 py-2 font-mono-doc text-[11px] text-[#6a6257]">
        <span className="font-semibold tracking-wide text-[#38322a]">
          01 / CLIENT REQUEST TEXT ({channel})
        </span>
        <span className="rounded-[2px] border border-[#dcd2c0] bg-[#f4eee2] px-2 py-0.5 text-[10px]">
          Received: {receivedAt}
        </span>
      </div>

      {/* Graph-paper intake body */}
      <div className="graph-paper relative min-h-[410px] flex-1 overflow-y-auto px-6 py-6">
        {/* Proofreader scan bar micro-animation */}
        {isScanning && (
          <div
            aria-hidden="true"
            className="animate-proof-scan pointer-events-none absolute inset-x-0 z-10 h-[2px] bg-[#b53428] shadow-[0_0_10px_rgba(181,52,40,0.45)]"
          />
        )}

        {isEditingRaw ? (
          <div className="flex h-full flex-col gap-3">
            <label
              htmlFor="raw-client-textarea"
              className="font-mono-doc text-[11px] font-medium uppercase tracking-wider text-[#6a6257]"
            >
              Paste one raw WhatsApp message, Slack DM, or client email below:
            </label>
            <textarea
              id="raw-client-textarea"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              rows={10}
              placeholder='Example: "Build a modern website quickly with a booking form and pricing page."'
              className="font-mono-doc w-full flex-1 resize-none rounded-[4px] border border-[#c9bda6] bg-[#fffdf8]/90 p-4 text-[14.5px] leading-relaxed text-[#1f1c18] outline-none transition-colors focus:border-[#26221d]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onClearText}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#d4c8b4] bg-[#fbf8f1] px-3 py-1.5 text-[12px] font-medium text-[#665e53] hover:bg-[#efe8d8] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Text
              </button>
              <button
                type="button"
                onClick={onRunScan}
                className="inline-flex items-center gap-2 rounded-[3px] bg-[#1f1c18] px-4 py-1.5 text-[12px] font-semibold text-[#fbf8f1] transition-colors hover:bg-[#36312a] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-[#7ee2a8]" />
                Lint &amp; Inspect Quotes
              </button>
            </div>
          </div>
        ) : !rawText.trim() ? (
          <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
            <p className="font-mono-doc text-[14px] text-[#665e53]">
              No client message pasted yet.
            </p>
            <button
              type="button"
              onClick={() => onToggleEdit(true)}
              className="mt-3 rounded-[3px] bg-[#1f1c18] px-4 py-2 text-[12px] font-semibold text-[#fbf8f1] hover:bg-[#332e28] cursor-pointer"
            >
              Paste a Client Request
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Annotated verbatim text — escaped React nodes only (zero XSS) */}
            <div className="font-mono-doc text-[15.5px] leading-[2.3] text-[#1f1c18] whitespace-pre-wrap break-words">
              {tokens.map((token) => {
                if (token.type === 'text') {
                  return <React.Fragment key={`t-${token.start}`}>{token.text}</React.Fragment>;
                }

                const spanKey = `${token.start}-${token.end}`;
                const isActive =
                  activeSpan !== null &&
                  activeSpan.start === token.start &&
                  activeSpan.end === token.end;

                if (token.type === 'unclear') {
                  return (
                    <button
                      key={`u-${spanKey}`}
                      ref={(el) => {
                        spanRefs.current[spanKey] = el;
                      }}
                      type="button"
                      onClick={() => token.span && onSelectSpan(token.span)}
                      title={`Unclear wording: ${token.annotation} [chars ${token.start}–${token.end}]`}
                      className={`mx-0.5 my-1 inline-flex flex-col items-start align-top text-left transition-all cursor-pointer ${
                        isActive ? 'animate-ink-pulse-crimson rounded-[3px]' : ''
                      }`}
                    >
                      <span
                        className={`rounded-[2px] border-b-2 border-[#b53428] bg-[#fce8e6] px-1.5 py-0.5 leading-snug text-[#1f1c18] hover:bg-[#f9d7d3] ${
                          isActive ? 'ring-2 ring-[#b53428] ring-offset-1' : ''
                        }`}
                      >
                        {token.text}
                      </span>
                      <span className="mt-0.5 px-0.5 font-sans text-[10px] leading-none font-medium italic text-[#b53428]">
                        ⚠ {token.annotation}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={`c-${spanKey}`}
                    ref={(el) => {
                      spanRefs.current[spanKey] = el;
                    }}
                    type="button"
                    onClick={() => token.span && onSelectSpan(token.span)}
                    title={`Confirmed verbatim span [chars ${token.start}–${token.end}]`}
                    className={`mx-0.5 my-1 inline-flex flex-col items-start align-top text-left transition-all cursor-pointer ${
                      isActive ? 'animate-ink-pulse-green rounded-[3px]' : ''
                    }`}
                  >
                    <span
                      className={`rounded-[2px] border-b-2 border-[#216842] bg-[#dcf2e3] px-1.5 py-0.5 leading-snug text-[#1f1c18] hover:bg-[#c8ead3] ${
                        isActive ? 'ring-2 ring-[#216842] ring-offset-1' : ''
                      }`}
                    >
                      {token.text}
                    </span>
                    <span className="mt-0.5 px-0.5 font-sans text-[10px] leading-none font-medium italic text-[#216842]">
                      ✓ {token.annotation}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subtle legend & quick edit hint */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#d4c8b4] pt-4 text-[11px] text-[#6a6257]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[1px] border-b-2 border-[#216842] bg-[#dcf2e3]" />
                  Confirmed verbatim
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[1px] border-b-2 border-[#b53428] bg-[#fce8e6]" />
                  Unclear / subjective term
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleEdit(true)}
                className="font-mono-doc text-[11px] font-medium text-[#26221d] underline decoration-dotted underline-offset-4 hover:text-[#b53428] cursor-pointer"
              >
                Paste your own request →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Quote-Verifier Gate Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dad0be] bg-[#f4eee2] px-5 py-2.5 font-mono-doc text-[11px] text-[#453e35] rounded-b-[6px]">
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#216842]" />
          <span>
            <strong>QUOTE-VERIFIER GATE:</strong> {gateReport.verifiedCount}/
            {gateReport.totalCandidates} spans verified verbatim · Zero invented facts
          </span>
        </div>
        <span className="text-[#6d6458]">Client: {clientLabel}</span>
      </div>
    </section>
  );
};
