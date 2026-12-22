import React, { useMemo, useState } from 'react';
import { buildSkillsPath } from '../../engine/router';
import { isSafeExternalUrl, isValidOptionalUrl, slugifyText } from '../../engine/workspaceStore';
import type {
  EvidenceStatus,
  SkillEntity,
  ToolEntity,
  VisibilityLevel,
  WorkspaceStoreState,
} from '../../types/phase3';
import { AppIcon } from '../ui/AppIcon';
import { EmptyState, ModuleNav, PageHeader, SearchField } from '../ui/Primitives';
import {
  BrandMonogram,
  copyStableLink,
  EVIDENCE_LABELS,
  EvidenceBadge,
  RecordStatusBadge,
  SourceListCard,
  TagRow,
  ViewModeToggle,
  VISIBILITY_LABELS,
  VisibilityBadge,
} from './Phase3Shared';

interface ToolsSkillsViewProps {
  workspace: WorkspaceStoreState;
  favorites: string[];
  activeTab: 'tools' | 'skills' | 'favorites';
  activeId: string | null;
  onChangeTab: (tab: 'tools' | 'skills' | 'favorites') => void;
  onSelectEntity: (tab: 'tools' | 'skills', id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onSaveTool: (tool: ToolEntity, isNew: boolean) => void;
  onSaveSkill: (skill: SkillEntity, isNew: boolean) => void;
  onArchiveTool: (id: string, archive: boolean) => void;
  onArchiveSkill: (id: string, archive: boolean) => void;
  onOpenWorkflow: (id: string) => void;
  onOpenApp: (id: string) => void;
  onOpenResource: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const SkillFormModal: React.FC<{
  open: boolean;
  editing: SkillEntity | null;
  workspace: WorkspaceStoreState;
  onClose: () => void;
  onSubmit: (skill: SkillEntity, isNew: boolean) => void;
}> = ({ open, editing, workspace, onClose, onSubmit }) => {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [category, setCategory] = useState(editing?.category ?? 'AI & Automation');
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [context, setContext] = useState(editing?.context ?? '');
  const [experience, setExperience] = useState(editing?.experience ?? '');
  const [competenciesText, setCompetenciesText] = useState(editing?.competencies.join('\n') ?? '');
  const [portfolioSummary, setPortfolioSummary] = useState(editing?.portfolioSummary ?? '');
  const [evidenceStatus, setEvidenceStatus] = useState<EvidenceStatus>(editing?.evidenceStatus ?? 'self-documented');
  const [evidenceNotes, setEvidenceNotes] = useState(editing?.evidenceNotes ?? '');
  const [visibility, setVisibility] = useState<VisibilityLevel>(editing?.visibility ?? 'private');
  const [toolIds, setToolIds] = useState<string[]>(editing?.toolIds ?? []);
  const [workflowIds, setWorkflowIds] = useState<string[]>(editing?.workflowIds ?? []);
  const [tagsText, setTagsText] = useState(editing?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const toggleId = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Skill title is required.');
      return;
    }
    const now = new Date().toISOString();
    onSubmit(
      {
        id: editing?.id ?? `skill-${slugifyText(title)}-${Date.now().toString(36)}`,
        slug: editing?.slug ?? slugifyText(title),
        entityType: 'skill',
        title: title.trim(),
        shortTitle: editing?.shortTitle,
        category: category.trim() || 'AI & Automation',
        summary: summary.trim(),
        context: context.trim(),
        experience: experience.trim(),
        competencies: competenciesText.split('\n').map((s) => s.trim()).filter(Boolean),
        portfolioSummary: portfolioSummary.trim(),
        toolIds,
        workflowIds,
        sourceIds: editing?.sourceIds ?? [],
        evidenceStatus,
        evidenceNotes: evidenceNotes.trim(),
        tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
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
      <div role="dialog" aria-modal="true" aria-label={editing ? 'Edit skill' : 'Add skill'} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">{editing ? `Edit — ${editing.title}` : 'Add Skill'}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] cursor-pointer">
            <AppIcon name="close" size={20} />
          </button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="sk-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Title *</label>
              <input id="sk-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="sk-cat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Category</label>
              <input id="sk-cat" type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sk-sum" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Card summary</label>
              <textarea id="sk-sum" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sk-exp" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Practical experience (first person)</label>
              <textarea id="sk-exp" rows={3} value={experience} onChange={(e) => setExperience(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="sk-ctx" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Context</label>
              <input id="sk-ctx" type="text" value={context} onChange={(e) => setContext(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="sk-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Visibility classification</label>
              <select id="sk-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as VisibilityLevel)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sk-comp" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Competencies (one per line)</label>
              <textarea id="sk-comp" rows={3} value={competenciesText} onChange={(e) => setCompetenciesText(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="sk-ev" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Evidence status</label>
              <select id="sk-ev" value={evidenceStatus} onChange={(e) => setEvidenceStatus(e.target.value as EvidenceStatus)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                {Object.entries(EVIDENCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <label htmlFor="sk-tags" className="block font-medium text-[var(--shell-text-secondary)] mb-1 mt-2.5">Tags (comma-separated)</label>
              <input id="sk-tags" type="text" value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sk-port" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Portfolio summary wording</label>
              <textarea id="sk-port" rows={2} value={portfolioSummary} onChange={(e) => setPortfolioSummary(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sk-evnote" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Evidence boundaries / notes</label>
              <textarea id="sk-evnote" rows={2} value={evidenceNotes} onChange={(e) => setEvidenceNotes(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <span className="font-medium text-[var(--shell-text-secondary)]">Linked Tools</span>
              <div className="flex flex-wrap gap-1.5">
                {workspace.tools.map((t) => (
                  <button key={t.id} type="button" onClick={() => setToolIds(toggleId(toolIds, t.id))} className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${toolIds.includes(t.id) ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]' : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'}`}>
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <span className="font-medium text-[var(--shell-text-secondary)]">Linked Workflows</span>
              <div className="flex flex-wrap gap-1.5">
                {workspace.workflows.map((w) => (
                  <button key={w.id} type="button" onClick={() => setWorkflowIds(toggleId(workflowIds, w.id))} className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${workflowIds.includes(w.id) ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]' : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'}`}>
                    {w.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
          <div className="pt-3 border-t border-[var(--shell-border)] flex justify-end gap-2">
            <button type="button" onClick={onClose} className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">Cancel</button>
            <button type="submit" className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium cursor-pointer">{editing ? 'Save Changes' : 'Save Skill'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ToolFormModal: React.FC<{
  open: boolean;
  editing: ToolEntity | null;
  onClose: () => void;
  onSubmit: (tool: ToolEntity, isNew: boolean) => void;
}> = ({ open, editing, onClose, onSubmit }) => {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [provider, setProvider] = useState(editing?.provider ?? '');
  const [category, setCategory] = useState(editing?.category ?? 'AI & Automation');
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [referenceUrl, setReferenceUrl] = useState(editing?.referenceUrl ?? '');
  const [visibility, setVisibility] = useState<VisibilityLevel>(editing?.visibility ?? 'private');
  const [tagsText, setTagsText] = useState(editing?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Tool name is required.');
      return;
    }
    if (!isValidOptionalUrl(referenceUrl)) {
      setError('Official/reference URL must be a valid http(s) URL.');
      return;
    }
    const now = new Date().toISOString();
    onSubmit(
      {
        id: editing?.id ?? `tool-${slugifyText(title)}-${Date.now().toString(36)}`,
        slug: editing?.slug ?? slugifyText(title),
        entityType: 'tool',
        title: title.trim(),
        provider: provider.trim(),
        category: category.trim() || 'AI & Automation',
        summary: summary.trim(),
        referenceUrl: referenceUrl.trim() || undefined,
        skillIds: editing?.skillIds ?? [],
        workflowIds: editing?.workflowIds ?? [],
        appIds: editing?.appIds ?? [],
        sourceIds: editing?.sourceIds ?? [],
        evidenceStatus: editing?.evidenceStatus ?? 'unverified',
        evidenceNotes:
          editing?.evidenceNotes ??
          'General reference entry until linked to documented skill or workflow evidence.',
        tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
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
      <div role="dialog" aria-modal="true" aria-label={editing ? 'Edit tool' : 'Add tool'} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">{editing ? `Edit — ${editing.title}` : 'Add Tool'}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] cursor-pointer">
            <AppIcon name="close" size={20} />
          </button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="tl-name" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Name *</label>
              <input id="tl-name" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="tl-prov" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Provider</label>
              <input id="tl-prov" type="text" value={provider} onChange={(e) => setProvider(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="tl-cat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Category</label>
              <input id="tl-cat" type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>
            <div>
              <label htmlFor="tl-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Visibility</label>
              <select id="tl-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as VisibilityLevel)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="tl-sum" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Purpose / description</label>
            <textarea id="tl-sum" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
          </div>
          <div>
            <label htmlFor="tl-url" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Official URL (optional)</label>
            <input id="tl-url" type="url" value={referenceUrl} onChange={(e) => setReferenceUrl(e.target.value)} placeholder="https://…" className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
          </div>
          <div>
            <label htmlFor="tl-tags" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Tags (comma-separated)</label>
            <input id="tl-tags" type="text" value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
          </div>
          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
          <div className="pt-3 border-t border-[var(--shell-border)] flex justify-end gap-2">
            <button type="button" onClick={onClose} className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">Cancel</button>
            <button type="submit" className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium cursor-pointer">{editing ? 'Save Changes' : 'Save Tool'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ToolsSkillsView: React.FC<ToolsSkillsViewProps> = ({
  workspace,
  favorites,
  activeTab,
  activeId,
  onChangeTab,
  onSelectEntity,
  onToggleFavorite,
  onSaveTool,
  onSaveSkill,
  onArchiveTool,
  onArchiveSkill,
  onOpenWorkflow,
  onOpenApp,
  onOpenResource,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [evidenceFilter, setEvidenceFilter] = useState<'all' | EvidenceStatus>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [skillModal, setSkillModal] = useState<{ open: boolean; editing: SkillEntity | null }>({ open: false, editing: null });
  const [toolModal, setToolModal] = useState<{ open: boolean; editing: ToolEntity | null }>({ open: false, editing: null });

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    workspace.tools.forEach((t) => set.add(t.category));
    workspace.skills.forEach((s) => set.add(s.category));
    return Array.from(set).sort();
  }, [workspace.tools, workspace.skills]);

  // Detail resolution
  const activeSkill = activeId && activeTab === 'skills' ? workspace.skills.find((s) => s.id === activeId) : undefined;
  const activeTool = activeId && activeTab === 'tools' ? workspace.tools.find((t) => t.id === activeId) : undefined;

  if (activeSkill) {
    const isFav = favorites.includes(activeSkill.id);
    const linkedTools = workspace.tools.filter((t) => activeSkill.toolIds.includes(t.id));
    const linkedWorkflows = workspace.workflows.filter((w) => activeSkill.workflowIds.includes(w.id));
    const linkedSources = workspace.resources.filter((r) => activeSkill.sourceIds.includes(r.id));

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectEntity('skills', null)}
              aria-label="Back to Skills"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">{activeSkill.title}</h1>
                <EvidenceBadge status={activeSkill.evidenceStatus} />
                <VisibilityBadge visibility={activeSkill.visibility} />
                {activeSkill.status === 'archived' && <RecordStatusBadge status="archived" />}
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">{activeSkill.summary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            <button type="button" onClick={() => copyStableLink(buildSkillsPath('skills', activeSkill.id), activeSkill.title, onToast)} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] cursor-pointer">
              <AppIcon name="link" size={16} />
              Copy link
            </button>
            <button type="button" onClick={() => onToggleFavorite(activeSkill.id)} aria-pressed={isFav} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="star" size={16} filled={isFav} />
              {isFav ? 'Favorited' : 'Favorite'}
            </button>
            <button type="button" onClick={() => setSkillModal({ open: true, editing: activeSkill })} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="edit" size={16} />
              Edit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Practical Experience</h2>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                {activeSkill.experience}
              </p>
              <div className="pt-2 border-t border-[var(--shell-border)] space-y-2">
                <h3 className="text-xs font-semibold text-[var(--shell-text)]">Portfolio summary wording (draft)</h3>
                <blockquote className="text-xs text-[var(--shell-text)] pl-3 border-l-2 border-[var(--shell-border-strong)] leading-relaxed">
                  {activeSkill.portfolioSummary}
                </blockquote>
              </div>
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Competencies Demonstrated</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--shell-text-secondary)]">
                {activeSkill.competencies.map((comp) => (
                  <li key={comp} className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40">
                    <AppIcon name="check" size={16} className="text-[var(--shell-text)] shrink-0" />
                    <span>{comp}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
              <h2 className="text-xs font-semibold text-[var(--shell-text)]">Evidence Scope & Limitations</h2>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                {activeSkill.evidenceNotes}
              </p>
            </section>

            <SourceListCard sources={linkedSources} onOpenResource={onOpenResource} />
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">Details</h2>
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Category</dt>
                  <dd className="font-medium text-[var(--shell-text)]">{activeSkill.category}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Context</dt>
                  <dd className="text-[var(--shell-text)] text-right">{activeSkill.context}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Evidence</dt>
                  <dd className="text-[var(--shell-text)]">{EVIDENCE_LABELS[activeSkill.evidenceStatus]}</dd>
                </div>
              </dl>
              <div className="pt-2 border-t border-[var(--shell-border)]">
                <TagRow tags={activeSkill.tags} limit={12} />
              </div>
              <button
                type="button"
                onClick={() => onArchiveSkill(activeSkill.id, activeSkill.status !== 'archived')}
                className="shell-focus w-full h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
              >
                {activeSkill.status === 'archived' ? 'Restore skill' : 'Archive skill'}
              </button>
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)]">Linked Tools</h2>
              {linkedTools.length === 0 ? (
                <p className="text-[var(--shell-text-muted)]">No tools linked.</p>
              ) : (
                <div className="space-y-2">
                  {linkedTools.map((tool) => (
                    <button key={tool.id} type="button" onClick={() => onSelectEntity('tools', tool.id)} className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center gap-2.5 text-left cursor-pointer">
                      <BrandMonogram name={tool.title} />
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--shell-text)] truncate">{tool.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)] truncate">{tool.provider}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)]">Supporting Workflow</h2>
              {linkedWorkflows.length === 0 ? (
                <p className="text-[var(--shell-text-muted)]">No workflows linked.</p>
              ) : (
                <div className="space-y-2">
                  {linkedWorkflows.map((wf) => (
                    <button key={wf.id} type="button" onClick={() => onOpenWorkflow(wf.id)} className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--shell-text)] truncate">{wf.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">{wf.steps.length} steps</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>

        {skillModal.open && (
          <SkillFormModal
            key={skillModal.editing?.id ?? 'new'}
            open={skillModal.open}
            editing={skillModal.editing}
            workspace={workspace}
            onClose={() => setSkillModal({ open: false, editing: null })}
            onSubmit={onSaveSkill}
          />
        )}
      </div>
    );
  }

  if (activeTool) {
    const isFav = favorites.includes(activeTool.id);
    // Derive real use cases directly from linked Skill records (single source of truth)
    const linkedSkills = workspace.skills.filter(
      (s) => activeTool.skillIds.includes(s.id) || s.toolIds.includes(activeTool.id)
    );
    const linkedWorkflows = workspace.workflows.filter(
      (w) => activeTool.workflowIds.includes(w.id) || w.toolIds.includes(activeTool.id)
    );
    const linkedApps = workspace.applications.filter(
      (a) => activeTool.appIds.includes(a.id) || a.toolIds.includes(activeTool.id)
    );
    const linkedSources = workspace.resources.filter((r) => activeTool.sourceIds.includes(r.id));

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectEntity('tools', null)}
              aria-label="Back to Tools"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <BrandMonogram name={activeTool.title} />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">{activeTool.title}</h1>
                <span className="text-xs text-[var(--shell-text-muted)]">{activeTool.provider}</span>
                <EvidenceBadge status={linkedSkills.length > 0 ? 'self-documented' : activeTool.evidenceStatus} />
                <VisibilityBadge visibility={activeTool.visibility} />
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">{activeTool.summary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            <button type="button" onClick={() => copyStableLink(buildSkillsPath('tools', activeTool.id), activeTool.title, onToast)} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] cursor-pointer">
              <AppIcon name="link" size={16} />
              Copy link
            </button>
            <button type="button" onClick={() => onToggleFavorite(activeTool.id)} aria-pressed={isFav} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="star" size={16} filled={isFav} />
              {isFav ? 'Favorited' : 'Favorite'}
            </button>
            <button type="button" onClick={() => setToolModal({ open: true, editing: activeTool })} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="edit" size={16} />
              Edit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Documented Use Cases (from linked skills)</h2>
              {linkedSkills.length === 0 ? (
                <p className="text-xs text-[var(--shell-text-muted)]">
                  No documented skill evidence linked yet. This entry remains a general reference rather than a proven skill claim.
                </p>
              ) : (
                <div className="space-y-3">
                  {linkedSkills.map((sk) => (
                    <div key={sk.id} className="p-3.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 space-y-1.5">
                      <button type="button" onClick={() => onSelectEntity('skills', sk.id)} className="shell-focus text-xs font-semibold text-[var(--shell-text)] hover:underline cursor-pointer">
                        {sk.title}
                      </button>
                      <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{sk.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
              <h2 className="text-xs font-semibold text-[var(--shell-text)]">Evidence Note</h2>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{activeTool.evidenceNotes}</p>
            </section>

            <SourceListCard sources={linkedSources} onOpenResource={onOpenResource} />
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">Tool Info</h2>
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Category</dt>
                  <dd className="font-medium text-[var(--shell-text)]">{activeTool.category}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Provider</dt>
                  <dd className="text-[var(--shell-text)]">{activeTool.provider || '—'}</dd>
                </div>
              </dl>
              {activeTool.referenceUrl && isSafeExternalUrl(activeTool.referenceUrl) && (
                <a href={activeTool.referenceUrl} target="_blank" rel="noopener noreferrer" className="shell-focus h-8 px-3 w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]">
                  Official link
                  <AppIcon name="open_in_new" size={16} />
                </a>
              )}
              <button type="button" onClick={() => onArchiveTool(activeTool.id, activeTool.status !== 'archived')} className="shell-focus w-full h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">
                {activeTool.status === 'archived' ? 'Restore tool' : 'Archive tool'}
              </button>
            </section>

            {linkedWorkflows.length > 0 && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2 text-xs">
                <h2 className="font-semibold text-[var(--shell-text)]">Related Workflows</h2>
                {linkedWorkflows.map((wf) => (
                  <button key={wf.id} type="button" onClick={() => onOpenWorkflow(wf.id)} className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] flex items-center justify-between gap-2 text-left cursor-pointer">
                    <span className="font-medium text-[var(--shell-text)] truncate">{wf.title}</span>
                    <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)]" />
                  </button>
                ))}
              </section>
            )}

            {linkedApps.length > 0 && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2 text-xs">
                <h2 className="font-semibold text-[var(--shell-text)]">Related AI Studio Apps</h2>
                {linkedApps.map((app) => (
                  <button key={app.id} type="button" onClick={() => onOpenApp(app.id)} className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] flex items-center justify-between gap-2 text-left cursor-pointer">
                    <span className="font-medium text-[var(--shell-text)] truncate">{app.title}</span>
                    <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)]" />
                  </button>
                ))}
              </section>
            )}
          </aside>
        </div>

        {toolModal.open && (
          <ToolFormModal
            key={toolModal.editing?.id ?? 'new'}
            open={toolModal.open}
            editing={toolModal.editing}
            onClose={() => setToolModal({ open: false, editing: null })}
            onSubmit={onSaveTool}
          />
        )}
      </div>
    );
  }

  // Filter collection items
  const q = query.trim().toLowerCase();
  const visibleSkills = workspace.skills.filter((s) => {
    if (s.status === 'archived') return false;
    if (activeTab === 'favorites' && !favorites.includes(s.id)) return false;
    if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
    if (evidenceFilter !== 'all' && s.evidenceStatus !== evidenceFilter) return false;
    if (!q) return true;
    const toolNames = workspace.tools.filter((t) => s.toolIds.includes(t.id)).map((t) => t.title).join(' ');
    return `${s.title} ${s.summary} ${s.category} ${s.tags.join(' ')} ${toolNames}`.toLowerCase().includes(q);
  });

  const visibleTools = workspace.tools.filter((t) => {
    if (t.status === 'archived') return false;
    if (activeTab === 'favorites' && !favorites.includes(t.id)) return false;
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
    if (evidenceFilter !== 'all' && t.evidenceStatus !== evidenceFilter) return false;
    if (!q) return true;
    return `${t.title} ${t.provider} ${t.summary} ${t.category} ${t.tags.join(' ')}`.toLowerCase().includes(q);
  });

  const activeFilterCount = (categoryFilter !== 'all' ? 1 : 0) + (evidenceFilter !== 'all' ? 1 : 0);
  const resultCount = activeTab === 'tools' ? visibleTools.length : activeTab === 'skills' ? visibleSkills.length : visibleSkills.length + visibleTools.length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tools & Skills"
        description="Third-party tools and demonstrated practical skills backed by real linked evidence—never unsupported scores."
        actions={
          <button
            type="button"
            onClick={() =>
              activeTab === 'tools'
                ? setToolModal({ open: true, editing: null })
                : setSkillModal({ open: true, editing: null })
            }
            className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="add" size={16} />
            {activeTab === 'tools' ? 'Add Tool' : 'Add Skill'}
          </button>
        }
      />

      <ModuleNav
        items={[
          { id: 'skills', label: 'Skills', count: workspace.skills.filter((s) => s.status !== 'archived').length },
          { id: 'tools', label: 'Tools', count: workspace.tools.filter((t) => t.status !== 'archived').length },
          {
            id: 'favorites',
            label: 'Favorites',
            count:
              workspace.skills.filter((s) => s.status !== 'archived' && favorites.includes(s.id)).length +
              workspace.tools.filter((t) => t.status !== 'archived' && favorites.includes(t.id)).length,
          },
        ]}
        activeId={activeTab}
        onChange={(id) => onChangeTab(id as 'tools' | 'skills' | 'favorites')}
        ariaLabel="Tools and Skills sections"
      />

      <div className="space-y-2.5">
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5">
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
            className="shell-focus h-9 px-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <AppIcon name="filter_list" size={16} />
            Filters
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>

          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search tools, skills, categories, tags…"
            ariaLabel="Search Tools and Skills"
            className="flex-1 min-w-[180px]"
          />

          <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0">
            {resultCount} {resultCount === 1 ? 'result' : 'results'}
          </span>

          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </div>

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {categoryFilter !== 'all' && (
              <button type="button" onClick={() => setCategoryFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer">
                {categoryFilter}
                <AppIcon name="close" size={16} />
              </button>
            )}
            {evidenceFilter !== 'all' && (
              <button type="button" onClick={() => setEvidenceFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer">
                {EVIDENCE_LABELS[evidenceFilter]}
                <AppIcon name="close" size={16} />
              </button>
            )}
            <button type="button" onClick={() => { setCategoryFilter('all'); setEvidenceFilter('all'); }} className="shell-focus h-7 px-2 text-[11px] text-[var(--shell-text-muted)] underline cursor-pointer">
              Clear all
            </button>
          </div>
        )}

        {filtersOpen && (
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label htmlFor="ts-cat-filter" className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Category</label>
              <select id="ts-cat-filter" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                <option value="all">All categories</option>
                {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ts-ev-filter" className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Evidence status</label>
              <select id="ts-ev-filter" value={evidenceFilter} onChange={(e) => setEvidenceFilter(e.target.value as 'all' | EvidenceStatus)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                <option value="all">All evidence types</option>
                {Object.entries(EVIDENCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {resultCount === 0 ? (
        <EmptyState
          icon={activeTab === 'favorites' ? 'star' : 'search'}
          title={activeTab === 'favorites' ? 'No favorites saved' : 'No matching entries'}
          description={activeTab === 'favorites' ? 'Star any skill or tool to keep it pinned here.' : 'Adjust your search or filters to view matching items.'}
        />
      ) : (
        <div className="space-y-6">
          {(activeTab === 'skills' || activeTab === 'favorites') && visibleSkills.length > 0 && (
            <section className="space-y-3">
              {activeTab === 'favorites' && <h2 className="text-sm font-semibold text-[var(--shell-text)]">Skills</h2>}
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4' : 'rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]'}>
                {visibleSkills.map((sk) => {
                  const isFav = favorites.includes(sk.id);
                  const linkedToolNames = workspace.tools.filter((t) => sk.toolIds.includes(t.id)).map((t) => t.title).join(', ');
                  return viewMode === 'grid' ? (
                    <article key={sk.id} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--shell-border-strong)] transition-colors">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button type="button" onClick={() => onSelectEntity('skills', sk.id)} className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer">
                              {sk.title}
                            </button>
                            <p className="text-[11px] text-[var(--shell-text-muted)]">
                              {sk.category}{linkedToolNames ? ` · ${linkedToolNames}` : ''}
                            </p>
                          </div>
                          <button type="button" aria-label={isFav ? `Unfavorite ${sk.title}` : `Favorite ${sk.title}`} onClick={() => onToggleFavorite(sk.id)} className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0">
                            <AppIcon name="star" size={16} filled={isFav} />
                          </button>
                        </div>
                        <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-3">{sk.summary}</p>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <EvidenceBadge status={sk.evidenceStatus} />
                          <VisibilityBadge visibility={sk.visibility} />
                        </div>
                      </div>
                      <div className="pt-2.5 border-t border-[var(--shell-border)] flex items-center justify-between text-xs">
                        <span className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">{sk.competencies.length} competencies</span>
                        <button type="button" onClick={() => onSelectEntity('skills', sk.id)} className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline cursor-pointer">
                          Details
                          <AppIcon name="arrow_forward" size={16} />
                        </button>
                      </div>
                    </article>
                  ) : (
                    <div key={sk.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <button type="button" onClick={() => onSelectEntity('skills', sk.id)} className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer">{sk.title}</button>
                        <p className="text-xs text-[var(--shell-text-secondary)] truncate">{sk.summary}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <EvidenceBadge status={sk.evidenceStatus} />
                        <button type="button" onClick={() => onSelectEntity('skills', sk.id)} className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text)] cursor-pointer">Open</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {(activeTab === 'tools' || activeTab === 'favorites') && visibleTools.length > 0 && (
            <section className="space-y-3">
              {activeTab === 'favorites' && <h2 className="text-sm font-semibold text-[var(--shell-text)]">Tools</h2>}
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4' : 'rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]'}>
                {visibleTools.map((tool) => {
                  const isFav = favorites.includes(tool.id);
                  const linkedCount = workspace.skills.filter((s) => s.toolIds.includes(tool.id) || tool.skillIds.includes(s.id)).length;
                  return viewMode === 'grid' ? (
                    <article key={tool.id} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--shell-border-strong)] transition-colors">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <BrandMonogram name={tool.title} />
                            <div className="min-w-0">
                              <button type="button" onClick={() => onSelectEntity('tools', tool.id)} className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline truncate block cursor-pointer">
                                {tool.title}
                              </button>
                              <p className="text-[11px] text-[var(--shell-text-muted)] truncate">{tool.provider} · {tool.category}</p>
                            </div>
                          </div>
                          <button type="button" aria-label={isFav ? `Unfavorite ${tool.title}` : `Favorite ${tool.title}`} onClick={() => onToggleFavorite(tool.id)} className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0">
                            <AppIcon name="star" size={16} filled={isFav} />
                          </button>
                        </div>
                        <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-2">{tool.summary}</p>
                        <div className="flex flex-wrap gap-1.5">
                          <EvidenceBadge status={linkedCount > 0 ? 'self-documented' : tool.evidenceStatus} />
                          <VisibilityBadge visibility={tool.visibility} />
                        </div>
                      </div>
                      <div className="pt-2.5 border-t border-[var(--shell-border)] flex items-center justify-between text-xs">
                        <span className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">{linkedCount} linked {linkedCount === 1 ? 'skill' : 'skills'}</span>
                        <button type="button" onClick={() => onSelectEntity('tools', tool.id)} className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline cursor-pointer">
                          Details
                          <AppIcon name="arrow_forward" size={16} />
                        </button>
                      </div>
                    </article>
                  ) : (
                    <div key={tool.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <BrandMonogram name={tool.title} />
                        <div className="min-w-0">
                          <button type="button" onClick={() => onSelectEntity('tools', tool.id)} className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer">{tool.title}</button>
                          <p className="text-xs text-[var(--shell-text-secondary)] truncate">{tool.provider} · {tool.summary}</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => onSelectEntity('tools', tool.id)} className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text)] shrink-0 cursor-pointer">Open</button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {skillModal.open && (
        <SkillFormModal
          key={skillModal.editing?.id ?? 'new'}
          open={skillModal.open}
          editing={skillModal.editing}
          workspace={workspace}
          onClose={() => setSkillModal({ open: false, editing: null })}
          onSubmit={onSaveSkill}
        />
      )}
      {toolModal.open && (
        <ToolFormModal
          key={toolModal.editing?.id ?? 'new'}
          open={toolModal.open}
          editing={toolModal.editing}
          onClose={() => setToolModal({ open: false, editing: null })}
          onSubmit={onSaveTool}
        />
      )}
    </div>
  );
};
