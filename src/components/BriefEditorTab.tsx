import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { BriefField, ChecklistItem, SlotKey, SourceSpan } from '../types/brief';

interface BriefEditorTabProps {
  projectTitle: string;
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  focusedSlot: SlotKey | null;
  onProjectTitleChange: (title: string) => void;
  onUpdateField: (slot: SlotKey, value: string) => void;
  onResetField: (slot: SlotKey) => void;
  onToggleChecklistItem: (id: string) => void;
  onEditChecklistItem: (id: string, text: string) => void;
  onAddChecklistItem: (text: string) => void;
  onDeleteChecklistItem: (id: string) => void;
  onSelectSpan: (span: SourceSpan) => void;
  onCopyBriefMarkdown: () => void;
  onCopyBriefPlain: () => void;
  copiedMode: string | null;
}

export const BriefEditorTab: React.FC<BriefEditorTabProps> = ({
  projectTitle,
  briefFields,
  checklist,
  focusedSlot,
  onProjectTitleChange,
  onUpdateField,
  onResetField,
  onToggleChecklistItem,
  onEditChecklistItem,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onSelectSpan,
  onCopyBriefMarkdown,
  onCopyBriefPlain,
  copiedMode,
}) => {
  const [newItemText, setNewItemText] = useState('');
  const fieldRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!focusedSlot) return;
    const input = fieldRefs.current[focusedSlot];
    if (input) {
      input.focus();
      input.select();
    }
  }, [focusedSlot]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    onAddChecklistItem(newItemText.trim());
    setNewItemText('');
  };

  return (
    <div className="animate-ledger-in space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd5c3] pb-3">
        <div className="min-w-[200px] flex-1">
          <label
            htmlFor="brief-project-title"
            className="font-mono-doc block text-[10px] font-semibold tracking-wider text-[#7a7165] uppercase"
          >
            Draft Brief Title (Editable)
          </label>
          <input
            id="brief-project-title"
            type="text"
            value={projectTitle}
            onChange={(e) => onProjectTitleChange(e.target.value)}
            className="font-display mt-0.5 w-full border-b border-dashed border-[#bfb39d] bg-transparent pb-0.5 text-[16px] font-bold text-[#1f1c18] outline-none focus:border-[#1f1c18]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopyBriefPlain}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#cfc3ae] bg-[#f6f1e5] px-2.5 py-1.5 text-[11px] font-medium text-[#26221d] hover:bg-[#ebe3d2] cursor-pointer"
          >
            {copiedMode === 'brief-plain' ? (
              <Check className="h-3.5 w-3.5 text-[#216842]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedMode === 'brief-plain' ? 'Copied Text' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={onCopyBriefMarkdown}
            className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#1f1c18] px-3 py-1.5 text-[11px] font-semibold text-[#fbf8f1] hover:bg-[#353029] cursor-pointer"
          >
            {copiedMode === 'brief-md' ? (
              <Check className="h-3.5 w-3.5 text-[#7ee2a8]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedMode === 'brief-md' ? 'Copied Markdown' : 'Copy Markdown'}
          </button>
        </div>
      </div>

      {/* Editable Specification Fields — Unresolved fields strictly marked "To be confirmed" */}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="font-display text-[11.5px] font-bold tracking-[0.08em] text-[#26221d] uppercase">
            1. Editable Specification Fields
          </h3>
          <span className="font-mono-doc text-[10px] text-[#7a7165]">
            UNSETTLED FIELDS LOCKED TO &ldquo;TO BE CONFIRMED&rdquo;
          </span>
        </div>

        <div className="divide-y divide-[#e6decb] border-y border-[#d8cdba]">
          {briefFields.map((field) => {
            const isTbc =
              field.status === 'tbc' ||
              field.value.trim().toLowerCase() === 'to be confirmed';

            return (
              <div
                key={field.slot}
                className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:gap-3"
              >
                <div className="w-full shrink-0 sm:w-[195px]">
                  <div className="text-[12px] font-semibold text-[#26221d]">
                    {field.label}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {field.status === 'confirmed' && (
                      <span className="font-mono-doc rounded-[2px] border border-[#216842]/40 bg-[#eef8f1] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#216842] uppercase">
                        Confirmed
                      </span>
                    )}
                    {field.status === 'edited' && (
                      <span className="font-mono-doc rounded-[2px] border border-[#544b3f]/40 bg-[#f0e9db] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#453e35] uppercase">
                        Edited
                      </span>
                    )}
                    {isTbc && (
                      <span className="font-mono-doc rounded-[2px] border border-[#b53428]/60 bg-[#fdf2f0] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#b53428] uppercase">
                        TBC
                      </span>
                    )}
                    {field.quotes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onSelectSpan(field.quotes[0])}
                        className="font-mono-doc text-[10px] text-[#216842] underline decoration-dotted hover:text-[#164a2e] cursor-pointer"
                      >
                        cite [{field.quotes[0].start}–{field.quotes[0].end}]
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 items-center gap-1.5">
                  <input
                    ref={(el) => {
                      fieldRefs.current[field.slot] = el;
                    }}
                    type="text"
                    aria-label={field.label}
                    value={field.value}
                    onChange={(e) => onUpdateField(field.slot, e.target.value)}
                    className={`font-mono-doc w-full rounded-[3px] border px-2.5 py-1.5 text-[12.5px] outline-none transition-colors ${
                      isTbc
                        ? 'border-[#e4c2be] bg-[#fff9f8] text-[#9b2c22] focus:border-[#b53428]'
                        : 'border-[#d8cdba] bg-[#fffdf8] text-[#1f1c18] focus:border-[#26221d]'
                    }`}
                  />
                  {field.value !== field.extractedValue && (
                    <button
                      type="button"
                      onClick={() => onResetField(field.slot)}
                      title="Reset to extracted value"
                      className="rounded-[3px] border border-[#d4c8b4] p-1.5 text-[#6d6458] hover:bg-[#efe8d8] hover:text-[#1f1c18] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deliverables Checklist */}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="font-display text-[11.5px] font-bold tracking-[0.08em] text-[#26221d] uppercase">
            2. Deliverables Checklist ({checklist.length})
          </h3>
          <span className="font-mono-doc text-[10px] text-[#7a7165]">
            CONFIRMED ITEMS ONLY · EDIT OR ADD
          </span>
        </div>

        <div className="space-y-1.5">
          {checklist.length === 0 && (
            <p className="font-mono-doc rounded-[3px] border border-dashed border-[#d4c8b4] bg-[#f7f2e7] px-3 py-2.5 text-[12px] text-[#7a7165]">
              No explicit deliverables extracted yet — add confirmed items below once the client replies.
            </p>
          )}

          {checklist.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2 rounded-[3px] border border-[#dfd5c3] bg-[#fffdf8] px-2.5 py-1.5"
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => onToggleChecklistItem(item.id)}
                className="h-4 w-4 accent-[#216842] cursor-pointer"
              />
              <input
                type="text"
                value={item.text}
                onChange={(e) => onEditChecklistItem(item.id, e.target.value)}
                className={`flex-1 bg-transparent text-[13px] outline-none ${
                  item.done ? 'text-[#847b6e] line-through' : 'text-[#1f1c18]'
                }`}
              />
              {item.span && (
                <button
                  type="button"
                  onClick={() => onSelectSpan(item.span!)}
                  className="hidden font-mono-doc shrink-0 rounded-[2px] bg-[#eef8f1] px-1.5 py-0.5 text-[10px] text-[#216842] hover:bg-[#dcf2e3] sm:inline cursor-pointer"
                >
                  &ldquo;{item.span.quote}&rdquo;
                </button>
              )}
              <button
                type="button"
                onClick={() => onDeleteChecklistItem(item.id)}
                title="Remove deliverable"
                className="p-1 text-[#968c7d] hover:text-[#b53428] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdd} className="mt-2.5 flex items-center gap-2">
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add a confirmed deliverable after client reply..."
            className="font-mono-doc flex-1 rounded-[3px] border border-dashed border-[#c8bca6] bg-[#faf6ee] px-3 py-1.5 text-[12px] text-[#1f1c18] outline-none focus:border-[#26221d] focus:bg-[#fffdf8]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-[3px] border border-[#26221d] bg-[#26221d] px-3 py-1.5 text-[11.5px] font-semibold text-[#fbf8f1] hover:bg-[#3a342c] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
    </div>
  );
};
