import React from 'react';
import { Check, Copy, MessageSquareText } from 'lucide-react';
import type { ClientQuestion, SourceSpan } from '../types/brief';
import { formatQuestionsWhatsApp } from '../engine/exporters';

interface QuestionsTabProps {
  questions: ClientQuestion[];
  clientLabel: string;
  onToggleQuestion: (id: string) => void;
  onEditQuestion: (id: string, text: string) => void;
  onSelectSpan: (span: SourceSpan) => void;
  onCopyWhatsApp: () => void;
  onCopyPlain: () => void;
  copiedMode: string | null;
}

const PRIORITY_STYLES = {
  P0: 'border-[#b53428] bg-[#fdf2f0] text-[#b53428]',
  P1: 'border-[#a35d0e] bg-[#fdf4e3] text-[#a35d0e]',
  P2: 'border-[#6d6458] bg-[#f1ece2] text-[#4f483f]',
};

export const QuestionsTab: React.FC<QuestionsTabProps> = ({
  questions,
  clientLabel,
  onToggleQuestion,
  onEditQuestion,
  onSelectSpan,
  onCopyWhatsApp,
  onCopyPlain,
  copiedMode,
}) => {
  const includedCount = questions.filter((q) => q.included).length;
  const previewText = formatQuestionsWhatsApp(questions, clientLabel);

  return (
    <div className="animate-ledger-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd5c3] pb-2.5">
        <div>
          <h3 className="font-display text-[11.5px] font-bold tracking-[0.08em] text-[#26221d] uppercase">
            Prioritized Client Clarifications ({includedCount} Selected)
          </h3>
          <p className="text-[11.5px] text-[#6d6458]">
            P0 blocks quoting or kickoff · P1 affects scope · P2 sets sign-off criteria
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopyPlain}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#cfc3ae] bg-[#f6f1e5] px-2.5 py-1.5 text-[11px] font-medium text-[#26221d] hover:bg-[#ebe3d2] cursor-pointer"
          >
            {copiedMode === 'q-plain' ? (
              <Check className="h-3.5 w-3.5 text-[#216842]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedMode === 'q-plain' ? 'Copied List' : 'Copy List'}
          </button>
          <button
            type="button"
            onClick={onCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#1f1c18] px-3 py-1.5 text-[11px] font-semibold text-[#fbf8f1] hover:bg-[#353029] cursor-pointer"
          >
            {copiedMode === 'q-wa' ? (
              <Check className="h-3.5 w-3.5 text-[#7ee2a8]" />
            ) : (
              <MessageSquareText className="h-3.5 w-3.5" />
            )}
            {copiedMode === 'q-wa' ? 'Copied Message' : 'Copy for WhatsApp / Email'}
          </button>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="font-mono-doc py-3 text-[12.5px] text-[#216842]">
          ✓ No open client questions needed — all tracked fields are confirmed.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {questions.map((q) => (
            <li
              key={q.id}
              className={`rounded-[3px] border p-2.5 transition-colors ${
                q.included
                  ? 'border-[#d8cdba] bg-[#fffdf8]'
                  : 'border-[#e6decb] bg-[#f6f1e7] opacity-65'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={q.included}
                  onChange={() => onToggleQuestion(q.id)}
                  className="mt-1 h-4 w-4 accent-[#1f1c18] cursor-pointer"
                />
                <span
                  className={`font-mono-doc mt-0.5 shrink-0 rounded-[2px] border px-1.5 py-0.5 text-[10px] font-bold ${
                    PRIORITY_STYLES[q.priority]
                  }`}
                >
                  {q.priority}
                </span>
                <div className="flex-1 space-y-1">
                  <input
                    type="text"
                    value={q.text}
                    onChange={(e) => onEditQuestion(q.id, e.target.value)}
                    className="w-full bg-transparent text-[13px] font-medium text-[#1f1c18] outline-none focus:underline focus:decoration-dotted"
                  />
                  <div className="flex flex-wrap items-center gap-2 font-mono-doc text-[10.5px] text-[#786f63]">
                    <span>{q.provenance}</span>
                    {q.linkedSpan && (
                      <button
                        type="button"
                        onClick={() => onSelectSpan(q.linkedSpan!)}
                        className="text-[#b53428] underline decoration-dotted hover:text-[#862118] cursor-pointer"
                      >
                        inspect [{q.linkedSpan.start}–{q.linkedSpan.end}]
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Outgoing Message Preview */}
      <div className="rounded-[3px] border border-dashed border-[#c8bca6] bg-[#f6f1e5] p-3.5">
        <div className="mb-1.5 font-mono-doc text-[10px] font-semibold tracking-wider text-[#6d6458] uppercase">
          Ready-to-Send Message Preview
        </div>
        <pre className="font-mono-doc whitespace-pre-wrap text-[11.5px] leading-relaxed text-[#2b2620]">
          {previewText}
        </pre>
      </div>
    </div>
  );
};
