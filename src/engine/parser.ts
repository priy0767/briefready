import type {
  ConfirmedCandidate,
  MissingItem,
  SlotKey,
  UnclearCandidate,
} from '../types/brief';
import {
  COMPLETENESS_SLOTS,
  DELIVERABLE_PATTERNS,
  STRUCTURED_SLOT_PATTERNS,
  VAGUE_TERM_RULES,
} from './lexicons';

function formatLabel(raw: string): string {
  const trimmed = raw.trim().replace(/^[,;:\-\s]+|[,;:\-\s]+$/g, '');
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Extracts explicit novel items from natural request clauses such as
 * "I need X, Y, and Z" or bulleted lines "- X" when not already covered
 * by curated taxonomy rules. Every span keeps exact [start, end] offsets.
 */
function extractClauseDeliverables(
  rawText: string,
  existingSpans: Array<{ start: number; end: number }>,
  vagueWordsLower: Set<string>
): ConfirmedCandidate[] {
  const candidates: ConfirmedCandidate[] = [];
  let seq = 1;

  const overlaps = (start: number, end: number) =>
    existingSpans.some((s) => start < s.end && end > s.start) ||
    candidates.some((c) => start < c.span.end && end > c.span.start);

  // 1. Bullet list items (e.g., "- Pricing calculator" or "* Booking screen")
  const bulletRegex = /(?:^|\n)\s*(?:[-*•]|\d+\.)\s+([^\n.!?]{3,65})/g;
  let match: RegExpExecArray | null;
  while ((match = bulletRegex.exec(rawText)) !== null) {
    const phrase = match[1].trim();
    if (!phrase || phrase.split(/\s+/).length > 8) continue;
    const phraseOffset = match[0].indexOf(phrase);
    const start = match.index + phraseOffset;
    const end = start + phrase.length;
    if (overlaps(start, end)) continue;
    if (vagueWordsLower.has(phrase.toLowerCase())) continue;

    candidates.push({
      id: `conf-bullet-${seq++}`,
      slot: 'deliverables',
      label: formatLabel(phrase),
      category: 'Confirmed Deliverable',
      span: {
        start,
        end,
        quote: rawText.slice(start, end),
        sourceId: 'initial',
      },
    });
  }

  // 2. Explicit list clauses: "I need ...", "we need ...", "must include ...", "should include ..."
  const clauseRegex = /\b(?:i\s+need|we\s+need|must\s+include|should\s+include|deliverables\s*:|features\s*:|pages\s*:)\s+([^.!\n?]{3,140})/gi;
  while ((match = clauseRegex.exec(rawText)) !== null) {
    const listBody = match[1];
    const bodyStart = match.index + match[0].indexOf(listBody);

    // Split on commas and " and " while keeping exact character positions
    const partRegex = /[^,]+/g;
    let partMatch: RegExpExecArray | null;
    while ((partMatch = partRegex.exec(listBody)) !== null) {
      const subParts = partMatch[0].split(/\band\b/i);
      let cursor = bodyStart + partMatch.index;

      for (const rawSub of subParts) {
        const subIndex = rawText.indexOf(rawSub, cursor);
        if (subIndex === -1) continue;
        cursor = subIndex + rawSub.length;

        // Strip leading articles ("a ", "an ", "the ") while preserving exact rawText slice
        const cleanedMatch = /^\s*(?:(?:a|an|the)\s+)?([A-Za-z0-9][A-Za-z0-9\s\-\/+]{2,42}?)\s*$/i.exec(
          rawSub
        );
        if (!cleanedMatch) continue;
        const phrase = cleanedMatch[1].trim();
        const wordCount = phrase.split(/\s+/).length;
        if (wordCount < 1 || wordCount > 6) continue;
        if (vagueWordsLower.has(phrase.toLowerCase())) continue;
        // Skip generic filler fragments
        if (/^(it|this|that|something|everything|website|site|app|project)$/i.test(phrase)) {
          continue;
        }

        const innerOffset = rawSub.indexOf(phrase);
        const start = subIndex + innerOffset;
        const end = start + phrase.length;
        if (overlaps(start, end)) continue;

        candidates.push({
          id: `conf-clause-${seq++}`,
          slot: 'deliverables',
          label: formatLabel(phrase),
          category: 'Confirmed Deliverable',
          span: {
            start,
            end,
            quote: rawText.slice(start, end),
            sourceId: 'initial',
          },
        });
      }
    }
  }

  return candidates;
}

export interface RawExtractionOutput {
  confirmedCandidates: ConfirmedCandidate[];
  unclearCandidates: UnclearCandidate[];
}

/**
 * Stage 2 — Deterministic Scope Linter:
 * Runs 100% locally in TypeScript without external APIs.
 */
export function extractCandidates(rawText: string): RawExtractionOutput {
  if (!rawText.trim()) {
    return { confirmedCandidates: [], unclearCandidates: [] };
  }

  const confirmedCandidates: ConfirmedCandidate[] = [];
  const unclearCandidates: UnclearCandidate[] = [];
  const vagueWordsLower = new Set<string>();

  let confIdx = 1;
  let uncIdx = 1;

  // 1. Detect vague / subjective / trap wording
  for (const rule of VAGUE_TERM_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const quote = rawText.slice(start, end);
      vagueWordsLower.add(quote.toLowerCase());

      unclearCandidates.push({
        id: `unc-${uncIdx++}`,
        slot: rule.slot,
        term: quote,
        category: rule.category,
        shortTag: rule.shortTag,
        reason: rule.reason,
        risk: rule.risk,
        questionPrompt: rule.questionPrompt,
        priority: rule.priority,
        span: {
          start,
          end,
          quote,
          sourceId: 'initial',
        },
      });
    }
  }

  // 2. Detect explicit deliverables & features from curated patterns
  for (const rule of DELIVERABLE_PATTERNS) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const quote = rawText.slice(start, end);

      confirmedCandidates.push({
        id: `conf-deliv-${confIdx++}`,
        slot: rule.slot,
        label: rule.normalize ? rule.normalize(quote) : formatLabel(quote),
        category: rule.category,
        span: {
          start,
          end,
          quote,
          sourceId: 'initial',
        },
      });
    }
  }

  // 3. Detect structured facts (page count, concrete timeline, budget, content owner, hosting, DoD)
  for (const rule of STRUCTURED_SLOT_PATTERNS) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawText)) !== null) {
      const rawSlice = match[0];
      const trimmed = rawSlice.trim();
      if (!trimmed) continue;
      const leadingSpaces = rawSlice.indexOf(trimmed);
      const start = match.index + leadingSpaces;
      const end = start + trimmed.length;
      const quote = rawText.slice(start, end);

      confirmedCandidates.push({
        id: `conf-slot-${confIdx++}`,
        slot: rule.slot,
        label: formatLabel(quote),
        category: rule.category,
        span: {
          start,
          end,
          quote,
          sourceId: 'initial',
        },
      });
    }
  }

  // 4. Detect novel deliverables in "I need A, B, and C" or bulleted clauses
  const existingSpans = [
    ...confirmedCandidates.map((c) => c.span),
    ...unclearCandidates.map((u) => u.span),
  ];
  const clauseCandidates = extractClauseDeliverables(
    rawText,
    existingSpans,
    vagueWordsLower
  );
  confirmedCandidates.push(...clauseCandidates);

  return {
    confirmedCandidates,
    unclearCandidates,
  };
}

/**
 * Identifies unsettled decisions across the core completeness schema.
 * Any slot without at least one verified Confirmed span is marked Missing -> "To be confirmed".
 */
export function computeMissingDecisions(
  rawText: string,
  confirmedSlots: Set<SlotKey>
): MissingItem[] {
  if (!rawText.trim()) return [];

  const missing: MissingItem[] = [];
  for (const spec of COMPLETENESS_SLOTS) {
    const isCovered =
      spec.slot === 'deliverables'
        ? confirmedSlots.has('deliverables') || confirmedSlots.has('features')
        : confirmedSlots.has(spec.slot);

    if (!isCovered) {
      missing.push({
        id: `miss-${spec.slot}`,
        slot: spec.slot,
        label: spec.label,
        description: spec.description,
        questionPrompt: spec.questionPrompt,
        priority: spec.priority,
        defaultValue: 'To be confirmed',
      });
    }
  }
  return missing;
}
