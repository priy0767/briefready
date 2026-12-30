import { describe, expect, it } from 'vitest';
import { SAMPLE_PRESETS } from '../data/samples';
import { analyzeRequest } from '../engine/analyzeRequest';

describe('Stage 2 — Deterministic Scope Linter', () => {
  it('audits the Bakery WhatsApp DM accurately without inventing missing details', () => {
    const bakery = SAMPLE_PRESETS[0].text;
    const result = analyzeRequest(bakery);

    const confirmedLabels = result.confirmed.map((c) => c.label.toLowerCase());
    expect(confirmedLabels).toContain('menu page');
    expect(confirmedLabels).toContain('photo gallery');
    expect(confirmedLabels).toContain('whatsapp order button');

    const unclearTerms = result.unclear.map((u) => u.term.toLowerCase());
    expect(unclearTerms).toContain('modern');
    expect(unclearTerms).toContain('asap');

    // Missing decisions must remain strictly "To be confirmed"
    const budgetField = result.briefFields.find((f) => f.slot === 'budget');
    const contentField = result.briefFields.find((f) => f.slot === 'contentOwner');
    expect(budgetField?.value).toBe('To be confirmed');
    expect(contentField?.value).toBe('To be confirmed');
    expect(result.questions.some((q) => q.priority === 'P0')).toBe(true);
  });

  it('extracts concrete budget, timeline, and payment features from the E-Commerce email', () => {
    const ecom = SAMPLE_PRESETS[1].text;
    const result = analyzeRequest(ecom);

    const budgetField = result.briefFields.find((f) => f.slot === 'budget');
    const timelineField = result.briefFields.find((f) => f.slot === 'timeline');
    expect(budgetField?.status).toBe('confirmed');
    expect(budgetField?.value).toContain('35,000');
    expect(timelineField?.status).toBe('confirmed');
    expect(timelineField?.value.toLowerCase()).toContain('3 weeks');
  });

  it('scores the Detailed Clinic Spec significantly higher in readiness', () => {
    const bakeryScore = analyzeRequest(SAMPLE_PRESETS[0].text).readinessPercent;
    const detailedScore = analyzeRequest(SAMPLE_PRESETS[2].text).readinessPercent;

    expect(detailedScore).toBeGreaterThan(bakeryScore);
    expect(detailedScore).toBeGreaterThanOrEqual(85);
  });

  it('extracts novel deliverables from natural clauses outside the fixed dictionary', () => {
    const custom = 'I need a calorie calculator and custom recipe filter.';
    const result = analyzeRequest(custom);
    const quotes = result.confirmed.map((c) => c.span.quote.toLowerCase());

    expect(quotes).toContain('calorie calculator');
    expect(quotes).toContain('custom recipe filter');
  });

  it('handles empty input and HTML/XSS payloads safely as plain text', () => {
    const empty = analyzeRequest('   ');
    expect(empty.confirmed).toHaveLength(0);
    expect(empty.missing).toHaveLength(0);
    expect(empty.readinessPercent).toBe(0);

    const xss = '<script>alert("xss")</script> Make a modern website ASAP.';
    const xssResult = analyzeRequest(xss);
    expect(xssResult.gateReport.rejectedCount).toBe(0);
    expect(xssResult.unclear.map((u) => u.term.toLowerCase())).toContain('asap');
  });

  it('extracts explicit technical constraints and role responsibilities verbatim', () => {
    const msg =
      'Build a mobile-only landing page with no WordPress and must use React and TypeScript. Developer handles SEO and client manages hosting. Designer will provide Figma mockups.';
    const result = analyzeRequest(msg);

    expect(result.gateReport.rejectedCount).toBe(0);
    expect(result.gateReport.integrityPercent).toBe(100);

    const constraints = result.confirmed
      .filter((c) => c.slot === 'constraints')
      .map((c) => c.span.quote.toLowerCase());
    expect(constraints).toContain('mobile-only');
    expect(constraints).toContain('no wordpress');
    expect(constraints.some((c) => c.includes('must use react and typescript'))).toBe(true);

    const responsibilities = result.confirmed
      .filter((c) => c.slot === 'responsibilities')
      .map((c) => c.span.quote.toLowerCase());
    expect(responsibilities.some((r) => r.includes('developer handles seo'))).toBe(true);
    expect(responsibilities.some((r) => r.includes('client manages hosting'))).toBe(true);
    expect(responsibilities.some((r) => r.includes('designer will provide figma mockups'))).toBe(true);

    const constraintsField = result.briefFields.find((f) => f.slot === 'constraints');
    const respField = result.briefFields.find((f) => f.slot === 'responsibilities');
    expect(constraintsField?.status).toBe('confirmed');
    expect(respField?.status).toBe('confirmed');
  });
});
