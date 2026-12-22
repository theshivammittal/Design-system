import React, { useMemo, useRef, useState } from 'react';
import { buildProjectPath } from '../../engine/router';
import { isSafeExternalUrl, isValidOptionalUrl, slugifyText } from '../../engine/workspaceStore';
import type {
  EvidenceStatus,
  PortfolioProjectEntity,
  ProjectArtifact,
  ProjectKind,
  VisibilityLevel,
  WorkspaceStoreState,
} from '../../types/phase3';
import { AppIcon } from '../ui/AppIcon';
import { ConfirmDialog, EmptyState, ModuleNav, PageHeader, SearchField } from '../ui/Primitives';
import {
  copyStableLink,
  EVIDENCE_LABELS,
  EvidenceBadge,
  RecordStatusBadge,
  TagRow,
  ViewModeToggle,
  VISIBILITY_LABELS,
  VisibilityBadge,
} from '../phase3/Phase3Shared';

interface ProjectsViewProps {
  workspace: WorkspaceStoreState;
  favorites: string[];
  activeId: string | null;
  onSelectId: (id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onSaveProject: (project: PortfolioProjectEntity, isNew: boolean) => void;
  onArchiveProject: (id: string, archive: boolean) => void;
  onDeleteProject: (id: string) => void;
  onOpenTool: (id: string) => void;
  onOpenSkill: (id: string) => void;
  onOpenWorkflow: (id: string) => void;
  onOpenKnowledge: (id: string) => void;
  onOpenResource: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

type ProjectTab = 'all' | 'case-study' | 'concept' | 'favorites' | 'archived';

// Neutral structural wireframe diagram (never pretends to be a fabricated client screenshot)
const NeutralProjectWireframe: React.FC<{ project: PortfolioProjectEntity }> = ({ project }) => {
  const firstImage = project.artifacts.find((a) => a.dataUrl || (a.url && isSafeExternalUrl(a.url)));
  if (firstImage) {
    return (
      <div className="h-36 w-full border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] overflow-hidden relative">
        <img
          src={firstImage.dataUrl ?? firstImage.url}
          alt={firstImage.alt || firstImage.title}
          className="w-full h-full object-cover"
        />
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[var(--shell-surface)]/90 border border-[var(--shell-border)] text-[10px] font-medium text-[var(--shell-text)]">
          {firstImage.state}
        </span>
      </div>
    );
  }

  return (
    <div className="h-28 w-full border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/70 p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-[var(--shell-text-muted)]">
        <span className="inline-flex items-center gap-1">
          <AppIcon name="architecture" size={16} />
          Evidence pending
        </span>
        <span>{project.projectKind === 'case-study' ? 'Case Study' : 'Concept'}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 opacity-60" aria-hidden="true">
        <div className="h-10 rounded border border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface)]" />
        <div className="h-10 col-span-2 rounded border border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface)] p-2 flex flex-col gap-1.5 justify-center">
          <div className="h-1.5 w-3/4 rounded bg-[var(--shell-border)]" />
          <div className="h-1.5 w-1/2 rounded bg-[var(--shell-border)]" />
        </div>
      </div>
    </div>
  );
};

const ProjectFormModal: React.FC<{
  editing: PortfolioProjectEntity | null;
  workspace: WorkspaceStoreState;
  onClose: () => void;
  onSubmit: (project: PortfolioProjectEntity, isNew: boolean) => void;
}> = ({ editing, workspace, onClose, onSubmit }) => {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [projectKind, setProjectKind] = useState<ProjectKind>(editing?.projectKind ?? 'case-study');
  const [category, setCategory] = useState(editing?.category ?? 'Product Design');
  const [role, setRole] = useState(editing?.role ?? '');
  const [clientAlias, setClientAlias] = useState(editing?.clientAlias ?? '');
  const [platformsText, setPlatformsText] = useState(editing?.platforms.join(', ') ?? 'Web');
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [problem, setProblem] = useState(editing?.problem ?? '');
  const [goalsText, setGoalsText] = useState(editing?.goals.join('\n') ?? '');
  const [constraintsText, setConstraintsText] = useState(editing?.constraints.join('\n') ?? '');
  const [decisionsText, setDecisionsText] = useState(editing?.decisions.join('\n') ?? '');
  const [solutionSummary, setSolutionSummary] = useState(editing?.solutionSummary ?? '');
  const [outcomes, setOutcomes] = useState(editing?.outcomes ?? '');
  const [learningsText, setLearningsText] = useState(editing?.learnings.join('\n') ?? '');
  const [evidenceStatus, setEvidenceStatus] = useState<EvidenceStatus>(editing?.evidenceStatus ?? 'self-documented');
  const [evidenceNotes, setEvidenceNotes] = useState(editing?.evidenceNotes ?? '');
  const [visibility, setVisibility] = useState<VisibilityLevel>(editing?.visibility ?? 'private');
  const [tagsText, setTagsText] = useState(editing?.tags.join(', ') ?? '');
  const [toolIds, setToolIds] = useState<string[]>(editing?.toolIds ?? []);
  const [workflowIds, setWorkflowIds] = useState<string[]>(editing?.workflowIds ?? []);
  const [error, setError] = useState<string | null>(null);

  const toggleId = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Project title is required.');
      return;
    }
    if (!problem.trim()) {
      setError('Problem statement is required.');
      return;
    }
    const now = new Date().toISOString();
    onSubmit(
      {
        id: editing?.id ?? `proj-${slugifyText(title)}-${Date.now().toString(36)}`,
        slug: editing?.slug ?? slugifyText(title),
        entityType: 'project',
        projectKind,
        title: title.trim(),
        category: category.trim() || 'Product Design',
        platforms: platformsText.split(',').map((s) => s.trim()).filter(Boolean),
        role: role.trim() || null,
        clientAlias: clientAlias.trim() || undefined,
        summary: summary.trim() || problem.trim().slice(0, 160),
        problem: problem.trim(),
        goals: goalsText.split('\n').map((s) => s.trim()).filter(Boolean),
        constraints: constraintsText.split('\n').map((s) => s.trim()).filter(Boolean),
        decisions: decisionsText.split('\n').map((s) => s.trim()).filter(Boolean),
        solutionSummary: solutionSummary.trim(),
        evidenceSlots: editing?.evidenceSlots ?? [],
        artifacts: editing?.artifacts ?? [],
        outcomes: outcomes.trim(),
        evidenceStatus,
        evidenceNotes: evidenceNotes.trim(),
        learnings: learningsText.split('\n').map((s) => s.trim()).filter(Boolean),
        links: editing?.links ?? [],
        toolIds,
        skillIds: editing?.skillIds ?? [],
        workflowIds,
        knowledgeIds: editing?.knowledgeIds ?? [],
        caseStudyStatus: editing?.caseStudyStatus ?? 'draft',
        tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
        status: editing?.status ?? 'draft',
        visibility,
        sourceIds: editing?.sourceIds ?? [],
        createdAt: editing?.createdAt ?? now,
        updatedAt: now,
        version: editing ? editing.version + 1 : 1,
      },
      !editing
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Edit project' : 'Add project'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">
            {editing ? `Edit — ${editing.title}` : 'Add Project'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] cursor-pointer"
          >
            <AppIcon name="close" size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="pr-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Project title *
              </label>
              <input id="pr-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-kind" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Type</label>
              <select id="pr-kind" value={projectKind} onChange={(e) => setProjectKind(e.target.value as ProjectKind)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                <option value="case-study">Case Study</option>
                <option value="concept">Concept</option>
              </select>
            </div>

            <div>
              <label htmlFor="pr-cat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Category</label>
              <input id="pr-cat" type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-role" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Role (nullable until confirmed)</label>
              <input id="pr-role" type="text" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Leave blank if unconfirmed" className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-alias" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Client / context alias</label>
              <input id="pr-alias" type="text" value={clientAlias} onChange={(e) => setClientAlias(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-plat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Platforms (comma-separated)</label>
              <input id="pr-plat" type="text" value={platformsText} onChange={(e) => setPlatformsText(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Visibility classification</label>
              <select id="pr-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as VisibilityLevel)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pr-sum" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Card summary</label>
              <input id="pr-sum" type="text" value={summary} onChange={(e) => setSummary(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pr-prob" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Problem statement *</label>
              <textarea id="pr-prob" rows={2} value={problem} onChange={(e) => setProblem(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-goals" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Goals (one per line)</label>
              <textarea id="pr-goals" rows={3} value={goalsText} onChange={(e) => setGoalsText(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-cons" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Constraints (one per line)</label>
              <textarea id="pr-cons" rows={3} value={constraintsText} onChange={(e) => setConstraintsText(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pr-dec" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Key decisions (one per line)</label>
              <textarea id="pr-dec" rows={3} value={decisionsText} onChange={(e) => setDecisionsText(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pr-sol" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Solution overview</label>
              <textarea id="pr-sol" rows={2} value={solutionSummary} onChange={(e) => setSolutionSummary(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-out" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Outcomes (verified facts only)</label>
              <textarea id="pr-out" rows={2} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div>
              <label htmlFor="pr-ev" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Evidence status</label>
              <select id="pr-ev" value={evidenceStatus} onChange={(e) => setEvidenceStatus(e.target.value as EvidenceStatus)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                {Object.entries(EVIDENCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <label htmlFor="pr-tags" className="block font-medium text-[var(--shell-text-secondary)] mb-1 mt-2">Tags</label>
              <input id="pr-tags" type="text" value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pr-evn" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Evidence boundaries / notes</label>
              <textarea id="pr-evn" rows={2} value={evidenceNotes} onChange={(e) => setEvidenceNotes(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pr-learn" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Learnings (one per line)</label>
              <textarea id="pr-learn" rows={2} value={learningsText} onChange={(e) => setLearningsText(e.target.value)} className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]" />
            </div>

            {workspace.tools.length > 0 && (
              <div className="sm:col-span-2 space-y-1.5">
                <span className="font-medium text-[var(--shell-text-secondary)]">Related tools</span>
                <div className="flex flex-wrap gap-1.5">
                  {workspace.tools.map((t) => (
                    <button key={t.id} type="button" onClick={() => setToolIds(toggleId(toolIds, t.id))} className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${toolIds.includes(t.id) ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]' : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'}`}>
                      {t.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {workspace.workflows.length > 0 && (
              <div className="sm:col-span-2 space-y-1.5">
                <span className="font-medium text-[var(--shell-text-secondary)]">Related workflows</span>
                <div className="flex flex-wrap gap-1.5">
                  {workspace.workflows.map((w) => (
                    <button key={w.id} type="button" onClick={() => setWorkflowIds(toggleId(workflowIds, w.id))} className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${workflowIds.includes(w.id) ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]' : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'}`}>
                      {w.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}

          <div className="pt-3 border-t border-[var(--shell-border)] flex justify-end gap-2 sticky bottom-0 bg-[var(--shell-surface)]">
            <button type="button" onClick={onClose} className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium cursor-pointer">
              {editing ? 'Save Changes' : 'Save Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Persist filters across detail navigation in session memory
let cachedProjectFilters: {
  tab: ProjectTab;
  query: string;
  category: string;
  platform: string;
  status: string;
  visibility: string;
  viewMode: 'grid' | 'list';
} = {
  tab: 'all',
  query: '',
  category: 'all',
  platform: 'all',
  status: 'all',
  visibility: 'all',
  viewMode: 'grid',
};

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  workspace,
  favorites,
  activeId,
  onSelectId,
  onToggleFavorite,
  onSaveProject,
  onArchiveProject,
  onDeleteProject,
  onOpenTool,
  onOpenSkill,
  onOpenWorkflow,
  onOpenKnowledge,
  onOpenResource,
  onToast,
}) => {
  const [tab, setTabState] = useState<ProjectTab>(cachedProjectFilters.tab);
  const [query, setQueryState] = useState(cachedProjectFilters.query);
  const [categoryFilter, setCategoryState] = useState(cachedProjectFilters.category);
  const [platformFilter, setPlatformState] = useState(cachedProjectFilters.platform);
  const [statusFilter, setStatusState] = useState(cachedProjectFilters.status);
  const [visibilityFilter, setVisibilityState] = useState(cachedProjectFilters.visibility);
  const [viewMode, setViewModeState] = useState<'grid' | 'list'>(cachedProjectFilters.viewMode);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [modalState, setModalState] = useState<{ open: boolean; editing: PortfolioProjectEntity | null }>({ open: false, editing: null });
  const [confirmDelete, setConfirmDelete] = useState<PortfolioProjectEntity | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const artifactFileRef = useRef<HTMLInputElement | null>(null);

  const setTab = (v: ProjectTab) => { cachedProjectFilters.tab = v; setTabState(v); };
  const setQuery = (v: string) => { cachedProjectFilters.query = v; setQueryState(v); };
  const setCategoryFilter = (v: string) => { cachedProjectFilters.category = v; setCategoryState(v); };
  const setPlatformFilter = (v: string) => { cachedProjectFilters.platform = v; setPlatformState(v); };
  const setStatusFilter = (v: string) => { cachedProjectFilters.status = v; setStatusState(v); };
  const setVisibilityFilter = (v: string) => { cachedProjectFilters.visibility = v; setVisibilityState(v); };
  const setViewMode = (v: 'grid' | 'list') => { cachedProjectFilters.viewMode = v; setViewModeState(v); };

  const allProjects = workspace.projects ?? [];
  const categories = useMemo(() => Array.from(new Set(allProjects.map((p) => p.category))).sort(), [allProjects]);
  const platforms = useMemo(() => Array.from(new Set(allProjects.flatMap((p) => p.platforms))).sort(), [allProjects]);

  const activeProject = activeId ? allProjects.find((p) => p.id === activeId) : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProjects.filter((proj) => {
      if (tab === 'archived') {
        if (proj.status !== 'archived') return false;
      } else {
        if (proj.status === 'archived') return false;
        if (tab === 'favorites' && !favorites.includes(proj.id)) return false;
        if (tab === 'case-study' && proj.projectKind !== 'case-study') return false;
        if (tab === 'concept' && proj.projectKind !== 'concept') return false;
      }
      if (categoryFilter !== 'all' && proj.category !== categoryFilter) return false;
      if (platformFilter !== 'all' && !proj.platforms.includes(platformFilter)) return false;
      if (statusFilter !== 'all' && proj.caseStudyStatus !== statusFilter) return false;
      if (visibilityFilter !== 'all' && proj.visibility !== visibilityFilter) return false;
      if (!q) return true;
      return `${proj.title} ${proj.summary} ${proj.problem} ${proj.category} ${proj.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allProjects, tab, favorites, categoryFilter, platformFilter, statusFilter, visibilityFilter, query]);

  const handleUploadArtifact = (proj: PortfolioProjectEntity, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      onToast('error', 'Choose a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onToast('error', 'Artifact image must be under 3 MB for local storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const nextArtifact: ProjectArtifact = {
        id: `art-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        alt: file.name.replace(/\.[^.]+$/, ''),
        caption: 'Owner-uploaded evidence visual',
        state: 'draft',
        dataUrl: String(reader.result),
      };
      onSaveProject({ ...proj, artifacts: [...proj.artifacts, nextArtifact], updatedAt: new Date().toISOString() }, false);
    };
    reader.readAsDataURL(file);
  };

  const handleMoveArtifact = (proj: PortfolioProjectEntity, idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= proj.artifacts.length) return;
    const next = [...proj.artifacts];
    [next[idx], next[target]] = [next[target], next[idx]];
    onSaveProject({ ...proj, artifacts: next, updatedAt: new Date().toISOString() }, false);
  };

  const handleExportProjectJson = (proj: PortfolioProjectEntity) => {
    const blob = new Blob([JSON.stringify(proj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.slug}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('success', `Exported ${proj.title} JSON.`);
  };

  if (activeProject) {
    const isFav = favorites.includes(activeProject.id);
    const linkedTools = workspace.tools.filter((t) => activeProject.toolIds.includes(t.id));
    const linkedSkills = workspace.skills.filter((s) => activeProject.skillIds.includes(s.id));
    const linkedWorkflows = workspace.workflows.filter((w) => activeProject.workflowIds.includes(w.id));
    const linkedKnowledge = workspace.knowledge.filter((k) => activeProject.knowledgeIds.includes(k.id));
    const linkedSources = workspace.resources.filter((r) => activeProject.sourceIds.includes(r.id));

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectId(null)}
              aria-label="Back to Projects"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">
                  {activeProject.title}
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
                  {activeProject.projectKind === 'case-study' ? 'Case Study' : 'Concept'}
                </span>
                <EvidenceBadge status={activeProject.evidenceStatus} />
                <VisibilityBadge visibility={activeProject.visibility} />
                {activeProject.status === 'archived' && <RecordStatusBadge status="archived" />}
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">
                {activeProject.summary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            <button type="button" onClick={() => setPreviewOpen(true)} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="visibility" size={16} />
              Preview
            </button>
            <button type="button" onClick={() => handleExportProjectJson(activeProject)} title="Export JSON" aria-label="Export project JSON" className="shell-focus h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="download" size={16} />
            </button>
            <button type="button" onClick={() => copyStableLink(buildProjectPath(activeProject.id), activeProject.title, onToast)} title="Copy link" aria-label="Copy link" className="shell-focus h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="link" size={16} />
            </button>
            <button type="button" onClick={() => onToggleFavorite(activeProject.id)} aria-pressed={isFav} title={isFav ? 'Remove favorite' : 'Favorite'} aria-label={isFav ? 'Remove favorite' : 'Favorite'} className="shell-focus h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer">
              <AppIcon name="star" size={16} filled={isFav} />
            </button>
            <button type="button" onClick={() => setModalState({ open: true, editing: activeProject })} className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] cursor-pointer">
              <AppIcon name="edit" size={16} />
              Edit
            </button>
          </div>
        </div>

        {/* Inline anchor navigation */}
        <nav aria-label="Project sections" className="flex flex-wrap gap-3 text-xs text-[var(--shell-text-muted)]">
          {[
            ['#p-problem', 'Overview & Problem'],
            ['#p-context', 'Role & Constraints'],
            ['#p-decisions', 'Decisions'],
            ['#p-evidence', 'Evidence & Screens'],
            ['#p-outcome', 'Outcome & Learnings'],
          ].map(([href, label]) => (
            <a key={href} href={href} className="shell-focus hover:text-[var(--shell-text)] hover:underline underline-offset-2">
              {label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            <section id="p-problem" className="scroll-mt-20 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Overview & Problem</h2>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{activeProject.problem}</p>
              {activeProject.goals.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)]">Goals</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--shell-text-secondary)]">
                    {activeProject.goals.map((g) => <li key={g}>{g}</li>)}
                  </ul>
                </div>
              )}
            </section>

            <section id="p-context" className="scroll-mt-20 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Role, Context & Constraints</h2>
              <p className="text-xs text-[var(--shell-text)]">
                <span className="font-medium text-[var(--shell-text-muted)]">Role: </span>
                {activeProject.role || 'To be confirmed by owner'}
              </p>
              {activeProject.constraints.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--shell-text-secondary)]">
                  {activeProject.constraints.map((c) => <li key={c}>{c}</li>)}
                </ul>
              )}
            </section>

            <section id="p-decisions" className="scroll-mt-20 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Approach & Key Decisions</h2>
              {activeProject.decisions.length === 0 ? (
                <p className="text-xs text-[var(--shell-text-muted)]">No decisions documented yet.</p>
              ) : (
                <ul className="space-y-2 text-xs text-[var(--shell-text-secondary)]">
                  {activeProject.decisions.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <AppIcon name="check" size={16} className="text-[var(--shell-text)] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              )}
              {activeProject.solutionSummary && (
                <div className="pt-2 border-t border-[var(--shell-border)]">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)] mb-1">Solution</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{activeProject.solutionSummary}</p>
                </div>
              )}
            </section>

            <section id="p-evidence" className="scroll-mt-20 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--shell-text)]">Evidence & Screens</h2>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">
                    Attach authorized or anonymized owner visuals only. No fabricated client screenshots.
                  </p>
                </div>
                <button type="button" onClick={() => artifactFileRef.current?.click()} className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] inline-flex items-center gap-1.5 cursor-pointer">
                  <AppIcon name="upload" size={16} />
                  Upload screen
                </button>
                <input ref={artifactFileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleUploadArtifact(activeProject, e)} />
              </div>

              {activeProject.artifacts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeProject.artifacts.map((art, idx) => (
                    <div key={art.id} className="rounded-lg border border-[var(--shell-border)] overflow-hidden bg-[var(--shell-surface-subtle)]/40">
                      {(art.dataUrl || art.url) && (
                        <img src={art.dataUrl ?? art.url} alt={art.alt} className="w-full h-36 object-cover border-b border-[var(--shell-border)]" />
                      )}
                      <div className="p-3 space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--shell-text)] truncate">{art.title}</p>
                            <p className="text-[11px] text-[var(--shell-text-muted)] truncate">{art.caption}</p>
                          </div>
                          <span className="px-1.5 py-0.5 rounded border border-[var(--shell-border)] text-[10px]">{art.state}</span>
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" disabled={idx === 0} onClick={() => handleMoveArtifact(activeProject, idx, -1)} aria-label="Move screen earlier" className="shell-focus w-7 h-7 rounded border border-[var(--shell-border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                            <AppIcon name="expand_less" size={16} />
                          </button>
                          <button type="button" disabled={idx === activeProject.artifacts.length - 1} onClick={() => handleMoveArtifact(activeProject, idx, 1)} aria-label="Move screen later" className="shell-focus w-7 h-7 rounded border border-[var(--shell-border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                            <AppIcon name="expand_more" size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveProject(
                                { ...activeProject, artifacts: activeProject.artifacts.filter((a) => a.id !== art.id) },
                                false
                              )
                            }
                            aria-label={`Remove ${art.title}`}
                            className="shell-focus w-7 h-7 rounded border border-[var(--shell-border)] text-red-600 dark:text-red-400 inline-flex items-center justify-center cursor-pointer"
                          >
                            <AppIcon name="delete" size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--shell-border-strong)] p-4 space-y-2 text-xs">
                  <p className="font-medium text-[var(--shell-text)]">Evidence slots waiting for owner uploads</p>
                  <ul className="list-disc pl-4 space-y-1 text-[var(--shell-text-secondary)]">
                    {activeProject.evidenceSlots.map((slot) => (
                      <li key={slot}>{slot}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section id="p-outcome" className="scroll-mt-20 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Outcome, Boundaries & Learnings</h2>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{activeProject.outcomes}</p>
              <p className="text-[11px] text-[var(--shell-text-muted)] leading-relaxed">{activeProject.evidenceNotes}</p>
              {activeProject.learnings.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--shell-text-secondary)] pt-2 border-t border-[var(--shell-border)]">
                  {activeProject.learnings.map((l) => <li key={l}>{l}</li>)}
                </ul>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">Metadata</h2>
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Category</dt>
                  <dd className="font-medium text-[var(--shell-text)]">{activeProject.category}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Platform</dt>
                  <dd className="text-[var(--shell-text)]">{activeProject.platforms.join(', ')}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Case study</dt>
                  <dd className="text-[var(--shell-text)] capitalize">{activeProject.caseStudyStatus.replace('-', ' ')}</dd>
                </div>
                {activeProject.clientAlias && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--shell-text-muted)]">Context</dt>
                    <dd className="text-[var(--shell-text)] text-right">{activeProject.clientAlias}</dd>
                  </div>
                )}
              </dl>
              <TagRow tags={activeProject.tags} limit={12} />
              <div className="pt-2 border-t border-[var(--shell-border)] flex gap-2">
                <button type="button" onClick={() => onArchiveProject(activeProject.id, activeProject.status !== 'archived')} className="shell-focus flex-1 h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer">
                  {activeProject.status === 'archived' ? 'Restore' : 'Archive'}
                </button>
                <button type="button" onClick={() => setConfirmDelete(activeProject)} className="shell-focus h-8 px-3 rounded-md border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer">
                  Delete
                </button>
              </div>
            </section>

            {/* Links */}
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)]">Links</h2>
              {activeProject.links.length > 0 && (
                <ul className="space-y-1.5">
                  {activeProject.links.map((lk) => (
                    <li key={lk.url} className="flex items-center justify-between gap-2">
                      {isSafeExternalUrl(lk.url) ? (
                        <a href={lk.url} target="_blank" rel="noopener noreferrer" className="text-[var(--shell-text)] hover:underline truncate inline-flex items-center gap-1">
                          <AppIcon name="open_in_new" size={16} />
                          {lk.label}
                        </a>
                      ) : (
                        <span className="truncate text-[var(--shell-text-muted)]">{lk.label}</span>
                      )}
                      {lk.private && <span className="text-[10px] text-[var(--shell-text-muted)]">Private</span>}
                    </li>
                  ))}
                </ul>
              )}
              <div className="pt-2 border-t border-[var(--shell-border)] space-y-2">
                <input type="text" placeholder="Link label" value={newLinkLabel} onChange={(e) => setNewLinkLabel(e.target.value)} className="shell-focus w-full h-8 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)]" />
                <input type="url" placeholder="https://…" value={newLinkUrl} onChange={(e) => setNewLinkUrl(e.target.value)} className="shell-focus w-full h-8 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)]" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newLinkLabel.trim() || !newLinkUrl.trim() || !isValidOptionalUrl(newLinkUrl)) {
                      onToast('error', 'Enter a label and valid http(s) URL.');
                      return;
                    }
                    onSaveProject(
                      { ...activeProject, links: [...activeProject.links, { label: newLinkLabel.trim(), url: newLinkUrl.trim(), private: true }] },
                      false
                    );
                    setNewLinkLabel('');
                    setNewLinkUrl('');
                  }}
                  className="shell-focus h-8 px-3 rounded border border-[var(--shell-border-strong)] text-[var(--shell-text)] w-full cursor-pointer"
                >
                  Add link
                </button>
              </div>
            </section>

            {/* Related Records */}
            {(linkedTools.length > 0 || linkedSkills.length > 0 || linkedWorkflows.length > 0 || linkedKnowledge.length > 0 || linkedSources.length > 0) && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2 text-xs">
                <h2 className="font-semibold text-[var(--shell-text)]">Related Workspace Items</h2>
                {linkedSources.map((r) => (
                  <button key={r.id} type="button" onClick={() => onOpenResource(r.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                    <AppIcon name="bookmarks" size={16} className="text-[var(--shell-text-muted)]" />
                    <span className="truncate">{r.title}</span>
                  </button>
                ))}
                {linkedTools.map((t) => (
                  <button key={t.id} type="button" onClick={() => onOpenTool(t.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                    <AppIcon name="build" size={16} className="text-[var(--shell-text-muted)]" />
                    <span className="truncate">{t.title}</span>
                  </button>
                ))}
                {linkedSkills.map((s) => (
                  <button key={s.id} type="button" onClick={() => onOpenSkill(s.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                    <AppIcon name="auto_awesome" size={16} className="text-[var(--shell-text-muted)]" />
                    <span className="truncate">{s.title}</span>
                  </button>
                ))}
                {linkedWorkflows.map((w) => (
                  <button key={w.id} type="button" onClick={() => onOpenWorkflow(w.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                    <AppIcon name="account_tree" size={16} className="text-[var(--shell-text-muted)]" />
                    <span className="truncate">{w.title}</span>
                  </button>
                ))}
                {linkedKnowledge.map((k) => (
                  <button key={k.id} type="button" onClick={() => onOpenKnowledge(k.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                    <AppIcon name="menu_book" size={16} className="text-[var(--shell-text-muted)]" />
                    <span className="truncate">{k.title}</span>
                  </button>
                ))}
              </section>
            )}
          </aside>
        </div>

        {/* Preview Before Publish Modal */}
        {previewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]" onClick={() => setPreviewOpen(false)}>
            <div role="dialog" aria-modal="true" aria-label="Publish preview" onClick={(e) => e.stopPropagation()} className="w-full max-w-xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl p-6 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[var(--shell-border)] pb-3">
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">Reader Preview (Private Draft)</h2>
                <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Close" className="shell-focus w-8 h-8 rounded inline-flex items-center justify-center cursor-pointer">
                  <AppIcon name="close" size={20} />
                </button>
              </div>
              <p className="text-[11px] text-[var(--shell-text-muted)]">
                Employer-facing access is inactive in local demo mode. Verify client aliases, role wording, and authorized visuals before exporting.
              </p>
              <h3 className="text-lg font-semibold text-[var(--shell-text)]">{activeProject.title}</h3>
              <p className="text-[var(--shell-text-secondary)]">{activeProject.problem}</p>
              <p className="text-[var(--shell-text)]"><strong>Outcome:</strong> {activeProject.outcomes}</p>
              <p className="text-[var(--shell-text-muted)]"><strong>Evidence attached:</strong> {activeProject.artifacts.length} image(s) · {activeProject.links.length} link(s)</p>
            </div>
          </div>
        )}

        {modalState.open && (
          <ProjectFormModal
            key={modalState.editing?.id ?? 'new'}
            editing={modalState.editing}
            workspace={workspace}
            onClose={() => setModalState({ open: false, editing: null })}
            onSubmit={onSaveProject}
          />
        )}

        <ConfirmDialog
          open={Boolean(confirmDelete)}
          title="Delete project?"
          description={`Permanently remove “${confirmDelete?.title ?? ''}” from local workspace storage.`}
          confirmLabel="Delete project"
          destructive
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => {
            if (confirmDelete) {
              onDeleteProject(confirmDelete.id);
              onSelectId(null);
            }
            setConfirmDelete(null);
          }}
        />
      </div>
    );
  }

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    (platformFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (visibilityFilter !== 'all' ? 1 : 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        description="Curated product case studies and concepts backed by explicit evidence boundaries and private drafts."
        actions={
          <button
            type="button"
            onClick={() => setModalState({ open: true, editing: null })}
            className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="add" size={16} />
            Add Project
          </button>
        }
      />

      <ModuleNav
        items={[
          { id: 'all', label: 'All', count: allProjects.filter((p) => p.status !== 'archived').length },
          { id: 'case-study', label: 'Case Studies', count: allProjects.filter((p) => p.status !== 'archived' && p.projectKind === 'case-study').length },
          { id: 'concept', label: 'Concepts', count: allProjects.filter((p) => p.status !== 'archived' && p.projectKind === 'concept').length },
          { id: 'favorites', label: 'Favorites', count: allProjects.filter((p) => p.status !== 'archived' && favorites.includes(p.id)).length },
          ...(allProjects.some((p) => p.status === 'archived')
            ? [{ id: 'archived', label: 'Archived', count: allProjects.filter((p) => p.status === 'archived').length }]
            : []),
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as ProjectTab)}
        ariaLabel="Project sections"
      />

      {/* Shared toolbar: Filters left, compact search (~320px), count, Grid/List right */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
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

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 lg:flex-none justify-end">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Search projects, tags…"
              ariaLabel="Search Projects"
              className="w-full sm:w-[280px] lg:w-[320px]"
            />
            <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0">
              {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
            </span>
            <ViewModeToggle mode={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {categoryFilter !== 'all' && (
              <button type="button" onClick={() => setCategoryFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1 cursor-pointer">
                {categoryFilter} <AppIcon name="close" size={16} />
              </button>
            )}
            {platformFilter !== 'all' && (
              <button type="button" onClick={() => setPlatformFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1 cursor-pointer">
                {platformFilter} <AppIcon name="close" size={16} />
              </button>
            )}
            {statusFilter !== 'all' && (
              <button type="button" onClick={() => setStatusFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1 cursor-pointer">
                {statusFilter} <AppIcon name="close" size={16} />
              </button>
            )}
            {visibilityFilter !== 'all' && (
              <button type="button" onClick={() => setVisibilityFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1 cursor-pointer">
                {VISIBILITY_LABELS[visibilityFilter as VisibilityLevel]} <AppIcon name="close" size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setPlatformFilter('all');
                setStatusFilter('all');
                setVisibilityFilter('all');
              }}
              className="shell-focus h-7 px-2 text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        {filtersOpen && (
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label htmlFor="pf-cat" className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Category</label>
              <select id="pf-cat" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)]">
                <option value="all">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pf-plat" className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Platform</label>
              <select id="pf-plat" value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)]">
                <option value="all">All platforms</option>
                {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pf-st" className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Case study status</label>
              <select id="pf-st" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)]">
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="in-review">In review</option>
                <option value="approved">Approved</option>
              </select>
            </div>
            <div>
              <label htmlFor="pf-vis" className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Visibility</label>
              <select id="pf-vis" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value)} className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)]">
                <option value="all">All visibility</option>
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={query || activeFilterCount > 0 ? 'search' : 'folder_open'}
          title={query || activeFilterCount > 0 ? 'No matching projects' : 'No projects in this view yet'}
          description={query || activeFilterCount > 0 ? 'Adjust or clear your search and filters.' : 'Private project drafts appear here once imported or created.'}
          action={
            query || activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategoryFilter('all');
                  setPlatformFilter('all');
                  setStatusFilter('all');
                  setVisibilityFilter('all');
                }}
                className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] cursor-pointer"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((proj) => {
            const isFav = favorites.includes(proj.id);
            const evidenceCount = proj.artifacts.length + proj.links.length;
            return (
              <article
                key={proj.id}
                className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden flex flex-col hover:border-[var(--shell-border-strong)] transition-colors"
              >
                <NeutralProjectWireframe project={proj} />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => onSelectId(proj.id)} className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer">
                        {proj.title}
                      </button>
                      <button type="button" aria-label={isFav ? `Remove ${proj.title} from favorites` : `Favorite ${proj.title}`} title={isFav ? 'Remove favorite' : 'Favorite'} onClick={() => onToggleFavorite(proj.id)} className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0">
                        <AppIcon name="star" size={16} filled={isFav} />
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--shell-text-muted)]">
                      {proj.category} · {proj.platforms.join(', ')}
                    </p>
                    <p className="text-xs text-[var(--shell-text-secondary)] line-clamp-2 leading-relaxed">
                      {proj.problem}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <VisibilityBadge visibility={proj.visibility} />
                      <RecordStatusBadge status={proj.status} />
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-[var(--shell-border)] flex items-center justify-between text-xs">
                    <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
                      {evidenceCount} {evidenceCount === 1 ? 'artifact/link' : 'artifacts/links'}
                    </span>
                    <button type="button" onClick={() => onSelectId(proj.id)} className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline cursor-pointer">
                      Open
                      <AppIcon name="arrow_forward" size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]">
          {filtered.map((proj) => (
            <div key={proj.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <button type="button" onClick={() => onSelectId(proj.id)} className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer">
                  {proj.title}
                </button>
                <p className="text-xs text-[var(--shell-text-secondary)] truncate">{proj.problem}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <VisibilityBadge visibility={proj.visibility} />
                <button type="button" onClick={() => onSelectId(proj.id)} className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text)] cursor-pointer">
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalState.open && (
        <ProjectFormModal
          key={modalState.editing?.id ?? 'new'}
          editing={modalState.editing}
          workspace={workspace}
          onClose={() => setModalState({ open: false, editing: null })}
          onSubmit={onSaveProject}
        />
      )}
    </div>
  );
};
