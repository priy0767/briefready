import React from 'react';
import { Check } from 'lucide-react';
import type {
  BriefField,
  ConfirmedItem,
  MissingItem,
  SlotKey,
  SourceSpan,
  UnclearItem,
} from '../types/brief';

interface AuditLedgerTabProps {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  briefFields: BriefField[];
  activeSpan: SourceSpan | null;
  onSelectSpan: (span: SourceSpan) => void;
  onJumpToMissingSlot: (slot: SlotKey) => void;
}

export const AuditLedgerTab: React.FC<AuditLedgerTabProps> = ({
  confirmed,
  unclear,
  missing,
  briefFields,
  activeSpan,
  onSelectSpan,
  onJumpToMissingSlot,
}) => {
  const isSlotManuallyResolved = (slot: SlotKey) => {
    const field = briefFields.find((f) => f.slot === slot);
    return field ? field.status === 'edited' && field.value !== 'To be confirmed' : false;
  };

  return (
    <div className="animate-ledger-in space-y-6">
      {/* SECTION A: CONFIRMED SCOPE */}
      <div>
        <div className="mb-2.5 flex items-baseline justify-between border-b border-[#dfd5c3] pb-1">
          <h3 className="font-display text-[11.5px] font-bold tracking-[0.08em] text-[#26221d] uppercase">
            A. Confirmed Scope ({confirmed.length}) — Verified From Original Text
          </h3>
          <span className="font-mono-doc text-[10px] text-[#7a7165]">
            CLICK ROW TO HIGHLIGHT
          </span>
        </div>

        {confirmed.length === 0 ? (
          <p className="font-mono-doc py-2 text-[12px] italic text-[#7a7165]">
            No explicit deliverables, dates, or constraints confirmed verbatim yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {confirmed.map((item, idx) => {
              const isSelected =
                activeSpan?.start === item.span.start &&
                activeSpan?.end === item.span.end;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSpan(item.span)}
                    className={`group flex w-full items-baseline gap-2 rounded-[3px] px-1.5 py-1 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#dcf2e3]' : 'hover:bg-[#f2ece0]'
                    }`}
                  >
                    <span className="font-mono-doc w-5 shrink-0 text-[11px] text-[#7c7366]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <Check className="h-3.5 w-3.5 shrink-0 self-center text-[#216842]" />
                    <span className="text-[13px] font-medium text-[#1f1c18]">
                      {item.label}
                    </span>
                    <span className="hidden font-mono-doc text-[11px] text-[#6d6458] sm:inline">
                      ({item.category.replace('Confirmed ', '')})
                    </span>
                    <span
                      aria-hidden="true"
                      className="mx-1 flex-1 border-b border-dotted border-[#c9bda7]"
                    />
                    <span className="font-mono-doc shrink-0 text-[11px] text-[#595248] group-hover:text-[#216842]">
                      [chars {item.span.start}–{item.span.end}]
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* SECTION B: FLAGGED AMBIGUITY */}
      <div>
        <div className="mb-2.5 flex items-baseline justify-between border-b border-[#dfd5c3] pb-1">
          <h3 className="font-display text-[11.5px] font-bold tracking-[0.08em] text-[#26221d] uppercase">
            B. Flagged Ambiguity ({unclear.length}) — Subjective &amp; Unquantified Terms
          </h3>
        </div>

        {unclear.length === 0 ? (
          <p className="font-mono-doc py-2 text-[12px] italic text-[#216842]">
            ✓ No vague buzzwords or unquantified deadlines detected in this message.
          </p>
        ) : (
          <ul className="space-y-2">
            {unclear.map((item) => {
              const isSelected =
                activeSpan?.start === item.span.start &&
                activeSpan?.end === item.span.end;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSpan(item.span)}
                    className={`group flex w-full items-start gap-2.5 rounded-[3px] px-1.5 py-1.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#fce8e6]' : 'hover:bg-[#f6ede5]'
                    }`}
                  >
                    {/* Proofreader insertion caret mark */}
                    <span
                      aria-hidden="true"
                      className="font-mono-doc mt-0.5 shrink-0 text-[12px] font-bold leading-none text-[#b53428]"
                    >
                      ^̲
                    </span>
                    <div className="flex-1 text-[13px] leading-snug">
                      <span className="font-mono-doc font-semibold text-[#1f1c18]">
                        &ldquo;{item.term}&rdquo;
                      </span>{' '}
                      <span className="text-[#4a4339]">— {item.reason}</span>
                    </div>
                    <span className="font-mono-doc shrink-0 text-[11px] text-[#8a4d45] group-hover:text-[#b53428]">
                      [chars {item.span.start}–{item.span.end}]
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* SECTION C: UNSETTLED DECISIONS */}
      <div>
        <div className="mb-2.5 flex items-baseline justify-between border-b border-[#dfd5c3] pb-1">
          <h3 className="font-display text-[11.5px] font-bold tracking-[0.08em] text-[#26221d] uppercase">
            C. Unsettled Decisions ({missing.length}) — Outstanding Client Agreement
          </h3>
          <span className="font-mono-doc text-[10px] text-[#7a7165]">
            CLICK TO RESOLVE IN BRIEF
          </span>
        </div>

        {missing.length === 0 ? (
          <p className="font-mono-doc py-2 text-[12px] italic text-[#216842]">
            ✓ Every core decision slot is explicitly covered in the client request.
          </p>
        ) : (
          <ul className="space-y-2">
            {missing.map((item, idx) => {
              const resolved = isSlotManuallyResolved(item.slot);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onJumpToMissingSlot(item.slot)}
                    className="group flex w-full items-baseline gap-2 rounded-[3px] px-1.5 py-1 text-left transition-colors hover:bg-[#f2ece0] cursor-pointer"
                  >
                    <span className="font-mono-doc w-6 shrink-0 text-[11px] text-[#7c7366]">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span
                      className={`text-[13px] font-medium ${
                        resolved ? 'text-[#216842] line-through' : 'text-[#1f1c18]'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mx-1 flex-1 border-b border-dotted border-[#c9bda7]"
                    />
                    {resolved ? (
                      <span className="font-mono-doc shrink-0 rounded-[2px] border border-[#216842] bg-[#eef8f1] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#216842] uppercase">
                        Resolved
                      </span>
                    ) : (
                      <span className="font-mono-doc shrink-0 rounded-[2px] border border-[#b53428] bg-[#fdf2f0] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#b53428] uppercase group-hover:bg-[#fce4e0]">
                        To Be Confirmed
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
