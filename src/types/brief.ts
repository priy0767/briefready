export type AuditStatus = 'confirmed' | 'unclear' | 'missing';

export type QuestionPriority = 'P0' | 'P1' | 'P2';

export type SlotKey =
  | 'deliverables'
  | 'features'
  | 'timeline'
  | 'style'
  | 'contentOwner'
  | 'hostingDomain'
  | 'pageCount'
  | 'budget'
  | 'constraints'
  | 'responsibilities'
  | 'definitionOfDone';

export interface SourceSpan {
  /** Exact 0-based inclusive start character index in rawText */
  start: number;
  /** Exact 0-based exclusive end character index in rawText */
  end: number;
  /** Verbatim substring equal to rawText.slice(start, end) */
  quote: string;
  /** Reserved for Round 3 Closed-Loop Client Reply Diffing */
  sourceId?: string;
}

export interface ConfirmedCandidate {
  id: string;
  slot: SlotKey;
  label: string;
  category: string;
  span: SourceSpan;
}

export interface ConfirmedItem extends ConfirmedCandidate {
  verified: true;
}

export interface UnclearCandidate {
  id: string;
  slot: SlotKey;
  term: string;
  category: string;
  shortTag: string;
  reason: string;
  risk: string;
  questionPrompt: string;
  priority: QuestionPriority;
  span: SourceSpan;
}

export interface UnclearItem extends UnclearCandidate {
  verified: true;
}

export interface MissingItem {
  id: string;
  slot: SlotKey;
  label: string;
  description: string;
  questionPrompt: string;
  priority: QuestionPriority;
  defaultValue: 'To be confirmed';
}

export interface BriefField {
  slot: SlotKey;
  label: string;
  value: string;
  extractedValue: string;
  status: 'confirmed' | 'tbc' | 'edited';
  quotes: SourceSpan[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  source: 'confirmed' | 'manual';
  span?: SourceSpan;
}

export interface ClientQuestion {
  id: string;
  priority: QuestionPriority;
  text: string;
  provenance: string;
  linkedSlot: SlotKey;
  linkedSpan?: SourceSpan;
  included: boolean;
}

export interface QuoteGateReport {
  totalCandidates: number;
  verifiedCount: number;
  rejectedCount: number;
  integrityPercent: number;
}

export interface AnalysisResult {
  rawText: string;
  wordCount: number;
  charCount: number;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  gateReport: QuoteGateReport;
  readinessPercent: number;
}

export interface SamplePreset {
  id: string;
  code: string;
  title: string;
  channel: string;
  clientLabel: string;
  receivedAt: string;
  text: string;
}

export type ActiveTab = 'audit' | 'brief' | 'questions';
