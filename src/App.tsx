import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  FilePlus2,
  Scissors,
  ShieldCheck,
} from 'lucide-react';
import { AuditLedgerTab } from './components/AuditLedgerTab';
import { BriefEditorTab } from './components/BriefEditorTab';
import { QuestionsTab } from './components/QuestionsTab';
import { ReadinessRuler } from './components/ReadinessRuler';
import { SourcePane } from './components/SourcePane';
import { SAMPLE_PRESETS } from './data/samples';
import { analyzeRequest } from './engine/analyzeRequest';
import {
  formatAnalysisJson,
  formatBriefMarkdown,
  formatBriefPlainText,
  formatQuestionsPlain,
  formatQuestionsWhatsApp,
} from './engine/exporters';
import type {
  ActiveTab,
  BriefField,
  ChecklistItem,
  ClientQuestion,
  SlotKey,
  SourceSpan,
} from './types/brief';

const STORAGE_KEY = 'briefready_workspace_v1';

interface SavedWorkspace {
  presetId: string;
  rawText: string;
  projectTitle: string;
}

function loadInitialWorkspace(): SavedWorkspace {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<SavedWorkspace>;
      if (typeof parsed.rawText === 'string' && parsed.rawText.trim().length > 0) {
        return {
          presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'custom',
          rawText: parsed.rawText,
          projectTitle:
            typeof parsed.projectTitle === 'string'
              ? parsed.projectTitle
              : 'Project Scope Brief',
        };
      }
    }
  } catch {
    // Ignore storage read errors in restricted browsers
  }

  return {
    presetId: SAMPLE_PRESETS[0].id,
    rawText: SAMPLE_PRESETS[0].text,
    projectTitle: SAMPLE_PRESETS[0].title,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialWorkspace(), []);

  const [presetId, setPresetId] = useState<string>(initial.presetId);
  const [rawText, setRawText] = useState<string>(initial.rawText);
  const [projectTitle, setProjectTitle] = useState<string>(initial.projectTitle);
  const [activeTab, setActiveTab] = useState<ActiveTab>('audit');
  const [isEditingRaw, setIsEditingRaw] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [activeSpan, setActiveSpan] = useState<SourceSpan | null>(null);
  const [focusedSlot, setFocusedSlot] = useState<SlotKey | null>(null);
  const [copiedMode, setCopiedMode] = useState<string | null>(null);

  // Run deterministic Stage 2 Parser + Stage 3 Quote Gate
  const analysis = useMemo(() => analyzeRequest(rawText), [rawText]);

  // Editable state seeded from verified analysis whenever rawText changes
  const [briefFields, setBriefFields] = useState<BriefField[]>(analysis.briefFields);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(analysis.checklist);
  const [questions, setQuestions] = useState<ClientQuestion[]>(analysis.questions);

  useEffect(() => {
    setBriefFields(analysis.briefFields);
    setChecklist(analysis.checklist);
    setQuestions(analysis.questions);
    setActiveSpan(null);
  }, [analysis]);

  // Persist workspace safely to browser localStorage
  useEffect(() => {
    try {
      const payload: SavedWorkspace = { presetId, rawText, projectTitle };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota/private-mode storage errors
    }
  }, [presetId, rawText, projectTitle]);

  const currentPreset = SAMPLE_PRESETS.find((p) => p.id === presetId);
  const channel = currentPreset?.channel ?? 'Pasted Message';
  const clientLabel = currentPreset?.clientLabel ?? 'Custom Client';
  const receivedAt = currentPreset?.receivedAt ?? 'Just now';

  // Live readiness & open-gap counts update dynamically as user resolves TBC fields
  const liveOpenGaps = useMemo(() => {
    const resolvedMissing = analysis.missing.filter((m) => {
      const field = briefFields.find((f) => f.slot === m.slot);
      return field && field.status === 'edited' && field.value.trim().toLowerCase() !== 'to be confirmed';
    }).length;
    return Math.max(0, analysis.missing.length - resolvedMissing);
  }, [analysis.missing, briefFields]);

  const liveReadinessPercent = useMemo(() => {
    if (!rawText.trim()) return 0;
    const totalCoreSlots = 7;
    const resolvedCoreSlots = Math.max(0, totalCoreSlots - liveOpenGaps);
    const unclearPenalty = Math.min(analysis.unclear.length * 3, 12);
    if (liveOpenGaps === 0 && analysis.unclear.length === 0) return 100;
    const base = Math.round((resolvedCoreSlots / totalCoreSlots) * 100);
    if (liveOpenGaps === 0) return Math.max(88, 100 - unclearPenalty);
    const deliverableBonus = Math.min(
      analysis.confirmed.filter((c) => c.slot === 'deliverables' || c.slot === 'features').length * 4,
      12
    );
    return Math.max(6, Math.min(95, base + deliverableBonus - unclearPenalty));
  }, [rawText, analysis.confirmed, analysis.unclear.length, liveOpenGaps]);

  const triggerScanAnimation = useCallback(() => {
    setIsScanning(true);
    window.setTimeout(() => setIsScanning(false), 540);
  }, []);

  const handleSelectPreset = (id: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(preset.id);
    setRawText(preset.text);
    setProjectTitle(preset.title);
    setIsEditingRaw(false);
    setActiveSpan(null);
    triggerScanAnimation();
  };

  const handleRawTextChange = (nextText: string) => {
    setPresetId('custom');
    setRawText(nextText);
    if (projectTitle === SAMPLE_PRESETS[0].title || projectTitle === SAMPLE_PRESETS[1].title || projectTitle === SAMPLE_PRESETS[2].title) {
      setProjectTitle('Custom Client Brief');
    }
  };

  const handleRunScan = () => {
    setIsEditingRaw(false);
    triggerScanAnimation();
  };

  const handleCopy = async (text: string, mode: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard contexts
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedMode(mode);
    window.setTimeout(() => setCopiedMode(null), 1800);
  };

  const handleExportMarkdownFile = () => {
    const md = formatBriefMarkdown(
      projectTitle,
      rawText,
      briefFields,
      checklist,
      questions
    );
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'briefready'}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJsonFile = () => {
    const jsonStr = formatAnalysisJson(
      projectTitle,
      analysis,
      briefFields,
      checklist,
      questions
    );
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'briefready'}-audit.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateField = (slot: SlotKey, value: string) => {
    setBriefFields((prev) =>
      prev.map((field) => {
        if (field.slot !== slot) return field;
        const normalized = value.trim().toLowerCase();
        const isTbc = normalized === '' || normalized === 'to be confirmed';
        return {
          ...field,
          value,
          status: isTbc
            ? 'tbc'
            : value === field.extractedValue && field.quotes.length > 0
              ? 'confirmed'
              : 'edited',
        };
      })
    );
  };

  const handleResetField = (slot: SlotKey) => {
    setBriefFields((prev) =>
      prev.map((field) =>
        field.slot === slot
          ? {
              ...field,
              value: field.extractedValue,
              status: field.quotes.length > 0 ? 'confirmed' : 'tbc',
            }
          : field
      )
    );
  };

  const handleJumpToMissingSlot = (slot: SlotKey) => {
    setActiveTab('brief');
    setFocusedSlot(slot);
    window.setTimeout(() => setFocusedSlot(null), 600);
  };

  const handleSelectSpan = (span: SourceSpan) => {
    setIsEditingRaw(false);
    setActiveSpan(span);
  };

  // Top P0 / P1 preview lines for the perforated tear-off slip
  const topSlipQuestions = questions.filter((q) => q.included).slice(0, 3);
  const p0Slip = topSlipQuestions.filter((q) => q.priority === 'P0');
  const p1Slip = topSlipQuestions.filter((q) => q.priority !== 'P0');

  return (
    <div className="desk-surface min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1380px] space-y-6">
        {/* TOP NAVIGATION BAR */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[#d4c8b4] bg-[#fbf8f1] px-4 py-3 shadow-[0_3px_12px_rgba(45,36,22,0.06)]">
          {/* Brand Stamp */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border-2 border-[#b53428] bg-[#fdf3f2] text-[#b53428]">
              <CheckSquare className="h-5 w-5 stroke-[2.3]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-[18px] font-bold tracking-tight text-[#1f1c18]">
                  BriefReady
                </h1>
                <span className="font-mono-doc rounded-[2px] border border-[#c6b59f] bg-[#f4eee2] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#b53428] uppercase">
                  Scope Linter v1.0
                </span>
              </div>
              <p className="text-[11px] text-[#6d6458]">
                Team Altai · Priyanshu Soni (Solo)
              </p>
            </div>
          </div>

          {/* Preset Selector Cards */}
          <nav
            aria-label="Sample client requests"
            className="flex flex-wrap items-center gap-2"
          >
            {SAMPLE_PRESETS.map((preset) => {
              const active = presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`rounded-[4px] border px-3 py-1.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#b53428] bg-[#f4ede0] shadow-[inset_0_-2px_0_#b53428]'
                      : 'border-[#d8cdba] bg-[#faf7f0] hover:bg-[#f2ebdd]'
                  }`}
                >
                  <span className="font-mono-doc block text-[9.5px] font-semibold text-[#7c7366]">
                    [{preset.code}]
                  </span>
                  <span className="block text-[12px] font-semibold text-[#1f1c18]">
                    {preset.title}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setPresetId('custom');
                setRawText('');
                setProjectTitle('Custom Client Brief');
                setIsEditingRaw(true);
                setActiveSpan(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[4px] border border-dashed px-3 py-2 text-[12px] font-semibold transition-colors cursor-pointer ${
                presetId === 'custom'
                  ? 'border-[#b53428] bg-[#fdf3f2] text-[#b53428]'
                  : 'border-[#b9ab94] bg-[#faf7f0] text-[#453e35] hover:border-[#26221d] hover:bg-[#f2ebdd]'
              }`}
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Paste Custom
            </button>
          </nav>

          {/* Right Integrity & Export Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              title="Every Confirmed and Unclear item is verified verbatim against rawText"
              className="hidden items-center gap-1.5 rounded-[4px] border border-[#cadac9] bg-[#f0f7f1] px-2.5 py-1.5 sm:flex"
            >
              <ShieldCheck className="h-4 w-4 text-[#216842]" />
              <div className="leading-tight">
                <div className="font-mono-doc text-[10.5px] font-semibold text-[#216842]">
                  Scope Integrity: {analysis.gateReport.integrityPercent}%
                </div>
                <div className="text-[9.5px] text-[#516d59]">Quote-Verified</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportMarkdownFile}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#cfc3ae] bg-[#fbf8f1] px-3 py-2 text-[12px] font-medium text-[#26221d] transition-colors hover:bg-[#efe8d8] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export .md
            </button>

            <button
              type="button"
              onClick={handleExportJsonFile}
              title="Download structured Quote-Gate JSON audit"
              className="hidden items-center gap-1.5 rounded-[4px] border border-[#cfc3ae] bg-[#fbf8f1] px-2.5 py-2 font-mono-doc text-[11px] font-medium text-[#5c5449] transition-colors hover:bg-[#efe8d8] xl:inline-flex cursor-pointer"
            >
              JSON
            </button>

            <button
              type="button"
              onClick={() =>
                handleCopy(
                  formatBriefMarkdown(
                    projectTitle,
                    rawText,
                    briefFields,
                    checklist,
                    questions
                  ),
                  'top-brief'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1f1c18] px-3.5 py-2 text-[12px] font-semibold text-[#fbf8f1] transition-colors hover:bg-[#36312a] cursor-pointer"
            >
              {copiedMode === 'top-brief' ? (
                <Check className="h-3.5 w-3.5 text-[#7ee2a8]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedMode === 'top-brief' ? 'Brief Copied!' : 'Copy Full Brief'}
            </button>
          </div>
        </header>

        {/* MAIN SPLIT-SCREEN STUDIO WORKSPACE */}
        <main className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* LEFT PANE: RAW CLIENT INTAKE CLIPBOARD */}
          <div className="flex flex-col pt-3 lg:col-span-6">
            <SourcePane
              rawText={rawText}
              channel={channel}
              clientLabel={clientLabel}
              receivedAt={receivedAt}
              wordCount={analysis.wordCount}
              confirmed={analysis.confirmed}
              unclear={analysis.unclear}
              gateReport={analysis.gateReport}
              isEditingRaw={isEditingRaw}
              isScanning={isScanning}
              activeSpan={activeSpan}
              onToggleEdit={setIsEditingRaw}
              onRawTextChange={handleRawTextChange}
              onRunScan={handleRunScan}
              onSelectSpan={handleSelectSpan}
              onClearText={() => {
                setPresetId('custom');
                setRawText('');
                setProjectTitle('Untitled Project Brief');
              }}
            />
          </div>

          {/* RIGHT PANE: MANILA FOLDER SPECIFICATION LEDGER */}
          <div className="flex flex-col lg:col-span-6">
            {/* Physical Die-Cut Manila Folder Tabs */}
            <div
              role="tablist"
              aria-label="Specification ledger views"
              className="flex items-end gap-1 pl-2"
            >
              {[
                {
                  id: 'audit' as ActiveTab,
                  label: '01. AUDIT LEDGER',
                },
                {
                  id: 'brief' as ActiveTab,
                  label: '02. EDITABLE BRIEF',
                },
                {
                  id: 'questions' as ActiveTab,
                  label: `03. CLIENT QUESTIONS (${questions.filter((q) => q.included).length})`,
                },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`font-mono-doc relative rounded-t-[7px] border border-b-0 px-3.5 py-2 text-[11px] font-semibold tracking-wider transition-colors cursor-pointer sm:px-4 ${
                      isActive
                        ? 'z-10 -mb-[1px] border-[#cfc4b0] bg-[#fbf8f1] text-[#1f1c18]'
                        : 'border-[#d6cab5] bg-[#ede5d4] text-[#6d6458] hover:bg-[#e7dec9]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Manila Folder Body */}
            <section className="flex flex-1 flex-col rounded-[6px] rounded-tl-none border border-[#cfc4b0] bg-[#fbf8f1] shadow-[0_6px_22px_rgba(45,36,22,0.08)]">
              <div className="flex-1 p-5 sm:p-6">
                {/* Ledger Title + Readiness Ruler + Stamp */}
                <div className="mb-5">
                  <h2 className="font-display mb-3 text-[14px] font-bold tracking-[0.06em] text-[#1f1c18] uppercase">
                    Project Scope Deficit Audit &amp; Specification Ledger
                  </h2>
                  <ReadinessRuler
                    readinessPercent={liveReadinessPercent}
                    openGapsCount={liveOpenGaps}
                  />
                  <div className="double-ink-rule mt-3" />
                </div>

                {/* Active Tab Body */}
                {activeTab === 'audit' && (
                  <AuditLedgerTab
                    confirmed={analysis.confirmed}
                    unclear={analysis.unclear}
                    missing={analysis.missing}
                    briefFields={briefFields}
                    activeSpan={activeSpan}
                    onSelectSpan={handleSelectSpan}
                    onJumpToMissingSlot={handleJumpToMissingSlot}
                  />
                )}

                {activeTab === 'brief' && (
                  <BriefEditorTab
                    projectTitle={projectTitle}
                    briefFields={briefFields}
                    checklist={checklist}
                    focusedSlot={focusedSlot}
                    onProjectTitleChange={setProjectTitle}
                    onUpdateField={handleUpdateField}
                    onResetField={handleResetField}
                    onToggleChecklistItem={(id) =>
                      setChecklist((prev) =>
                        prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c))
                      )
                    }
                    onEditChecklistItem={(id, text) =>
                      setChecklist((prev) =>
                        prev.map((c) => (c.id === id ? { ...c, text } : c))
                      )
                    }
                    onAddChecklistItem={(text) =>
                      setChecklist((prev) => [
                        ...prev,
                        {
                          id: `chk-manual-${Date.now()}`,
                          text,
                          done: false,
                          source: 'manual',
                        },
                      ])
                    }
                    onDeleteChecklistItem={(id) =>
                      setChecklist((prev) => prev.filter((c) => c.id !== id))
                    }
                    onSelectSpan={handleSelectSpan}
                    onCopyBriefMarkdown={() =>
                      handleCopy(
                        formatBriefMarkdown(
                          projectTitle,
                          rawText,
                          briefFields,
                          checklist,
                          questions
                        ),
                        'brief-md'
                      )
                    }
                    onCopyBriefPlain={() =>
                      handleCopy(
                        formatBriefPlainText(
                          projectTitle,
                          rawText,
                          briefFields,
                          checklist,
                          questions
                        ),
                        'brief-plain'
                      )
                    }
                    copiedMode={copiedMode}
                  />
                )}

                {activeTab === 'questions' && (
                  <QuestionsTab
                    questions={questions}
                    clientLabel={clientLabel}
                    onToggleQuestion={(id) =>
                      setQuestions((prev) =>
                        prev.map((q) =>
                          q.id === id ? { ...q, included: !q.included } : q
                        )
                      )
                    }
                    onEditQuestion={(id, text) =>
                      setQuestions((prev) =>
                        prev.map((q) => (q.id === id ? { ...q, text } : q))
                      )
                    }
                    onSelectSpan={handleSelectSpan}
                    onCopyWhatsApp={() =>
                      handleCopy(
                        formatQuestionsWhatsApp(questions, clientLabel),
                        'q-wa'
                      )
                    }
                    onCopyPlain={() =>
                      handleCopy(formatQuestionsPlain(questions), 'q-plain')
                    }
                    copiedMode={copiedMode}
                  />
                )}
              </div>

              {/* BOTTOM PERFORATED TEAR-OFF MEMO SLIP */}
              <div className="relative border-t border-dashed border-[#bfb39d] bg-[#f6f1e4] px-5 py-3.5 rounded-b-[6px]">
                {/* Tiny scissors mark resting on the perforation line */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 left-4 flex items-center bg-[#f6f1e4] px-1 text-[#7c7366]"
                >
                  <Scissors className="h-3.5 w-3.5" />
                </span>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 text-[12px]">
                    <div className="font-display text-[10.5px] font-bold tracking-[0.09em] text-[#26221d] uppercase">
                      Prioritized Client Questions
                    </div>

                    {topSlipQuestions.length === 0 ? (
                      <p className="font-mono-doc text-[11.5px] text-[#216842]">
                        ✓ No blocking client questions open.
                      </p>
                    ) : (
                      <div className="space-y-0.5 text-[11.5px] leading-snug text-[#332e27]">
                        {p0Slip.length > 0 && (
                          <div>
                            <span className="font-mono-doc mr-1.5 font-bold text-[#b53428]">
                              P0
                            </span>
                            {p0Slip.map((q, idx) => (
                              <span key={q.id} className="mr-2.5">
                                {idx + 1}. {q.text}
                              </span>
                            ))}
                          </div>
                        )}
                        {p1Slip.length > 0 && (
                          <div>
                            <span className="font-mono-doc mr-1.5 font-bold text-[#a35d0e]">
                              P1
                            </span>
                            {p1Slip.map((q, idx) => (
                              <span key={q.id} className="mr-2.5">
                                {p0Slip.length + idx + 1}. {q.text}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        formatQuestionsWhatsApp(questions, clientLabel),
                        'slip-wa'
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[4px] bg-[#1f1c18] px-3.5 py-2 text-[12px] font-semibold text-[#fbf8f1] transition-colors hover:bg-[#353029] cursor-pointer"
                  >
                    {copiedMode === 'slip-wa' ? (
                      <Check className="h-3.5 w-3.5 text-[#7ee2a8]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedMode === 'slip-wa'
                      ? 'Copied for WhatsApp!'
                      : 'Copy for WhatsApp'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
