import React, { useMemo, useRef, useState } from 'react';
import { buildWorkflowPath } from '../../engine/router';
import { slugifyText } from '../../engine/workspaceStore';
import type {
  VisibilityLevel,
  WorkflowEntity,
  WorkflowStep,
  WorkspaceStoreState,
} from '../../types/phase3';
import type { PngBackgroundMode } from '../../types/designOs';
import { AppIcon } from '../ui/AppIcon';
import { ExportActions } from '../ui/ExportActions';
import { EmptyState, ModuleNav, PageHeader, SearchField } from '../ui/Primitives';
import {
  copyStableLink,
  EvidenceBadge,
  SourceListCard,
  TagRow,
  ViewModeToggle,
  VISIBILITY_LABELS,
  VisibilityBadge,
} from './Phase3Shared';

interface WorkflowsViewProps {
  workspace: WorkspaceStoreState;
  favorites: string[];
  activeId: string | null;
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  onSelectId: (id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onSaveWorkflow: (wf: WorkflowEntity, isNew: boolean) => void;
  onArchiveWorkflow: (id: string, archive: boolean) => void;
  onOpenSkill: (id: string) => void;
  onOpenTool: (id: string) => void;
  onOpenResource: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

function workflowToMarkdown(wf: WorkflowEntity, toolNames: string[]): string {
  const lines = [
    `# ${wf.title}`,
    '',
    `**Category:** ${wf.category}`,
    `**Tools:** ${toolNames.length ? toolNames.join(', ') : '—'}`,
    `**Goal:** ${wf.goal}`,
    `**Inputs:** ${wf.inputSummary}`,
    `**Constraints:** ${wf.constraints}`,
    `**Outcome:** ${wf.outcome}`,
    '',
    '## Steps',
    ...wf.steps.map((s, i) => `${i + 1}. **${s.label}** — ${s.description}`),
    '',
    '## Recommended Checklist (not verbatim historical prompts)',
    ...wf.checklist.map((c) => `- [ ] ${c}`),
    ...(wf.reviewGates && wf.reviewGates.length > 0
      ? ['', '## Review Gates', ...wf.reviewGates.map((g) => `- ${g}`)]
      : []),
    ...(wf.limitations ? ['', `**Limitations:** ${wf.limitations}`] : []),
  ];
  return lines.join('\n');
}

const WorkflowFormModal: React.FC<{
  open: boolean;
  editing: WorkflowEntity | null;
  workspace: WorkspaceStoreState;
  onClose: () => void;
  onSubmit: (wf: WorkflowEntity, isNew: boolean) => void;
}> = ({ open, editing, workspace, onClose, onSubmit }) => {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [category, setCategory] = useState(editing?.category ?? 'AI & Automation');
  const [goal, setGoal] = useState(editing?.goal ?? '');
  const [inputSummary, setInputSummary] = useState(editing?.inputSummary ?? '');
  const [constraints, setConstraints] = useState(editing?.constraints ?? '');
  const [outcome, setOutcome] = useState(editing?.outcome ?? '');
  const [steps, setSteps] = useState<WorkflowStep[]>(
    editing?.steps.length
      ? editing.steps.map((s) => ({ ...s }))
      : [{ id: `s-${Date.now()}`, label: '', description: '' }]
  );
  const [checklistText, setChecklistText] = useState(editing?.checklist.join('\n') ?? '');
  const [reviewGatesText, setReviewGatesText] = useState((editing?.reviewGates ?? []).join('\n'));
  const [limitations, setLimitations] = useState(editing?.limitations ?? '');
  const [toolIds, setToolIds] = useState<string[]>(editing?.toolIds ?? []);
  const [skillIds, setSkillIds] = useState<string[]>(editing?.skillIds ?? []);
  const [visibility, setVisibility] = useState<VisibilityLevel>(editing?.visibility ?? 'private');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const toggleId = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const moveStep = (idx: number, delta: -1 | 1) => {
    const next = [...steps];
    const target = idx + delta;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setSteps(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Workflow title is required.');
      return;
    }
    const cleanSteps = steps.filter((s) => s.label.trim() || s.description.trim());
    if (cleanSteps.length === 0) {
      setError('Add at least one workflow step.');
      return;
    }
    const now = new Date().toISOString();
    onSubmit(
      {
        id: editing?.id ?? `workflow-${slugifyText(title)}-${Date.now().toString(36)}`,
        slug: editing?.slug ?? slugifyText(title),
        entityType: 'workflow',
        title: title.trim(),
        category: category.trim() || 'AI & Automation',
        processType: editing?.processType ?? 'documented-process',
        summary: goal.trim(),
        goal: goal.trim(),
        inputSummary: inputSummary.trim(),
        constraints: constraints.trim(),
        outcome: outcome.trim(),
        steps: cleanSteps.map((s, i) => ({
          id: s.id || `step-${i + 1}`,
          label: s.label.trim() || `Step ${i + 1}`,
          description: s.description.trim(),
        })),
        checklist: checklistText.split('\n').map((c) => c.trim()).filter(Boolean),
        reviewGates: reviewGatesText.split('\n').map((g) => g.trim()).filter(Boolean),
        limitations: limitations.trim() || undefined,
        toolIds,
        skillIds,
        sourceIds: editing?.sourceIds ?? [],
        evidenceStatus: editing?.evidenceStatus ?? 'self-documented',
        evidenceNotes: editing?.evidenceNotes ?? 'Documented process—not an automated execution integration.',
        tags: editing?.tags ?? [category.trim() || 'Workflow'],
        status: editing?.status ?? 'draft',
        visibility,
        createdAt: editing?.createdAt ?? now,
        updatedAt: now,
        version: editing ? editing.version + 1 : 1,
      },
      !editing
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={editing ? 'Edit workflow' : 'Add workflow'} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">{editing ? `Edit — ${editing.title}` : 'Add Workflow'}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] cursor-pointer">
            <AppIcon name="close" size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="wf-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Title *</label>
              <input id="wf-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="wf-cat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Category</label>
              <input id="wf-cat" type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="wf-goal" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Goal</label>
              <textarea id="wf-goal" rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="wf-inputs" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Inputs</label>
              <input id="wf-inputs" type="text" value={inputSummary} onChange={(e) => setInputSummary(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="wf-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Visibility</label>
              <select id="wf-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as VisibilityLevel)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="wf-constraints" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Constraints / boundaries</label>
              <input id="wf-constraints" type="text" value={constraints} onChange={(e) => setConstraints(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="wf-outcome" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Outcome</label>
              <input id="wf-outcome" type="text" value={outcome} onChange={(e) => setOutcome(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--shell-text)]">Ordered Steps</span>
              <button
                type="button"
                onClick={() => setSteps([...steps, { id: `step-${Date.now()}`, label: '', description: '' }])}
                className="shell-focus h-7 px-2.5 rounded-md border border-[var(--shell-border)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                <AppIcon name="add" size={16} />
                Add step
              </button>
            </div>
            <div className="space-y-2">
              {steps.map((st, idx) => (
                <div key={st.id} className="p-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] w-5">{idx + 1}.</span>
                    <input
                      type="text"
                      placeholder="Step label"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setSteps(next);
                      }}
                      className="shell-focus flex-1 h-8 px-2.5 rounded border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                    />
                    <button type="button" aria-label="Move step up" disabled={idx === 0} onClick={() => moveStep(idx, -1)} className="shell-focus w-7 h-7 rounded border border-[var(--shell-border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                      <AppIcon name="expand_less" size={16} />
                    </button>
                    <button type="button" aria-label="Move step down" disabled={idx === steps.length - 1} onClick={() => moveStep(idx, 1)} className="shell-focus w-7 h-7 rounded border border-[var(--shell-border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                      <AppIcon name="expand_more" size={16} />
                    </button>
                    <button type="button" aria-label="Remove step" disabled={steps.length <= 1} onClick={() => setSteps(steps.filter((_, i) => i !== idx))} className="shell-focus w-7 h-7 rounded border border-[var(--shell-border)] text-red-600 dark:text-red-400 inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                      <AppIcon name="delete" size={16} />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Step description"
                    value={st.description}
                    onChange={(e) => {
                      const next = [...steps];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setSteps(next);
                    }}
                    className="shell-focus w-full h-8 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="wf-check" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Recommended checklist (one per line)</label>
            <textarea id="wf-check" rows={3} value={checklistText} onChange={(e) => setChecklistText(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="wf-gates" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Review gates (one per line)</label>
              <textarea id="wf-gates" rows={2} value={reviewGatesText} onChange={(e) => setReviewGatesText(e.target.value)} placeholder="e.g. Human check before publish" className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="wf-limit" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Limitations (optional)</label>
              <textarea id="wf-limit" rows={2} value={limitations} onChange={(e) => setLimitations(e.target.value)} placeholder="Documented guide — not automated execution" className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="space-y-1.5">
              <span className="font-medium text-[var(--shell-text-secondary)]">Tools</span>
              <div className="flex flex-wrap gap-1.5">
                {workspace.tools.map((t) => (
                  <button key={t.id} type="button" onClick={() => setToolIds(toggleId(toolIds, t.id))} className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${toolIds.includes(t.id) ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]' : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'}`}>
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="font-medium text-[var(--shell-text-secondary)]">Skills</span>
              <div className="flex flex-wrap gap-1.5">
                {workspace.skills.map((s) => (
                  <button key={s.id} type="button" onClick={() => setSkillIds(toggleId(skillIds, s.id))} className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${skillIds.includes(s.id) ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]' : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'}`}>
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}

          <div className="pt-3 border-t border-[var(--shell-border)] flex justify-end gap-2">
            <button type="button" onClick={onClose} className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">Cancel</button>
            <button type="submit" className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium cursor-pointer">{editing ? 'Save Changes' : 'Save Workflow'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const WorkflowsView: React.FC<WorkflowsViewProps> = ({
  workspace,
  favorites,
  activeId,
  resolvedTheme,
  pngBackground,
  onSelectId,
  onToggleFavorite,
  onSaveWorkflow,
  onArchiveWorkflow,
  onOpenSkill,
  onOpenTool,
  onOpenResource,
  onToast,
}) => {
  const [tab, setTab] = useState<'all' | 'favorites' | 'archived'>('all');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowEntity | null>(null);
  const diagramRef = useRef<HTMLDivElement | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(workspace.workflows.map((w) => w.category))).sort(),
    [workspace.workflows]
  );

  const activeWf = activeId ? workspace.workflows.find((w) => w.id === activeId) : undefined;

  if (activeWf) {
    const isFav = favorites.includes(activeWf.id);
    const linkedTools = workspace.tools.filter((t) => activeWf.toolIds.includes(t.id));
    const linkedSkills = workspace.skills.filter((s) => activeWf.skillIds.includes(s.id));
    const linkedSources = workspace.resources.filter((r) => activeWf.sourceIds.includes(r.id));
    const isProfileAudit = activeWf.id === 'workflow-agentic-profile-audit';

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectId(null)}
              aria-label="Back to Workflows"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">{activeWf.title}</h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
                  {activeWf.processType === 'documented-process' ? 'Documented process' : 'Integration'}
                </span>
                <VisibilityBadge visibility={activeWf.visibility} />
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">{activeWf.goal}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            <button
              type="button"
              onClick={() => {
                const md = workflowToMarkdown(activeWf, linkedTools.map((t) => t.title));
                navigator.clipboard?.writeText(md).then(
                  () => onToast('success', 'Copied workflow as Markdown'),
                  () => onToast('error', 'Clipboard unavailable.')
                );
              }}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="content_copy" size={16} />
              Copy Markdown
            </button>
            <button type="button" onClick={() => copyStableLink(buildWorkflowPath(activeWf.id), activeWf.title, onToast)} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] cursor-pointer">
              <AppIcon name="link" size={16} />
              Copy link
            </button>
            <button type="button" onClick={() => onToggleFavorite(activeWf.id)} aria-pressed={isFav} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="star" size={16} filled={isFav} />
              {isFav ? 'Favorited' : 'Favorite'}
            </button>
            <button type="button" onClick={() => { setEditing(activeWf); setFormOpen(true); }} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="edit" size={16} />
              Edit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            {/* Compact Conceptual Diagram with PNG Export */}
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
              <div className="px-5 py-3 border-b border-[var(--shell-border)] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold text-[var(--shell-text)]">Conceptual Flow</h2>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">
                    Illustrative workflow — conceptual representation of the documented process.
                  </p>
                </div>
                <ExportActions
                  targetRef={diagramRef}
                  componentName={`${activeWf.title}-flow`}
                  theme={resolvedTheme}
                  background={pngBackground}
                  onFeedback={onToast}
                />
              </div>
              <div ref={diagramRef} className="p-5 bg-[var(--shell-surface)]">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  {(isProfileAudit
                    ? [
                        { icon: 'description', label: 'Resume', sub: 'Reference source' },
                        { icon: 'auto_awesome', label: 'AI Audit', sub: 'ChatGPT guided' },
                        { icon: 'person', label: 'LinkedIn Profile', sub: 'Target interface' },
                        { icon: 'verified', label: 'Human Review', sub: 'Final verification' },
                      ]
                    : activeWf.steps.slice(0, 4).map((s, idx) => ({
                        icon: idx === 0 ? 'flag' : idx === 3 ? 'verified' : 'arrow_forward',
                        label: s.label,
                        sub: `Step ${idx + 1}`,
                      }))
                  ).map((node, i, arr) => (
                    <React.Fragment key={node.label}>
                      <div className="flex-1 p-3 rounded-lg border border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)]/50 flex sm:flex-col items-center gap-2.5 sm:text-center min-w-0">
                        <span className="w-8 h-8 rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border)] flex items-center justify-center text-[var(--shell-text)] shrink-0">
                          <AppIcon name={node.icon} size={16} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--shell-text)] truncate">{node.label}</p>
                          <p className="text-[10px] text-[var(--shell-text-muted)] truncate">{node.sub}</p>
                        </div>
                      </div>
                      {i < arr.length - 1 && (
                        <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0 self-center rotate-90 sm:rotate-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </section>

            {/* Authoritative Ordered Steps */}
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">Process Steps</h2>
                <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">{activeWf.steps.length} steps</span>
              </div>
              <ol className="space-y-3">
                {activeWf.steps.map((step, idx) => (
                  <li key={step.id} className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full border border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)] text-xs font-mono-tabular font-semibold text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 pb-3 border-b border-[var(--shell-border)] flex-1 last:border-b-0">
                      <p className="text-xs font-semibold text-[var(--shell-text)]">{step.label}</p>
                      <p className="text-xs text-[var(--shell-text-secondary)] mt-0.5 leading-relaxed">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Recommended Reusable Checklist */}
            {activeWf.checklist.length > 0 && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--shell-text)]">Suggested Reusable Checklist</h2>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">
                    Recommended verification guide—not claimed as historical verbatim prompts.
                  </p>
                </div>
                <ul className="space-y-2 text-xs text-[var(--shell-text-secondary)]">
                  {activeWf.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <AppIcon name="check_circle" size={16} className="text-[var(--shell-text-muted)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <SourceListCard sources={linkedSources} onOpenResource={onOpenResource} />
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">Specification</h2>
              <div className="space-y-2.5">
                <div>
                  <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Inputs</p>
                  <p className="text-[var(--shell-text-secondary)] mt-0.5">{activeWf.inputSummary || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Constraints</p>
                  <p className="text-[var(--shell-text-secondary)] mt-0.5">{activeWf.constraints || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Outcome</p>
                  <p className="text-[var(--shell-text-secondary)] mt-0.5">{activeWf.outcome || '—'}</p>
                </div>
                {activeWf.reviewGates && activeWf.reviewGates.length > 0 && (
                  <div className="pt-2 border-t border-[var(--shell-border)]">
                    <p className="text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Review gates</p>
                    <ul className="list-disc pl-4 space-y-1 text-[var(--shell-text-secondary)]">
                      {activeWf.reviewGates.map((gate) => (
                        <li key={gate}>{gate}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeWf.limitations && (
                  <div className="pt-2 border-t border-[var(--shell-border)]">
                    <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Limitations</p>
                    <p className="text-[var(--shell-text-secondary)] mt-0.5">{activeWf.limitations}</p>
                  </div>
                )}
                <div className="pt-2 border-t border-[var(--shell-border)]">
                  <EvidenceBadge status={activeWf.evidenceStatus} />
                  <p className="text-[11px] text-[var(--shell-text-muted)] mt-1.5 leading-relaxed">{activeWf.evidenceNotes}</p>
                </div>
              </div>
              <button type="button" onClick={() => onArchiveWorkflow(activeWf.id, activeWf.status !== 'archived')} className="shell-focus w-full h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">
                {activeWf.status === 'archived' ? 'Restore workflow' : 'Archive workflow'}
              </button>
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2.5 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)]">Related Entities</h2>
              {linkedSkills.map((sk) => (
                <button key={sk.id} type="button" onClick={() => onOpenSkill(sk.id)} className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] flex items-center justify-between gap-2 text-left cursor-pointer">
                  <span className="font-medium text-[var(--shell-text)] truncate">{sk.title}</span>
                  <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                </button>
              ))}
              {linkedTools.map((tl) => (
                <button key={tl.id} type="button" onClick={() => onOpenTool(tl.id)} className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] flex items-center justify-between gap-2 text-left cursor-pointer">
                  <span className="font-medium text-[var(--shell-text)] truncate">{tl.title} (Tool)</span>
                  <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                </button>
              ))}
            </section>
          </aside>
        </div>

        {formOpen && (
          <WorkflowFormModal
            key={editing?.id ?? 'new'}
            open={formOpen}
            editing={editing}
            workspace={workspace}
            onClose={() => { setFormOpen(false); setEditing(null); }}
            onSubmit={onSaveWorkflow}
          />
        )}
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const filtered = workspace.workflows.filter((wf) => {
    if (tab === 'archived') {
      if (wf.status !== 'archived') return false;
    } else {
      if (wf.status === 'archived') return false;
      if (tab === 'favorites' && !favorites.includes(wf.id)) return false;
    }
    if (categoryFilter !== 'all' && wf.category !== categoryFilter) return false;
    if (!q) return true;
    return `${wf.title} ${wf.goal} ${wf.category} ${wf.tags.join(' ')}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workflows"
        description="Repeatable step-by-step processes derived from real work—documented guidance, not automated account execution."
        actions={
          <button type="button" onClick={() => { setEditing(null); setFormOpen(true); }} className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap">
            <AppIcon name="add" size={16} />
            Add Workflow
          </button>
        }
      />

      <ModuleNav
        items={[
          { id: 'all', label: 'All', count: workspace.workflows.filter((w) => w.status !== 'archived').length },
          { id: 'favorites', label: 'Favorites', count: workspace.workflows.filter((w) => w.status !== 'archived' && favorites.includes(w.id)).length },
          ...(workspace.workflows.some((w) => w.status === 'archived')
            ? [{ id: 'archived', label: 'Archived', count: workspace.workflows.filter((w) => w.status === 'archived').length }]
            : []),
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as 'all' | 'favorites' | 'archived')}
        ariaLabel="Workflow sections"
      />

      <div className="space-y-2.5">
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5">
          <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)} className="shell-focus h-9 px-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
            <AppIcon name="filter_list" size={16} />
            Filters
            {categoryFilter !== 'all' && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] leading-none">1</span>
            )}
          </button>
          <SearchField value={query} onChange={setQuery} placeholder="Search workflows…" ariaLabel="Search Workflows" className="flex-1 min-w-[180px]" />
          <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0">
            {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          </span>
          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </div>

        {filtersOpen && (
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 text-xs flex items-center gap-3">
            <label htmlFor="wf-cat-filter" className="font-medium text-[var(--shell-text-muted)]">Category</label>
            <select id="wf-cat-filter" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="account_tree" title="No matching workflows" description="Add a repeatable process or clear your active filters." />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((wf) => {
            const isFav = favorites.includes(wf.id);
            const toolTags = workspace.tools.filter((t) => wf.toolIds.includes(t.id)).map((t) => t.title);
            return (
              <article key={wf.id} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--shell-border-strong)] transition-colors">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button type="button" onClick={() => onSelectId(wf.id)} className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline cursor-pointer">
                        {wf.title}
                      </button>
                      <p className="text-[11px] text-[var(--shell-text-muted)]">
                        {wf.category} · {wf.steps.length} steps
                      </p>
                    </div>
                    <button type="button" aria-label={isFav ? `Unfavorite ${wf.title}` : `Favorite ${wf.title}`} onClick={() => onToggleFavorite(wf.id)} className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0">
                      <AppIcon name="star" size={16} filled={isFav} />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-3">{wf.goal}</p>
                  <TagRow tags={toolTags} limit={3} />
                </div>
                <div className="pt-2.5 border-t border-[var(--shell-border)] flex items-center justify-between text-xs">
                  <span className="text-[11px] text-[var(--shell-text-muted)]">Documented process</span>
                  <button type="button" onClick={() => onSelectId(wf.id)} className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline cursor-pointer">
                    View workflow
                    <AppIcon name="arrow_forward" size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]">
          {filtered.map((wf) => (
            <div key={wf.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <button type="button" onClick={() => onSelectId(wf.id)} className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer">{wf.title}</button>
                <p className="text-xs text-[var(--shell-text-secondary)] truncate">{wf.goal}</p>
              </div>
              <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] shrink-0">{wf.steps.length} steps</span>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <WorkflowFormModal
          key={editing?.id ?? 'new'}
          open={formOpen}
          editing={editing}
          workspace={workspace}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSubmit={onSaveWorkflow}
        />
      )}
    </div>
  );
};
