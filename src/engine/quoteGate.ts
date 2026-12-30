import type {
  ConfirmedCandidate,
  ConfirmedItem,
  QuoteGateReport,
  SourceSpan,
  UnclearCandidate,
  UnclearItem,
} from '../types/brief';

/**
 * Stage 3 — Quote Gate Invariant:
 * Every Confirmed or Unclear claim MUST map to a verbatim [start, end] substring
 * inside the original pasted rawText. Any candidate failing this check is dropped.
 */
export function verifySpan(rawText: string, span: SourceSpan): boolean {
  if (
    !Number.isInteger(span.start) ||
    !Number.isInteger(span.end) ||
    span.start < 0 ||
    span.end > rawText.length ||
    span.start >= span.end ||
    span.quote.length === 0
  ) {
    return false;
  }
  return rawText.slice(span.start, span.end) === span.quote;
}

/**
 * Deduplicates overlapping candidates of the same list, favoring longer spans
 * so we do not double-count nested matches (e.g., "photo gallery" vs "gallery").
 */
function deduplicateOverlaps<T extends { span: SourceSpan }>(items: T[]): T[] {
  const sorted = [...items].sort((a, b) => {
    if (a.span.start !== b.span.start) return a.span.start - b.span.start;
    return (b.span.end - b.span.start) - (a.span.end - a.span.start);
  });

  const kept: T[] = [];
  for (const item of sorted) {
    const overlapsExisting = kept.some(
      (existing) =>
        item.span.start < existing.span.end && item.span.end > existing.span.start
    );
    if (!overlapsExisting) {
      kept.push(item);
    }
  }
  return kept;
}

export interface QuoteGateOutput {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  report: QuoteGateReport;
}

export function enforceQuoteGate(
  rawText: string,
  confirmedCandidates: ConfirmedCandidate[],
  unclearCandidates: UnclearCandidate[]
): QuoteGateOutput {
  let rejectedCount = 0;

  const validConfirmed: ConfirmedItem[] = [];
  for (const candidate of confirmedCandidates) {
    if (verifySpan(rawText, candidate.span)) {
      validConfirmed.push({ ...candidate, verified: true });
    } else {
      rejectedCount += 1;
    }
  }

  const validUnclear: UnclearItem[] = [];
  for (const candidate of unclearCandidates) {
    if (verifySpan(rawText, candidate.span)) {
      validUnclear.push({ ...candidate, verified: true });
    } else {
      rejectedCount += 1;
    }
  }

  const dedupedConfirmed = deduplicateOverlaps(validConfirmed);
  const dedupedUnclear = deduplicateOverlaps(validUnclear);

  // Remove any confirmed span that directly collides with a flagged unclear span
  // so the left-pane annotation layer never renders contradictory overlapping marks.
  const finalConfirmed = dedupedConfirmed.filter(
    (conf) =>
      !dedupedUnclear.some(
        (unc) =>
          unc.span.start >= conf.span.start && unc.span.end <= conf.span.end &&
          (unc.span.end - unc.span.start) === (conf.span.end - conf.span.start)
      )
  );

  const verifiedCount = finalConfirmed.length + dedupedUnclear.length;
  const totalCandidates = verifiedCount + rejectedCount;
  const integrityPercent =
    totalCandidates === 0 ? 100 : Math.round((verifiedCount / totalCandidates) * 100);

  return {
    confirmed: finalConfirmed,
    unclear: dedupedUnclear,
    report: {
      totalCandidates,
      verifiedCount,
      rejectedCount,
      integrityPercent,
    },
  };
}
