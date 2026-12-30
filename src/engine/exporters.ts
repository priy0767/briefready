import type {
  AnalysisResult,
  BriefField,
  ChecklistItem,
  ClientQuestion,
} from '../types/brief';

export function formatQuestionsWhatsApp(
  questions: ClientQuestion[],
  clientLabel = 'there'
): string {
  const active = questions.filter((q) => q.included && q.text.trim().length > 0);
  if (active.length === 0) {
    return 'Hi! Everything looks clear from your message — no open questions right now.';
  }

  const greeting =
    clientLabel &&
    clientLabel !== 'Custom Paste' &&
    clientLabel !== 'Custom Client'
      ? `Hi! Thanks for sharing the details for the ${clientLabel.toLowerCase()} project.`
      : 'Hi! Thanks for reaching out with your project details.';

  const lines = [
    greeting,
    'Before I lock in the exact quote and timeline, could you confirm these quick points?',
    '',
    ...active.map((q, idx) => `${idx + 1}. [${q.priority}] ${q.text.trim()}`),
    '',
    'Once confirmed, I will share the final timeline and deliverable breakdown right away.',
  ];

  return lines.join('\n');
}

export function formatQuestionsPlain(questions: ClientQuestion[]): string {
  const active = questions.filter((q) => q.included && q.text.trim().length > 0);
  return active
    .map((q, idx) => `${idx + 1}. (${q.priority}) ${q.text.trim()}`)
    .join('\n');
}

export function formatBriefMarkdown(
  projectTitle: string,
  rawText: string,
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  questions: ClientQuestion[]
): string {
  const lines: string[] = [
    `# Project Brief: ${projectTitle || 'Untitled Request'}`,
    '',
    '## Original Client Request (Quoted Verbatim)',
    `> ${rawText.trim().replace(/\n/g, '\n> ')}`,
    '',
    '## Scope Specification',
  ];

  for (const field of briefFields) {
    const badge =
      field.status === 'confirmed'
        ? '[Confirmed]'
        : field.status === 'edited'
          ? '[Confirmed / Edited]'
          : '[To be confirmed]';
    const quoteSuffix =
      field.quotes.length > 0
        ? ` _(quoted: ${field.quotes.map((q) => `"${q.quote}"`).join(', ')})_`
        : '';
    lines.push(`- **${field.label}:** ${field.value} ${badge}${quoteSuffix}`);
  }

  lines.push('', '## Deliverables Checklist');
  if (checklist.length === 0) {
    lines.push('- [ ] To be confirmed (no explicit deliverables confirmed yet)');
  } else {
    for (const item of checklist) {
      const box = item.done ? '[x]' : '[ ]';
      const quoteNote = item.span ? ` _(from "${item.span.quote}")_` : '';
      lines.push(`- ${box} ${item.text}${quoteNote}`);
    }
  }

  const activeQuestions = questions.filter((q) => q.included && q.text.trim());
  if (activeQuestions.length > 0) {
    lines.push('', '## Open Questions for Client');
    activeQuestions.forEach((q, idx) => {
      lines.push(`${idx + 1}. **[${q.priority}]** ${q.text.trim()}`);
    });
  }

  lines.push('', '---', '_Generated locally with BriefReady (Quote-Verified, Zero Invented Facts)_');
  return lines.join('\n');
}

export function formatBriefPlainText(
  projectTitle: string,
  rawText: string,
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  questions: ClientQuestion[]
): string {
  const lines: string[] = [
    `PROJECT BRIEF: ${(projectTitle || 'Untitled Request').toUpperCase()}`,
    '='.repeat(48),
    '',
    'ORIGINAL REQUEST:',
    `"${rawText.trim()}"`,
    '',
    'SPECIFICATION SUMMARY:',
    ...briefFields.map(
      (f) =>
        `- ${f.label}: ${f.value} (${
          f.status === 'tbc' ? 'To be confirmed' : 'Confirmed'
        })`
    ),
    '',
    'DELIVERABLES CHECKLIST:',
    ...(checklist.length > 0
      ? checklist.map((c) => `[${c.done ? 'x' : ' '}] ${c.text}`)
      : ['[ ] To be confirmed']),
  ];

  const activeQuestions = questions.filter((q) => q.included && q.text.trim());
  if (activeQuestions.length > 0) {
    lines.push(
      '',
      'QUESTIONS FOR CLIENT:',
      ...activeQuestions.map((q, idx) => `${idx + 1}. [${q.priority}] ${q.text.trim()}`)
    );
  }

  return lines.join('\n');
}

export function formatAnalysisJson(
  projectTitle: string,
  result: AnalysisResult,
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  questions: ClientQuestion[]
): string {
  return JSON.stringify(
    {
      tool: 'BriefReady Scope Linter v1.0',
      team: 'Team Altai — Priyanshu Soni',
      projectTitle,
      quoteGate: result.gateReport,
      rawText: result.rawText,
      confirmed: result.confirmed,
      unclear: result.unclear,
      missing: result.missing,
      editableBrief: briefFields,
      deliverablesChecklist: checklist,
      clientQuestions: questions,
    },
    null,
    2
  );
}
