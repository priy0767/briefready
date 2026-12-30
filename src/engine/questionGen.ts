import type {
  ClientQuestion,
  MissingItem,
  QuestionPriority,
  SlotKey,
  UnclearItem,
} from '../types/brief';

const PRIORITY_RANK: Record<QuestionPriority, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
};

/**
 * Generates a short, deduplicated, severity-ranked list of client questions
 * directly linked to Unclear terms and Missing decisions.
 */
export function generateClientQuestions(
  unclear: UnclearItem[],
  missing: MissingItem[]
): ClientQuestion[] {
  const questions: ClientQuestion[] = [];
  const coveredSlots = new Set<SlotKey>();
  let idx = 1;

  // 1. Prioritize questions tied directly to unclear phrases in the client's message
  for (const item of unclear) {
    if (coveredSlots.has(item.slot) && item.slot !== 'deliverables') {
      continue;
    }
    coveredSlots.add(item.slot);
    questions.push({
      id: `q-unc-${idx++}`,
      priority: item.priority,
      text: item.questionPrompt,
      provenance: `Flagged unclear phrase "${item.term}" (${item.category.toLowerCase()})`,
      linkedSlot: item.slot,
      linkedSpan: item.span,
      included: true,
    });
  }

  // 2. Add questions for remaining Missing decisions not already asked via Unclear terms
  for (const miss of missing) {
    if (coveredSlots.has(miss.slot)) {
      continue;
    }
    coveredSlots.add(miss.slot);
    questions.push({
      id: `q-miss-${idx++}`,
      priority: miss.priority,
      text: miss.questionPrompt,
      provenance: `Missing decision: ${miss.label}`,
      linkedSlot: miss.slot,
      included: true,
    });
  }

  return questions.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
}
