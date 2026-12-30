import type {
  AnalysisResult,
  BriefField,
  ChecklistItem,
  SlotKey,
} from '../types/brief';
import { COMPLETENESS_SLOTS } from './lexicons';
import { computeMissingDecisions, extractCandidates } from './parser';
import { generateClientQuestions } from './questionGen';
import { enforceQuoteGate } from './quoteGate';

const BRIEF_FIELD_ORDER: Array<{ slot: SlotKey; label: string }> = [
  { slot: 'deliverables', label: 'Confirmed Deliverables' },
  { slot: 'features', label: 'Explicit Features & Integrations' },
  { slot: 'timeline', label: 'Target Deadline / Timeline' },
  { slot: 'contentOwner', label: 'Content & Photo Ownership' },
  { slot: 'pageCount', label: 'Total Page / Screen Count' },
  { slot: 'hostingDomain', label: 'Domain & Hosting Setup' },
  { slot: 'budget', label: 'Budget & Commercial Terms' },
  { slot: 'constraints', label: 'Technical & Scope Constraints' },
  { slot: 'responsibilities', label: 'Roles & Responsibilities' },
  { slot: 'style', label: 'Visual Style & References' },
  { slot: 'definitionOfDone', label: 'Definition of Done' },
];

export function analyzeRequest(rawText: string): AnalysisResult {
  const trimmed = rawText.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const charCount = rawText.length;

  // Stage 2: Local Deterministic Parser
  const { confirmedCandidates, unclearCandidates } = extractCandidates(rawText);

  // Stage 3: Strict Substring Quote Gate
  const { confirmed, unclear, report } = enforceQuoteGate(
    rawText,
    confirmedCandidates,
    unclearCandidates
  );

  const confirmedSlots = new Set<SlotKey>(confirmed.map((c) => c.slot));

  // Missing Decisions across Completeness Schema
  const missing = computeMissingDecisions(rawText, confirmedSlots);

  // Build Editable Brief Fields — NEVER invent values for unsettled slots
  const briefFields: BriefField[] = BRIEF_FIELD_ORDER.map(({ slot, label }) => {
    const slotItems = confirmed.filter((c) => c.slot === slot);
    if (slotItems.length > 0) {
      const value = slotItems.map((i) => i.label).join(', ');
      return {
        slot,
        label,
        value,
        extractedValue: value,
        status: 'confirmed',
        quotes: slotItems.map((i) => i.span),
      };
    }
    return {
      slot,
      label,
      value: 'To be confirmed',
      extractedValue: 'To be confirmed',
      status: 'tbc',
      quotes: [],
    };
  });

  // Build Deliverables Checklist from confirmed deliverables & features only
  const checklist: ChecklistItem[] = confirmed
    .filter((c) => c.slot === 'deliverables' || c.slot === 'features')
    .map((item, index) => ({
      id: `chk-${index + 1}-${item.span.start}`,
      text: item.label,
      done: false,
      source: 'confirmed',
      span: item.span,
    }));

  // Build Prioritized Client Questions
  const questions = generateClientQuestions(unclear, missing);

  // Compute Readiness Percentage across required completeness slots
  const totalSlots = COMPLETENESS_SLOTS.length;
  const resolvedSlots = totalSlots - missing.length;
  const baseRatio = Math.round((resolvedSlots / totalSlots) * 100);
  const deliverableBonus = Math.min(
    confirmed.filter((c) => c.slot === 'deliverables' || c.slot === 'features').length * 4,
    12
  );
  const unclearPenalty = Math.min(unclear.length * 3, 12);
  const rawScore = trimmed
    ? Math.max(6, Math.min(100, baseRatio + (missing.length > 0 ? deliverableBonus : 0) - unclearPenalty))
    : 0;
  const readinessPercent = missing.length === 0 && unclear.length === 0 ? 100 : rawScore;

  return {
    rawText,
    wordCount,
    charCount,
    confirmed,
    unclear,
    missing,
    briefFields,
    checklist,
    questions,
    gateReport: report,
    readinessPercent,
  };
}
