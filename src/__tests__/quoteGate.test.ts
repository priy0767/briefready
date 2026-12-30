import { describe, expect, it } from 'vitest';
import { SAMPLE_PRESETS } from '../data/samples';
import { analyzeRequest } from '../engine/analyzeRequest';
import { enforceQuoteGate, verifySpan } from '../engine/quoteGate';

describe('Stage 3 — Quote Gate Invariant', () => {
  it('accepts exact verbatim spans and rejects invented quotes', () => {
    const raw = 'Build a modern website with a menu page.';

    expect(
      verifySpan(raw, { start: 30, end: 39, quote: 'menu page' })
    ).toBe(true);

    // Invented quote not matching the slice
    expect(
      verifySpan(raw, { start: 30, end: 39, quote: 'contact form' })
    ).toBe(false);

    // Out-of-bounds indices
    expect(
      verifySpan(raw, { start: -1, end: 5, quote: 'Build' })
    ).toBe(false);
    expect(
      verifySpan(raw, { start: 35, end: 99, quote: 'page.' })
    ).toBe(false);
  });

  it('drops fabricated candidates before they can reach the UI', () => {
    const raw = 'Need a photo gallery ASAP.';
    const result = enforceQuoteGate(
      raw,
      [
        {
          id: 'valid',
          slot: 'deliverables',
          label: 'Photo gallery',
          category: 'Confirmed Deliverable',
          span: { start: 7, end: 20, quote: 'photo gallery' },
        },
        {
          id: 'hallucinated',
          slot: 'budget',
          label: '$2,000',
          category: 'Confirmed Budget',
          span: { start: 0, end: 6, quote: '$2,000' },
        },
      ],
      []
    );

    expect(result.confirmed).toHaveLength(1);
    expect(result.confirmed[0].id).toBe('valid');
    expect(result.report.rejectedCount).toBe(1);
  });

  it('maintains 100% verbatim span integrity across all built-in presets', () => {
    for (const preset of SAMPLE_PRESETS) {
      const analysis = analyzeRequest(preset.text);
      expect(analysis.gateReport.rejectedCount).toBe(0);
      expect(analysis.gateReport.integrityPercent).toBe(100);

      for (const item of analysis.confirmed) {
        expect(preset.text.slice(item.span.start, item.span.end)).toBe(
          item.span.quote
        );
      }
      for (const item of analysis.unclear) {
        expect(preset.text.slice(item.span.start, item.span.end)).toBe(
          item.span.quote
        );
      }
    }
  });
});
