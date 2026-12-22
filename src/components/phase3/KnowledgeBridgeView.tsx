import React, { useMemo, useState } from 'react';
import { buildKnowledgePath } from '../../engine/router';
import { isSafeExternalUrl, slugifyText } from '../../engine/workspaceStore';
import type {
  KnowledgeBridgeEntity,
  KnowledgeKind,
  VisibilityLevel,
  WorkspaceStoreState,
} from '../../types/phase3';
import {
  extractMarkdownHeadings,
  PlaybookPatternDemos,
  SafeNotionRenderer,
} from '../phase4/SafeNotionRenderer';
import { AppIcon } from '../ui/AppIcon';
import { EmptyState, ModuleNav, PageHeader, SearchField } from '../ui/Primitives';
import {
  copyStableLink,
  EvidenceBadge,
  RecordStatusBadge,
  SourceListCard,
  TagRow,
  ViewModeToggle,
  VISIBILITY_LABELS,
  VisibilityBadge,
} from './Phase3Shared';

interface KnowledgeBridgeViewProps {
  workspace: WorkspaceStoreState;
  favorites: string[];
  activeId: string | null;
  resolvedTheme: 'light' | 'dark';
  pngBackground: 'surface' | 'transparent';
  onSelectId: (id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onSaveKnowledge: (entry: KnowledgeBridgeEntity, isNew: boolean) => void;
  onArchiveKnowledge: (id: string, archive: boolean) => void;
  onOpenImportModal: () => void;
  onOpenMasterLibrary: () => void;
  onOpenSkill: (id: string) => void;
  onOpenTool: (id: string) => void;
  onOpenWorkflow: (id: string) => void;
  onOpenResource: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

type KnowledgeTab =
  | 'all'
  | 'guidelines'
  | 'prompts'
  | 'specifications'
  | 'notes'
  | 'favorites'
  | 'archived';

const KNOWLEDGE_KIND_LABELS: Record<KnowledgeKind, string> = {
  collection: 'Collection',
  guideline: 'Guideline',
  prompt: 'Prompt',
  specification: 'Specification',
  note: 'Note',
  'linked-skill': 'Linked skill',
  'linked-workflow': 'Linked workflow',
};

// Preserve filter state during the active browser session
const SESSION_FILTER_KEY = 'design_os_knowledge_filters_v1';
function loadSessionFilters(): {
  tab: KnowledgeTab;
  collection: string;
  visibility: 'all' | VisibilityLevel;
  viewMode: 'grid' | 'list';
} {
  try {
    const raw = window.sessionStorage.getItem(SESSION_FILTER_KEY);
    if (!raw) return { tab: 'all', collection: 'all', visibility: 'all', viewMode: 'grid' };
    const parsed = JSON.parse(raw);
    return {
      tab: parsed.tab ?? 'all',
      collection: parsed.collection ?? 'all',
      visibility: parsed.visibility ?? 'all',
      viewMode: parsed.viewMode === 'list' ? 'list' : 'grid',
    };
  } catch {
    return { tab: 'all', collection: 'all', visibility: 'all', viewMode: 'grid' };
  }
}

function getEffectiveKind(entry: KnowledgeBridgeEntity): KnowledgeKind {
  if (entry.knowledgeKind) return entry.knowledgeKind;
  switch (entry.conceptType) {
    case 'collection':
      return 'collection';
    case 'guideline':
      return 'guideline';
    case 'prompt':
      return 'prompt';
    case 'specification':
      return 'specification';
    case 'linked-skill':
      return 'linked-skill';
    case 'linked-workflow':
      return 'linked-workflow';
    default:
      return 'note';
  }
}

const AddKnowledgeModal: React.FC<{
  editing: KnowledgeBridgeEntity | null;
  categories: string[];
  onClose: () => void;
  onSubmit: (entry: KnowledgeBridgeEntity, isNew: boolean) => void;
}> = ({ editing, categories, onClose, onSubmit }) => {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [category, setCategory] = useState(
    editing?.category ?? (categories[0] || '02. UI/UX & Product Design')
  );
  const [kind, setKind] = useState<KnowledgeKind>(
    editing ? getEffectiveKind(editing) : 'note'
  );
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [bodyMarkdown, setBodyMarkdown] = useState(editing?.bodyMarkdown ?? editing?.notes ?? '');
  const [visibility, setVisibility] = useState<VisibilityLevel>(editing?.visibility ?? 'private');
  const [tagsText, setTagsText] = useState(editing?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    const now = new Date().toISOString();
    const record: KnowledgeBridgeEntity = {
      id: editing?.id ?? `knowledge-${slugifyText(title)}-${Date.now().toString(36)}`,
      slug: editing?.slug ?? slugifyText(title),
      entityType: 'knowledge',
      title: title.trim(),
      summary: summary.trim() || 'Owner-authored knowledge entry.',
      category: category.trim() || 'Notes',
      conceptType:
        kind === 'collection' ||
        kind === 'guideline' ||
        kind === 'prompt' ||
        kind === 'specification'
          ? kind
          : editing?.conceptType ?? 'note',
      knowledgeKind: kind,
      bodyMarkdown: bodyMarkdown.trim() || undefined,
      ownerNotes: editing?.ownerNotes,
      collectionId: editing?.collectionId,
      parentId: editing?.parentId,
      parentPath: editing?.parentPath,
      sourcePageId: editing?.sourcePageId,
      sourceUrl: editing?.sourceUrl,
      childIds: editing?.childIds,
      attachmentIds: editing?.attachmentIds,
      promptItems: editing?.promptItems,
      linkedEntityType: editing?.linkedEntityType,
      linkedEntityId: editing?.linkedEntityId,
      notes: editing?.notes,
      relatedIds: editing?.relatedIds,
      sourceEditDate: editing?.sourceEditDate,
      sourceIds: editing?.sourceIds ?? [],
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      status: editing?.status ?? 'draft',
      visibility,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
      version: editing ? editing.version + 1 : 1,
    };
    onSubmit(record, !editing);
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
        aria-label={editing ? 'Edit knowledge entry' : 'Add knowledge entry'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">
            {editing ? `Edit — ${editing.title}` : 'Add Knowledge Entry'}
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

        <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
          <div>
            <label htmlFor="kn-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Title *
            </label>
            <input
              id="kn-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="kn-kind" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Type
              </label>
              <select
                id="kn-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as KnowledgeKind)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                <option value="note">Note</option>
                <option value="guideline">Guideline</option>
                <option value="prompt">Prompt</option>
                <option value="specification">Specification</option>
                <option value="collection">Collection</option>
              </select>
            </div>
            <div>
              <label htmlFor="kn-cat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Collection / Category
              </label>
              <input
                id="kn-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
            <div>
              <label htmlFor="kn-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Visibility
              </label>
              <select
                id="kn-vis"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as VisibilityLevel)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="kn-sum" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Summary
            </label>
            <input
              id="kn-sum"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div>
            <label htmlFor="kn-body" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Markdown content
            </label>
            <textarea
              id="kn-body"
              rows={7}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              placeholder="Write structured markdown notes, guidelines, or prompts…"
              className="shell-focus w-full p-2.5 font-mono-tabular rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div>
            <label htmlFor="kn-tags" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Tags (comma-separated)
            </label>
            <input
              id="kn-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          {error && (
            <p role="alert" className="text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[var(--shell-border)] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const KnowledgeBridgeView: React.FC<KnowledgeBridgeViewProps> = ({
  workspace,
  favorites,
  activeId,
  resolvedTheme,
  pngBackground,
  onSelectId,
  onToggleFavorite,
  onSaveKnowledge,
  onArchiveKnowledge,
  onOpenImportModal,
  onOpenMasterLibrary,
  onOpenSkill,
  onOpenTool,
  onOpenWorkflow,
  onOpenResource,
  onToast,
}) => {
  const initialFilters = useMemo(() => loadSessionFilters(), []);
  const [tab, setTab] = useState<KnowledgeTab>(initialFilters.tab);
  const [query, setQuery] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<string>(initialFilters.collection);
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | VisibilityLevel>(
    initialFilters.visibility
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(initialFilters.viewMode);
  const [modalState, setModalState] = useState<{
    open: boolean;
    editing: KnowledgeBridgeEntity | null;
  }>({ open: false, editing: null });

  // Detail-view local state (kept above any early returns)
  const [inPageQuery, setInPageQuery] = useState('');
  const [showRawSource, setShowRawSource] = useState(false);
  const [ownerNotesDraft, setOwnerNotesDraft] = useState('');
  const [editingNotesForId, setEditingNotesForId] = useState<string | null>(null);
  const [promptDrafts, setPromptDrafts] = useState<Record<string, string>>({});
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);

  const persistFilters = (
    next: Partial<{
      tab: KnowledgeTab;
      collection: string;
      visibility: 'all' | VisibilityLevel;
      viewMode: 'grid' | 'list';
    }>
  ) => {
    const merged = {
      tab: next.tab ?? tab,
      collection: next.collection ?? collectionFilter,
      visibility: next.visibility ?? visibilityFilter,
      viewMode: next.viewMode ?? viewMode,
    };
    try {
      window.sessionStorage.setItem(SESSION_FILTER_KEY, JSON.stringify(merged));
    } catch {
      // ignore sessionStorage failures
    }
  };

  const collections = useMemo(() => {
    const set = new Set<string>();
    for (const k of workspace.knowledge) {
      if (k.status !== 'archived' && k.category) set.add(k.category);
    }
    return Array.from(set).sort();
  }, [workspace.knowledge]);

  const activeEntry = useMemo(
    () => (activeId ? workspace.knowledge.find((k) => k.id === activeId) : undefined),
    [activeId, workspace.knowledge]
  );

  // Sync ownerNotesDraft when navigating to a new page
  const effectiveOwnerNotes =
    activeEntry && editingNotesForId === activeEntry.id
      ? ownerNotesDraft
      : activeEntry?.ownerNotes ?? '';

  const resolveCanonical = (entry: KnowledgeBridgeEntity) => {
    const linkedSkill =
      entry.linkedEntityType === 'skill' && entry.linkedEntityId
        ? workspace.skills.find((s) => s.id === entry.linkedEntityId)
        : undefined;
    const linkedWorkflow =
      entry.linkedEntityType === 'workflow' && entry.linkedEntityId
        ? workspace.workflows.find((w) => w.id === entry.linkedEntityId)
        : undefined;
    const relatedWorkflows = linkedSkill
      ? workspace.workflows.filter(
          (w) => linkedSkill.workflowIds.includes(w.id) || w.skillIds.includes(linkedSkill.id)
        )
      : linkedWorkflow
      ? [linkedWorkflow]
      : [];
    const relatedTools = linkedSkill
      ? workspace.tools.filter((t) => linkedSkill.toolIds.includes(t.id))
      : linkedWorkflow
      ? workspace.tools.filter((t) => linkedWorkflow.toolIds.includes(t.id))
      : [];
    const sourceIds = new Set<string>([
      ...entry.sourceIds,
      ...(linkedSkill?.sourceIds ?? []),
      ...(linkedWorkflow?.sourceIds ?? []),
    ]);
    const sources = workspace.resources.filter((r) => sourceIds.has(r.id));
    return { linkedSkill, linkedWorkflow, relatedWorkflows, relatedTools, sources };
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspace.knowledge.filter((entry) => {
      const kind = getEffectiveKind(entry);
      if (tab === 'archived') {
        if (entry.status !== 'archived') return false;
      } else {
        if (entry.status === 'archived') return false;
        if (tab === 'favorites' && !favorites.includes(entry.id)) return false;
        if (tab === 'guidelines' && kind !== 'guideline') return false;
        if (tab === 'prompts' && kind !== 'prompt') return false;
        if (tab === 'specifications' && kind !== 'specification') return false;
        if (
          tab === 'notes' &&
          kind !== 'note' &&
          kind !== 'collection' &&
          kind !== 'linked-skill' &&
          kind !== 'linked-workflow'
        ) {
          return false;
        }
      }
      if (collectionFilter !== 'all' && entry.category !== collectionFilter) return false;
      if (visibilityFilter !== 'all' && entry.visibility !== visibilityFilter) return false;
      if (!q) return true;
      const { linkedSkill, linkedWorkflow } = resolveCanonical(entry);
      const haystack = [
        entry.title,
        entry.summary,
        entry.category,
        entry.tags.join(' '),
        entry.bodyMarkdown ?? '',
        entry.ownerNotes ?? '',
        linkedSkill?.title ?? '',
        linkedSkill?.summary ?? '',
        linkedWorkflow?.title ?? '',
        linkedWorkflow?.goal ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [workspace.knowledge, workspace.skills, workspace.workflows, workspace.resources, tab, favorites, collectionFilter, visibilityFilter, query]);

  const headings = useMemo(
    () => (activeEntry?.bodyMarkdown ? extractMarkdownHeadings(activeEntry.bodyMarkdown) : []),
    [activeEntry?.bodyMarkdown]
  );

  // Quick collection summary cards (top imported collections)
  const collectionCards = useMemo(() => {
    const roots = ['02. UI/UX & Product Design', '03. AI & Automation'];
    return roots
      .map((cat) => {
        const items = workspace.knowledge.filter((k) => k.status !== 'archived' && k.category === cat);
        if (items.length === 0) return null;
        return { category: cat, count: items.length };
      })
      .filter((x): x is { category: string; count: number } => Boolean(x));
  }, [workspace.knowledge]);

  const activeFilterCount =
    (collectionFilter !== 'all' ? 1 : 0) + (visibilityFilter !== 'all' ? 1 : 0);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(
      () => onToast('success', `Copied ${label}.`),
      () => onToast('error', 'Clipboard unavailable.')
    );
  };

  /* -----------------------------------------------------------------------
     DETAIL VIEW
     ----------------------------------------------------------------------- */
  if (activeEntry) {
    const isFav = favorites.includes(activeEntry.id);
    const kind = getEffectiveKind(activeEntry);
    const { linkedSkill, linkedWorkflow, relatedWorkflows, relatedTools, sources } =
      resolveCanonical(activeEntry);
    const displayTitle = linkedSkill?.title ?? linkedWorkflow?.title ?? activeEntry.title;
    const displaySummary = linkedSkill?.summary ?? linkedWorkflow?.goal ?? activeEntry.summary;
    const evidenceStatus = linkedSkill?.evidenceStatus ?? linkedWorkflow?.evidenceStatus;
    const parentEntry = activeEntry.parentId
      ? workspace.knowledge.find((k) => k.id === activeEntry.parentId)
      : undefined;
    const childEntries = workspace.knowledge.filter(
      (k) =>
        (activeEntry.childIds?.includes(k.id) || k.parentId === activeEntry.id) &&
        k.status !== 'archived'
    );
    const isPlaybook = displayTitle.toLowerCase().includes('ux playbook');
    const isMasterSpec = displayTitle.toLowerCase().includes('master specification');

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setInPageQuery('');
                setShowRawSource(false);
                setEditingNotesForId(null);
                setEditingPromptId(null);
                onSelectId(null);
              }}
              aria-label="Back to Knowledge"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <div className="min-w-0 space-y-1.5">
              {parentEntry && (
                <button
                  type="button"
                  onClick={() => onSelectId(parentEntry.id)}
                  className="shell-focus inline-flex items-center gap-1 text-[11px] font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer"
                >
                  <AppIcon name="folder_open" size={16} />
                  {parentEntry.title}
                </button>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">
                  {displayTitle}
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
                  {KNOWLEDGE_KIND_LABELS[kind]}
                </span>
                {evidenceStatus && <EvidenceBadge status={evidenceStatus} />}
                <VisibilityBadge visibility={activeEntry.visibility} />
                {activeEntry.status === 'archived' && <RecordStatusBadge status="archived" />}
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">
                {displaySummary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            {activeEntry.bodyMarkdown && (
              <button
                type="button"
                onClick={() => handleCopyText(activeEntry.bodyMarkdown ?? '', 'page markdown')}
                className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
              >
                <AppIcon name="content_copy" size={16} />
                Copy all
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                copyStableLink(buildKnowledgePath(activeEntry.id), displayTitle, onToast)
              }
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] cursor-pointer"
            >
              <AppIcon name="link" size={16} />
              Copy link
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(activeEntry.id)}
              aria-pressed={isFav}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="star" size={16} filled={isFav} />
              {isFav ? 'Favorited' : 'Favorite'}
            </button>
            {!linkedSkill && !linkedWorkflow && (
              <button
                type="button"
                onClick={() => setModalState({ open: true, editing: activeEntry })}
                className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
              >
                <AppIcon name="edit" size={16} />
                Edit
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            {isMasterSpec && (
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[var(--shell-text-secondary)]">
                  Explore the live interactive components, foundations, styles, and tokens built from this specification inside the Master Library.
                </div>
                <button
                  type="button"
                  onClick={onOpenMasterLibrary}
                  className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  Open Master Library
                  <AppIcon name="arrow_forward" size={16} />
                </button>
              </div>
            )}

            {/* Canonical Skill / Workflow Linked Views (preserved from Phase 3) */}
            {linkedSkill && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--shell-text)]">
                    Canonical Skill Record
                  </h2>
                  <button
                    type="button"
                    onClick={() => onOpenSkill(linkedSkill.id)}
                    className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    View skill
                    <AppIcon name="arrow_forward" size={16} />
                  </button>
                </div>
                <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                  {linkedSkill.experience}
                </p>
                {linkedSkill.competencies.length > 0 && (
                  <div className="pt-2 border-t border-[var(--shell-border)]">
                    <p className="text-[11px] font-medium text-[var(--shell-text-muted)] mb-2">
                      Referenced competencies ({linkedSkill.competencies.length})
                    </p>
                    <TagRow tags={linkedSkill.competencies} limit={8} />
                  </div>
                )}
              </section>
            )}

            {linkedWorkflow && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--shell-text)]">
                    Canonical Workflow Record
                  </h2>
                  <button
                    type="button"
                    onClick={() => onOpenWorkflow(linkedWorkflow.id)}
                    className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    View workflow
                    <AppIcon name="arrow_forward" size={16} />
                  </button>
                </div>
                <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                  {linkedWorkflow.goal}
                </p>
              </section>
            )}

            {/* Individually Copyable Prompt Blocks with Editable Owner Version */}
            {activeEntry.promptItems && activeEntry.promptItems.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--shell-text)]">
                    Copyable Prompts ({activeEntry.promptItems.length})
                  </h2>
                  <span className="text-[11px] text-[var(--shell-text-muted)]">
                    Original text stays read-only; customize via Owner version
                  </span>
                </div>
                <div className="space-y-3">
                  {activeEntry.promptItems.map((prompt) => {
                    const isEditingPrompt = editingPromptId === prompt.id;
                    const draftText =
                      promptDrafts[prompt.id] ?? prompt.ownerVersion ?? prompt.text;
                    const displayText = prompt.ownerVersion ?? prompt.text;
                    return (
                      <article
                        key={prompt.id}
                        className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden"
                      >
                        <div className="px-4 py-2.5 border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--shell-text)]">
                              {prompt.title}
                            </p>
                            <p className="text-[11px] text-[var(--shell-text-muted)]">
                              {prompt.category}
                              {prompt.ownerVersion ? ' · Customized owner version' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopyText(displayText, prompt.title)}
                              className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <AppIcon name="content_copy" size={16} />
                              Copy prompt
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingPrompt) {
                                  setEditingPromptId(null);
                                } else {
                                  setPromptDrafts((prev) => ({
                                    ...prev,
                                    [prompt.id]: prompt.ownerVersion ?? prompt.text,
                                  }));
                                  setEditingPromptId(prompt.id);
                                }
                              }}
                              className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
                            >
                              {isEditingPrompt ? 'Cancel' : prompt.ownerVersion ? 'Edit version' : 'Customize'}
                            </button>
                          </div>
                        </div>

                        {isEditingPrompt ? (
                          <div className="p-4 space-y-2.5">
                            <textarea
                              rows={6}
                              value={draftText}
                              onChange={(e) =>
                                setPromptDrafts((prev) => ({
                                  ...prev,
                                  [prompt.id]: e.target.value,
                                }))
                              }
                              className="shell-focus w-full p-2.5 text-xs font-mono-tabular rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                            />
                            <div className="flex items-center justify-between gap-2">
                              {prompt.ownerVersion ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updatedPrompts = (activeEntry.promptItems ?? []).map((p) =>
                                      p.id === prompt.id ? { ...p, ownerVersion: undefined } : p
                                    );
                                    onSaveKnowledge(
                                      {
                                        ...activeEntry,
                                        promptItems: updatedPrompts,
                                        updatedAt: new Date().toISOString(),
                                        version: activeEntry.version + 1,
                                      },
                                      false
                                    );
                                    setEditingPromptId(null);
                                  }}
                                  className="shell-focus text-[11px] text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] underline cursor-pointer"
                                >
                                  Reset to original
                                </button>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const updatedPrompts = (activeEntry.promptItems ?? []).map((p) =>
                                    p.id === prompt.id ? { ...p, ownerVersion: draftText } : p
                                  );
                                  onSaveKnowledge(
                                    {
                                      ...activeEntry,
                                      promptItems: updatedPrompts,
                                      updatedAt: new Date().toISOString(),
                                      version: activeEntry.version + 1,
                                    },
                                    false
                                  );
                                  setEditingPromptId(null);
                                }}
                                className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium cursor-pointer"
                              >
                                Save owner version
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 text-xs text-[var(--shell-text-secondary)] whitespace-pre-wrap leading-relaxed font-mono-tabular">
                            {displayText}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Full Safe Markdown Content */}
            {activeEntry.bodyMarkdown && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="relative flex-1 min-w-[160px] max-w-xs">
                    <AppIcon
                      name="search"
                      size={16}
                      className="text-[var(--shell-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="search"
                      value={inPageQuery}
                      onChange={(e) => setInPageQuery(e.target.value)}
                      placeholder="Find in page…"
                      aria-label="Search within page"
                      className="shell-focus w-full h-8 pl-8 pr-2.5 text-xs rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRawSource((v) => !v)}
                    className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
                  >
                    {showRawSource ? 'Rendered view' : 'Raw markdown'}
                  </button>
                </div>

                <div className="p-5">
                  {showRawSource ? (
                    <pre className="text-xs font-mono-tabular whitespace-pre-wrap break-words text-[var(--shell-text-secondary)] leading-relaxed">
                      {activeEntry.bodyMarkdown}
                    </pre>
                  ) : (
                    <SafeNotionRenderer
                      markdown={activeEntry.bodyMarkdown}
                      attachments={workspace.attachments}
                      allKnowledge={workspace.knowledge}
                      resolvedTheme={resolvedTheme}
                      pngBackground={pngBackground}
                      highlightQuery={inPageQuery}
                      onOpenKnowledge={(id) => onSelectId(id)}
                      onToast={onToast}
                    />
                  )}
                </div>
              </section>
            )}

            {/* Playbook Interactive Demos */}
            {isPlaybook && <PlaybookPatternDemos onToast={onToast} />}

            {/* Fallback note for non-markdown entries */}
            {!linkedSkill && !linkedWorkflow && !activeEntry.bodyMarkdown && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">Knowledge Note</h2>
                <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                  {activeEntry.notes || activeEntry.summary}
                </p>
              </section>
            )}

            {/* Separate Owner Notes Editor (never overwrites imported bodyMarkdown) */}
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--shell-text)]">Owner Notes</h2>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">
                    Stored separately and preserved during Notion bundle re-imports.
                  </p>
                </div>
                {editingNotesForId === activeEntry.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingNotesForId(null)}
                      className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text-secondary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveKnowledge(
                          {
                            ...activeEntry,
                            ownerNotes: ownerNotesDraft.trim() || undefined,
                            updatedAt: new Date().toISOString(),
                            version: activeEntry.version + 1,
                          },
                          false
                        );
                        setEditingNotesForId(null);
                      }}
                      className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium cursor-pointer"
                    >
                      Save notes
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setOwnerNotesDraft(activeEntry.ownerNotes ?? '');
                      setEditingNotesForId(activeEntry.id);
                    }}
                    className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text)] cursor-pointer"
                  >
                    {activeEntry.ownerNotes ? 'Edit notes' : 'Add notes'}
                  </button>
                )}
              </div>

              {editingNotesForId === activeEntry.id ? (
                <textarea
                  rows={4}
                  value={effectiveOwnerNotes}
                  onChange={(e) => setOwnerNotesDraft(e.target.value)}
                  placeholder="Add personal commentary, review reminders, or follow-ups…"
                  className="shell-focus w-full p-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                />
              ) : activeEntry.ownerNotes ? (
                <p className="text-xs text-[var(--shell-text-secondary)] whitespace-pre-wrap leading-relaxed">
                  {activeEntry.ownerNotes}
                </p>
              ) : (
                <p className="text-xs text-[var(--shell-text-muted)]">No owner notes added yet.</p>
              )}
            </section>

            {/* Child Pages */}
            {childEntries.length > 0 && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">
                  Child Pages ({childEntries.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {childEntries.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => onSelectId(child.id)}
                      className="shell-focus p-3 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--shell-text)] truncate">
                          {child.title}
                        </p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">
                          {KNOWLEDGE_KIND_LABELS[getEffectiveKind(child)]}
                        </p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            <SourceListCard sources={sources} onOpenResource={onOpenResource} />
          </div>

          <aside className="lg:col-span-4 space-y-4">
            {/* Inline Table of Contents */}
            {headings.length > 1 && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 space-y-2 text-xs">
                <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">
                  On this page
                </h2>
                <nav aria-label="Table of contents" className="space-y-1 max-h-64 overflow-y-auto">
                  {headings.slice(0, 24).map((h, idx) => (
                    <a
                      key={`${h.id}-${idx}`}
                      href={`#${h.id}`}
                      className={`block py-0.5 text-[11px] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] truncate ${
                        h.level === 2 ? 'pl-2' : h.level === 3 ? 'pl-4' : ''
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </section>
            )}

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">
                Metadata & Provenance
              </h2>
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Collection</dt>
                  <dd className="font-medium text-[var(--shell-text)] text-right">
                    {activeEntry.category}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Type</dt>
                  <dd className="text-[var(--shell-text)]">{KNOWLEDGE_KIND_LABELS[kind]}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Status</dt>
                  <dd>
                    <RecordStatusBadge status={activeEntry.status} />
                  </dd>
                </div>
                {activeEntry.sourcePageId && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--shell-text-muted)]">Source ID</dt>
                    <dd className="font-mono-tabular text-[11px] text-[var(--shell-text-secondary)] truncate max-w-[160px]">
                      {activeEntry.sourcePageId}
                    </dd>
                  </div>
                )}
              </dl>

              {activeEntry.sourceUrl && isSafeExternalUrl(activeEntry.sourceUrl) && (
                <a
                  href={activeEntry.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shell-focus h-8 px-3 w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
                >
                  Open Notion source
                  <AppIcon name="open_in_new" size={16} />
                </a>
              )}

              <TagRow tags={activeEntry.tags} limit={10} />

              <button
                type="button"
                onClick={() =>
                  onArchiveKnowledge(activeEntry.id, activeEntry.status !== 'archived')
                }
                className="shell-focus w-full h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
              >
                {activeEntry.status === 'archived' ? 'Restore entry' : 'Archive entry'}
              </button>
            </section>

            {(relatedWorkflows.length > 0 || relatedTools.length > 0) && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2.5 text-xs">
                <h2 className="font-semibold text-[var(--shell-text)]">Connected Records</h2>
                {relatedWorkflows.map((wf) => (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => onOpenWorkflow(wf.id)}
                    className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--shell-text)] truncate">{wf.title}</p>
                      <p className="text-[11px] text-[var(--shell-text-muted)]">
                        Workflow · {wf.steps.length} steps
                      </p>
                    </div>
                    <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                  </button>
                ))}
                {relatedTools.map((tl) => (
                  <button
                    key={tl.id}
                    type="button"
                    onClick={() => onOpenTool(tl.id)}
                    className="shell-focus w-full p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--shell-text)] truncate">{tl.title}</p>
                      <p className="text-[11px] text-[var(--shell-text-muted)]">
                        Tool · {tl.provider}
                      </p>
                    </div>
                    <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                  </button>
                ))}
              </section>
            )}
          </aside>
        </div>

        {modalState.open && (
          <AddKnowledgeModal
            key={modalState.editing?.id ?? 'new'}
            editing={modalState.editing}
            categories={collections}
            onClose={() => setModalState({ open: false, editing: null })}
            onSubmit={onSaveKnowledge}
          />
        )}
      </div>
    );
  }

  /* -----------------------------------------------------------------------
     LIST / INDEX VIEW
     ----------------------------------------------------------------------- */
  const activeCount = workspace.knowledge.filter((k) => k.status !== 'archived').length;
  const favCount = workspace.knowledge.filter(
    (k) => k.status !== 'archived' && favorites.includes(k.id)
  ).length;
  const archivedCount = workspace.knowledge.filter((k) => k.status === 'archived').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Knowledge"
        description="Searchable personal knowledge base combining imported Notion collections, guidelines, copyable prompts, specifications, and linked records."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenImportModal}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="upload_file" size={16} />
              Import Bundle
            </button>
            <button
              type="button"
              onClick={() => setModalState({ open: true, editing: null })}
              className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="add" size={16} />
              Add Knowledge
            </button>
          </div>
        }
      />

      {/* Compact Collection Quick Filters */}
      {collectionCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {collectionCards.map((col) => {
            const active = collectionFilter === col.category;
            return (
              <button
                key={col.category}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = active ? 'all' : col.category;
                  setCollectionFilter(next);
                  persistFilters({ collection: next });
                }}
                className={`shell-focus p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--shell-accent)] bg-[var(--shell-surface-subtle)]'
                    : 'border-[var(--shell-border)] bg-[var(--shell-surface)] hover:border-[var(--shell-border-strong)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] inline-flex items-center justify-center text-[var(--shell-text-secondary)] shrink-0">
                    <AppIcon name="folder_open" size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--shell-text)] truncate">
                      {col.category}
                    </p>
                    <p className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">
                      {col.count} {col.count === 1 ? 'page' : 'pages'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-[var(--shell-text-muted)] shrink-0">
                  {active ? 'Active filter' : 'Filter'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <ModuleNav
        items={[
          { id: 'all', label: 'All', count: activeCount },
          { id: 'guidelines', label: 'Guidelines' },
          { id: 'prompts', label: 'Prompts' },
          { id: 'specifications', label: 'Specifications' },
          { id: 'notes', label: 'Notes' },
          { id: 'favorites', label: 'Favorites', count: favCount },
          ...(archivedCount > 0 ? [{ id: 'archived', label: 'Archived', count: archivedCount }] : []),
        ]}
        activeId={tab}
        onChange={(id) => {
          const nextTab = id as KnowledgeTab;
          setTab(nextTab);
          persistFilters({ tab: nextTab });
        }}
        ariaLabel="Knowledge sections"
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
            placeholder="Search knowledge, prompts, specs…"
            ariaLabel="Search Knowledge"
            className="flex-1 min-w-[180px] lg:flex-none lg:w-[320px]"
          />

          <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0 lg:ml-auto">
            {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          </span>

          <ViewModeToggle
            mode={viewMode}
            onChange={(m) => {
              setViewMode(m);
              persistFilters({ viewMode: m });
            }}
          />
        </div>

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {collectionFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setCollectionFilter('all');
                  persistFilters({ collection: 'all' });
                }}
                className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                {collectionFilter}
                <AppIcon name="close" size={16} />
              </button>
            )}
            {visibilityFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setVisibilityFilter('all');
                  persistFilters({ visibility: 'all' });
                }}
                className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                Visibility: {VISIBILITY_LABELS[visibilityFilter]}
                <AppIcon name="close" size={16} />
              </button>
            )}
          </div>
        )}

        {filtersOpen && (
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 text-xs flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="kn-col-filter" className="font-medium text-[var(--shell-text-muted)]">
                Collection
              </label>
              <select
                id="kn-col-filter"
                value={collectionFilter}
                onChange={(e) => {
                  setCollectionFilter(e.target.value);
                  persistFilters({ collection: e.target.value });
                }}
                className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                <option value="all">All collections</option>
                {collections.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="kn-vis-filter" className="font-medium text-[var(--shell-text-muted)]">
                Visibility
              </label>
              <select
                id="kn-vis-filter"
                value={visibilityFilter}
                onChange={(e) => {
                  const val = e.target.value as 'all' | VisibilityLevel;
                  setVisibilityFilter(val);
                  persistFilters({ visibility: val });
                }}
                className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                <option value="all">All visibility</option>
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="menu_book"
          title="No matching knowledge entries"
          description="Import the Notion knowledge bundle, add a new note, or clear your active filters."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCollectionFilter('all');
                setVisibilityFilter('all');
                setTab('all');
                persistFilters({ tab: 'all', collection: 'all', visibility: 'all' });
              }}
              className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] cursor-pointer"
            >
              Clear filters
            </button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((entry) => {
            const isFav = favorites.includes(entry.id);
            const kind = getEffectiveKind(entry);
            const { linkedSkill, linkedWorkflow, relatedWorkflows } = resolveCanonical(entry);
            const title = linkedSkill?.title ?? linkedWorkflow?.title ?? entry.title;
            const summary = linkedSkill?.summary ?? linkedWorkflow?.goal ?? entry.summary;
            const evidence = linkedSkill?.evidenceStatus ?? linkedWorkflow?.evidenceStatus;
            const firstWorkflow = relatedWorkflows[0];
            const promptCount = entry.promptItems?.length ?? 0;

            return (
              <article
                key={entry.id}
                className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--shell-border-strong)] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectId(entry.id)}
                        className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {title}
                      </button>
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                        {entry.category} · {KNOWLEDGE_KIND_LABELS[kind]}
                        {promptCount > 0 ? ` · ${promptCount} prompts` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={isFav ? `Unfavorite ${title}` : `Favorite ${title}`}
                      onClick={() => onToggleFavorite(entry.id)}
                      className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0"
                    >
                      <AppIcon name="star" size={16} filled={isFav} />
                    </button>
                  </div>

                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-3">
                    {summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {evidence && <EvidenceBadge status={evidence} />}
                    <VisibilityBadge visibility={entry.visibility} />
                    {entry.status === 'archived' && <RecordStatusBadge status="archived" />}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[var(--shell-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    {linkedSkill && (
                      <button
                        type="button"
                        onClick={() => onOpenSkill(linkedSkill.id)}
                        className="shell-focus font-medium text-[var(--shell-text)] hover:underline cursor-pointer"
                      >
                        View skill
                      </button>
                    )}
                    {firstWorkflow && (
                      <button
                        type="button"
                        onClick={() => onOpenWorkflow(firstWorkflow.id)}
                        className="shell-focus font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:underline cursor-pointer"
                      >
                        View workflow
                      </button>
                    )}
                    {!linkedSkill && !firstWorkflow && entry.parentPath && (
                      <span className="text-[11px] text-[var(--shell-text-muted)] truncate max-w-[160px]">
                        {entry.parentPath}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectId(entry.id)}
                    className="shell-focus inline-flex items-center gap-1 text-[var(--shell-text)] font-medium hover:underline cursor-pointer"
                  >
                    Open
                    <AppIcon name="arrow_forward" size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]">
          {filtered.map((entry) => {
            const kind = getEffectiveKind(entry);
            const { linkedSkill, linkedWorkflow } = resolveCanonical(entry);
            const title = linkedSkill?.title ?? linkedWorkflow?.title ?? entry.title;
            const summary = linkedSkill?.summary ?? linkedWorkflow?.goal ?? entry.summary;
            return (
              <div
                key={entry.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectId(entry.id)}
                    className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer"
                  >
                    {title}
                  </button>
                  <p className="text-xs text-[var(--shell-text-secondary)] truncate">
                    {entry.category} · {KNOWLEDGE_KIND_LABELS[kind]} — {summary}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <VisibilityBadge visibility={entry.visibility} />
                  <button
                    type="button"
                    onClick={() => onSelectId(entry.id)}
                    className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text)] cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalState.open && (
        <AddKnowledgeModal
          key={modalState.editing?.id ?? 'new'}
          editing={modalState.editing}
          categories={collections}
          onClose={() => setModalState({ open: false, editing: null })}
          onSubmit={onSaveKnowledge}
        />
      )}
    </div>
  );
};
