import React, { useMemo, useState } from 'react';
import { buildResourcePath } from '../../engine/router';
import {
  isSafeExternalUrl,
  isValidOptionalUrl,
  normalizeCanonicalUrl,
  slugifyText,
} from '../../engine/workspaceStore';
import type {
  EvidenceStatus,
  ResourceAccessStatus,
  ResourceCategory,
  ResourceEntity,
  ResourceType,
  VisibilityLevel,
  WorkspaceStoreState,
} from '../../types/phase3';
import { AppIcon } from '../ui/AppIcon';
import { EmptyState, ModuleNav, PageHeader, SearchField } from '../ui/Primitives';
import {
  copyStableLink,
  EVIDENCE_LABELS,
  EvidenceBadge,
  RecordStatusBadge,
  TagRow,
  ViewModeToggle,
  VISIBILITY_LABELS,
  VisibilityBadge,
} from './Phase3Shared';

interface ResourcesBridgeViewProps {
  workspace: WorkspaceStoreState;
  favorites: string[];
  activeId: string | null;
  onSelectId: (id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onSaveResource: (res: ResourceEntity, isNew: boolean) => void;
  onBulkAddResources: (items: ResourceEntity[]) => void;
  onArchiveResource: (id: string, archive: boolean) => void;
  onOpenSkill: (id: string) => void;
  onOpenTool: (id: string) => void;
  onOpenWorkflow: (id: string) => void;
  onOpenApp: (id: string) => void;
  onOpenKnowledge: (id: string) => void;
  onOpenProject: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  document: 'Document',
  notion: 'Notion page',
  repository: 'Repository',
  reference: 'Reference link',
  file: 'File',
};

const RESOURCE_CATEGORY_OPTIONS: ResourceCategory[] = [
  'Design Systems',
  'Figma',
  'Icons',
  'AI/Automation',
  'UX',
  'Articles/Docs',
  'GitHub',
  'Files',
];

const ACCESS_STATUS_LABELS: Record<ResourceAccessStatus, string> = {
  untested: 'Untested',
  private: 'Private',
  'requires-login': 'Requires login',
  broken: 'Broken',
  available: 'Available',
};

function guessCategoryFromUrl(url: string, label: string): ResourceCategory {
  const hay = `${url} ${label}`.toLowerCase();
  if (hay.includes('figma.com')) return 'Figma';
  if (hay.includes('github.com')) return 'GitHub';
  if (hay.includes('icon')) return 'Icons';
  if (hay.includes('material') || hay.includes('design-system') || hay.includes('atlassian')) {
    return 'Design Systems';
  }
  if (hay.includes('mcp') || hay.includes('openai') || hay.includes('ai')) return 'AI/Automation';
  if (hay.includes('nngroup') || hay.includes('w3.org') || hay.includes('wcag') || hay.includes('laws-of-ux')) {
    return 'UX';
  }
  return 'Articles/Docs';
}

const BulkUrlImportModal: React.FC<{
  existingResources: ResourceEntity[];
  onClose: () => void;
  onImport: (items: ResourceEntity[]) => void;
}> = ({ existingResources, onClose, onImport }) => {
  const [rawText, setRawText] = useState('');
  const [defaultCategory, setDefaultCategory] = useState<ResourceCategory>('Articles/Docs');

  const existingKeys = useMemo(
    () =>
      new Set(
        existingResources
          .map((r) => r.canonicalUrlKey ?? (r.url ? normalizeCanonicalUrl(r.url) : ''))
          .filter(Boolean)
      ),
    [existingResources]
  );

  const previewRows = useMemo(() => {
    const lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    return lines.map((line) => {
      const mdMatch = line.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
      const urlMatch = mdMatch ? mdMatch[2] : line.match(/(https?:\/\/[^\s]+)/)?.[1] ?? '';
      const label = mdMatch
        ? mdMatch[1].trim()
        : urlMatch
        ? (() => {
            try {
              const u = new URL(urlMatch);
              return `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`;
            } catch {
              return urlMatch;
            }
          })()
        : line;
      if (!urlMatch || !isSafeExternalUrl(urlMatch)) {
        return { line, url: '', label, key: '', status: 'invalid' as const };
      }
      const key = normalizeCanonicalUrl(urlMatch);
      if (existingKeys.has(key) || seen.has(key)) {
        return { line, url: urlMatch, label, key, status: 'duplicate' as const };
      }
      seen.add(key);
      return { line, url: urlMatch, label, key, status: 'new' as const };
    });
  }, [rawText, existingKeys]);

  const newRows = previewRows.filter((r) => r.status === 'new');

  const handleConfirm = () => {
    if (newRows.length === 0) return;
    const now = new Date().toISOString();
    const created: ResourceEntity[] = newRows.map((row) => {
      const cat =
        defaultCategory === 'Articles/Docs'
          ? guessCategoryFromUrl(row.url, row.label)
          : defaultCategory;
      return {
        id: `res-${slugifyText(row.label).slice(0, 32)}-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        slug: slugifyText(row.label).slice(0, 48),
        entityType: 'resource',
        title: row.label.slice(0, 120),
        summary: 'Imported via bulk URL entry. Link availability has not been verified.',
        resourceType: row.url.includes('github.com')
          ? 'repository'
          : row.url.includes('notion.com')
          ? 'notion'
          : 'reference',
        category: cat,
        url: row.url,
        canonicalUrlKey: row.key,
        accessStatus: 'untested',
        accessNote: 'Owner-imported reference. External access may require login.',
        evidenceStatus: 'source-provided',
        tags: [cat, 'Bulk Import'],
        sourceIds: [],
        status: 'draft',
        visibility: 'private',
        createdAt: now,
        updatedAt: now,
        version: 1,
      };
    });
    onImport(created);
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
        aria-label="Bulk import URLs"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Bulk URL Import</h2>
            <p className="text-[11px] text-[var(--shell-text-muted)]">
              Paste one URL or Markdown link per line. Canonical keys deduplicate existing records while keeping query parameters like node-id.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="shell-focus w-8 h-8 rounded inline-flex items-center justify-center cursor-pointer"
          >
            <AppIcon name="close" size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="bulk-cat" className="font-medium text-[var(--shell-text-secondary)]">
              Default category
            </label>
            <select
              id="bulk-cat"
              value={defaultCategory}
              onChange={(e) => setDefaultCategory(e.target.value as ResourceCategory)}
              className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            >
              {RESOURCE_CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={'https://m3.material.io/\n[Design Tokens](https://example.com/tokens)'}
            className="shell-focus w-full p-2.5 font-mono-tabular rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
          />

          {previewRows.length > 0 && (
            <div className="rounded-lg border border-[var(--shell-border)] divide-y divide-[var(--shell-border)] max-h-56 overflow-y-auto">
              {previewRows.map((row, idx) => (
                <div
                  key={`${row.line}-${idx}`}
                  className="px-3 py-2 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--shell-text)] truncate">{row.label}</p>
                    <p className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] truncate">
                      {row.key || row.line}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium border shrink-0 ${
                      row.status === 'new'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : row.status === 'duplicate'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--shell-border)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">
            {newRows.length} new · {previewRows.filter((r) => r.status === 'duplicate').length} duplicates skipped
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={newRows.length === 0}
              onClick={handleConfirm}
              className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Import {newRows.length} URL{newRows.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ResourceFormModal: React.FC<{
  editing: ResourceEntity | null;
  onClose: () => void;
  onSubmit: (res: ResourceEntity, isNew: boolean) => void;
}> = ({ editing, onClose, onSubmit }) => {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [resourceType, setResourceType] = useState<ResourceType>(editing?.resourceType ?? 'reference');
  const [category, setCategory] = useState<ResourceCategory>(editing?.category ?? 'Articles/Docs');
  const [accessStatus, setAccessStatus] = useState<ResourceAccessStatus>(
    editing?.accessStatus ?? 'untested'
  );
  const [documentName, setDocumentName] = useState(editing?.documentName ?? '');
  const [sourceDate, setSourceDate] = useState(editing?.sourceDate ?? '');
  const [url, setUrl] = useState(editing?.url ?? '');
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [accessNote, setAccessNote] = useState(
    editing?.accessNote ?? 'Canonical reference stored once for cross-module linking.'
  );
  const [evidenceStatus, setEvidenceStatus] = useState<EvidenceStatus>(
    editing?.evidenceStatus ?? 'source-provided'
  );
  const [visibility, setVisibility] = useState<VisibilityLevel>(editing?.visibility ?? 'private');
  const [tagsText, setTagsText] = useState(editing?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Resource title is required.');
      return;
    }
    if (!isValidOptionalUrl(url)) {
      setError('URL must be a valid http(s) link.');
      return;
    }
    const cleanUrl = url.trim() || undefined;
    const now = new Date().toISOString();
    onSubmit(
      {
        id: editing?.id ?? `source-${slugifyText(title)}-${Date.now().toString(36)}`,
        slug: editing?.slug ?? slugifyText(title),
        entityType: 'resource',
        title: title.trim(),
        resourceType,
        category,
        accessStatus,
        documentName: documentName.trim() || undefined,
        sourceDate: sourceDate.trim() || undefined,
        url: cleanUrl,
        canonicalUrlKey: cleanUrl ? normalizeCanonicalUrl(cleanUrl) : undefined,
        summary: summary.trim() || 'Canonical external reference.',
        accessNote: accessNote.trim() || 'External access may require owner permissions.',
        evidenceStatus,
        notes: editing?.notes,
        sourceIds: editing?.sourceIds ?? [],
        tags: tagsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Edit resource' : 'Add resource'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">
            {editing ? `Edit — ${editing.title}` : 'Add Resource'}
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

        <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs max-h-[78vh] overflow-y-auto">
          <div>
            <label htmlFor="res-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Title *
            </label>
            <input
              id="res-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="res-type" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Type
              </label>
              <select
                id="res-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(RESOURCE_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="res-cat" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Category
              </label>
              <select
                id="res-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {RESOURCE_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="res-access-status" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Access status
              </label>
              <select
                id="res-access-status"
                value={accessStatus}
                onChange={(e) => setAccessStatus(e.target.value as ResourceAccessStatus)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(ACCESS_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="res-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Visibility
              </label>
              <select
                id="res-vis"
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
            <div>
              <label htmlFor="res-ev" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Evidence status
              </label>
              <select
                id="res-ev"
                value={evidenceStatus}
                onChange={(e) => setEvidenceStatus(e.target.value as EvidenceStatus)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(EVIDENCE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="res-date" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Source date (optional)
              </label>
              <input
                id="res-date"
                type="text"
                value={sourceDate}
                onChange={(e) => setSourceDate(e.target.value)}
                placeholder="YYYY-MM-DD"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-doc" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Document name (optional)
            </label>
            <input
              id="res-doc"
              type="text"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div>
            <label htmlFor="res-url" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              External URL (optional)
            </label>
            <input
              id="res-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div>
            <label htmlFor="res-sum" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Summary
            </label>
            <textarea
              id="res-sum"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div>
            <label htmlFor="res-access" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Access note
            </label>
            <input
              id="res-access"
              type="text"
              value={accessNote}
              onChange={(e) => setAccessNote(e.target.value)}
              className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            />
          </div>

          <div>
            <label htmlFor="res-tags" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Tags (comma-separated)
            </label>
            <input
              id="res-tags"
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
              {editing ? 'Save Changes' : 'Save Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ResourcesBridgeView: React.FC<ResourcesBridgeViewProps> = ({
  workspace,
  favorites,
  activeId,
  onSelectId,
  onToggleFavorite,
  onSaveResource,
  onBulkAddResources,
  onArchiveResource,
  onOpenSkill,
  onOpenTool,
  onOpenWorkflow,
  onOpenApp,
  onOpenKnowledge,
  onOpenProject,
  onToast,
}) => {
  const [tab, setTab] = useState<'all' | 'favorites' | 'archived'>('all');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ResourceCategory>('all');
  const [accessFilter, setAccessFilter] = useState<'all' | ResourceAccessStatus>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | VisibilityLevel>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [modalState, setModalState] = useState<{ open: boolean; editing: ResourceEntity | null }>({
    open: false,
    editing: null,
  });
  const [bulkOpen, setBulkOpen] = useState(false);

  const getReferences = (resId: string) => ({
    skills: workspace.skills.filter((s) => s.sourceIds.includes(resId)),
    tools: workspace.tools.filter((t) => t.sourceIds.includes(resId)),
    workflows: workspace.workflows.filter((w) => w.sourceIds.includes(resId)),
    apps: workspace.applications.filter((a) => a.sourceIds.includes(resId)),
    knowledge: workspace.knowledge.filter((k) => k.sourceIds.includes(resId)),
    projects: workspace.projects.filter((p) => p.sourceIds.includes(resId)),
  });

  const activeRes = activeId ? workspace.resources.find((r) => r.id === activeId) : undefined;
  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return workspace.resources.filter((res) => {
      if (tab === 'archived') {
        if (res.status !== 'archived') return false;
      } else {
        if (res.status === 'archived') return false;
        if (tab === 'favorites' && !favorites.includes(res.id)) return false;
      }
      if (categoryFilter !== 'all' && (res.category ?? 'Articles/Docs') !== categoryFilter) {
        return false;
      }
      if (accessFilter !== 'all' && (res.accessStatus ?? 'untested') !== accessFilter) {
        return false;
      }
      if (visibilityFilter !== 'all' && res.visibility !== visibilityFilter) {
        return false;
      }
      if (!q) return true;
      return `${res.title} ${res.summary} ${res.documentName ?? ''} ${res.url ?? ''} ${res.category ?? ''} ${res.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [workspace.resources, tab, favorites, categoryFilter, accessFilter, visibilityFilter, q]);

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    (accessFilter !== 'all' ? 1 : 0) +
    (visibilityFilter !== 'all' ? 1 : 0);

  if (activeRes) {
    const isFav = favorites.includes(activeRes.id);
    const refs = getReferences(activeRes.id);
    const totalRefs =
      refs.skills.length +
      refs.tools.length +
      refs.workflows.length +
      refs.apps.length +
      refs.knowledge.length +
      refs.projects.length;

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectId(null)}
              aria-label="Back to Resources"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">
                  {activeRes.title}
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
                  {RESOURCE_TYPE_LABELS[activeRes.resourceType]}
                </span>
                {activeRes.category && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)]">
                    {activeRes.category}
                  </span>
                )}
                <EvidenceBadge status={activeRes.evidenceStatus} />
                <VisibilityBadge visibility={activeRes.visibility} />
                {activeRes.status === 'archived' && <RecordStatusBadge status="archived" />}
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">
                {activeRes.summary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            {activeRes.url && isSafeExternalUrl(activeRes.url) && (
              <a
                href={activeRes.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90"
              >
                Open source
                <AppIcon name="open_in_new" size={16} />
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                copyStableLink(buildResourcePath(activeRes.id), activeRes.title, onToast)
              }
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] cursor-pointer"
            >
              <AppIcon name="link" size={16} />
              Copy link
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(activeRes.id)}
              aria-pressed={isFav}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="star" size={16} filled={isFav} />
              {isFav ? 'Favorited' : 'Favorite'}
            </button>
            <button
              type="button"
              onClick={() => setModalState({ open: true, editing: activeRes })}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="edit" size={16} />
              Edit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Canonical Source Details</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <dt className="text-[11px] font-medium text-[var(--shell-text-muted)]">Document name</dt>
                  <dd className="text-[var(--shell-text)] font-mono-tabular mt-0.5 break-all">
                    {activeRes.documentName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[var(--shell-text-muted)]">Access status</dt>
                  <dd className="text-[var(--shell-text)] mt-0.5">
                    {ACCESS_STATUS_LABELS[activeRes.accessStatus ?? 'untested']}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-medium text-[var(--shell-text-muted)]">Access note</dt>
                  <dd className="text-[var(--shell-text-secondary)] mt-0.5 leading-relaxed">
                    {activeRes.accessNote}
                  </dd>
                </div>
                {activeRes.url && (
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-medium text-[var(--shell-text-muted)]">External URL</dt>
                    <dd className="mt-0.5 break-all">
                      {isSafeExternalUrl(activeRes.url) ? (
                        <a
                          href={activeRes.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--shell-text)] underline underline-offset-2"
                        >
                          {activeRes.url}
                        </a>
                      ) : (
                        <span className="text-[var(--shell-text-muted)]">{activeRes.url}</span>
                      )}
                      <span className="block text-[11px] text-[var(--shell-text-muted)] mt-1">
                        External links may require authentication or network access outside this workspace.
                      </span>
                    </dd>
                  </div>
                )}
              </dl>
              {activeRes.notes && (
                <div className="pt-2 border-t border-[var(--shell-border)]">
                  <p className="text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">Notes</p>
                  <p className="text-[var(--shell-text-secondary)] leading-relaxed">{activeRes.notes}</p>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">Referenced By</h2>
                <span className="font-mono-tabular text-[11px] text-[var(--shell-text-muted)]">
                  {totalRefs} {totalRefs === 1 ? 'record' : 'records'}
                </span>
              </div>
              {totalRefs === 0 ? (
                <p className="text-[var(--shell-text-muted)]">No workspace records reference this source yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {refs.knowledge.map((k) => (
                    <button key={k.id} type="button" onClick={() => onOpenKnowledge(k.id)} className="shell-focus p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--shell-text)] truncate">{k.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">Knowledge</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                  {refs.projects.map((p) => (
                    <button key={p.id} type="button" onClick={() => onOpenProject(p.id)} className="shell-focus p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--shell-text)] truncate">{p.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">Project</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                  {refs.skills.map((s) => (
                    <button key={s.id} type="button" onClick={() => onOpenSkill(s.id)} className="shell-focus p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--shell-text)] truncate">{s.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">Skill</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                  {refs.tools.map((t) => (
                    <button key={t.id} type="button" onClick={() => onOpenTool(t.id)} className="shell-focus p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--shell-text)] truncate">{t.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">Tool</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                  {refs.workflows.map((w) => (
                    <button key={w.id} type="button" onClick={() => onOpenWorkflow(w.id)} className="shell-focus p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--shell-text)] truncate">{w.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">Workflow</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                  {refs.apps.map((a) => (
                    <button key={a.id} type="button" onClick={() => onOpenApp(a.id)} className="shell-focus p-2.5 rounded-lg border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left cursor-pointer">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--shell-text)] truncate">{a.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)]">AI Studio</p>
                      </div>
                      <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">
                Metadata
              </h2>
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Type</dt>
                  <dd className="font-medium text-[var(--shell-text)]">
                    {RESOURCE_TYPE_LABELS[activeRes.resourceType]}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Category</dt>
                  <dd className="text-[var(--shell-text)]">{activeRes.category ?? 'Articles/Docs'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Evidence</dt>
                  <dd className="text-[var(--shell-text)]">{EVIDENCE_LABELS[activeRes.evidenceStatus]}</dd>
                </div>
              </dl>
              <TagRow tags={activeRes.tags} limit={10} />
              <button
                type="button"
                onClick={() => onArchiveResource(activeRes.id, activeRes.status !== 'archived')}
                className="shell-focus w-full h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
              >
                {activeRes.status === 'archived' ? 'Restore resource' : 'Archive resource'}
              </button>
            </section>
          </aside>
        </div>

        {modalState.open && (
          <ResourceFormModal
            key={modalState.editing?.id ?? 'new'}
            editing={modalState.editing}
            onClose={() => setModalState({ open: false, editing: null })}
            onSubmit={onSaveResource}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resources"
        description="Canonical references, Figma files, GitHub repos, and source documents stored once with canonical URL deduplication."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="playlist_add" size={16} />
              Bulk URLs
            </button>
            <button
              type="button"
              onClick={() => setModalState({ open: true, editing: null })}
              className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="add" size={16} />
              Add Resource
            </button>
          </div>
        }
      />

      <ModuleNav
        items={[
          { id: 'all', label: 'All', count: workspace.resources.filter((r) => r.status !== 'archived').length },
          {
            id: 'favorites',
            label: 'Favorites',
            count: workspace.resources.filter((r) => r.status !== 'archived' && favorites.includes(r.id)).length,
          },
          ...(workspace.resources.some((r) => r.status === 'archived')
            ? [{ id: 'archived', label: 'Archived', count: workspace.resources.filter((r) => r.status === 'archived').length }]
            : []),
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as 'all' | 'favorites' | 'archived')}
        ariaLabel="Resource sections"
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
            placeholder="Search resources, URLs, tags…"
            ariaLabel="Search Resources"
            className="flex-1 min-w-[180px] lg:flex-none lg:w-[320px]"
          />

          <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0 lg:ml-auto">
            {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          </span>

          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </div>

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {categoryFilter !== 'all' && (
              <button type="button" onClick={() => setCategoryFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer">
                {categoryFilter}
                <AppIcon name="close" size={16} />
              </button>
            )}
            {accessFilter !== 'all' && (
              <button type="button" onClick={() => setAccessFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer">
                Access: {ACCESS_STATUS_LABELS[accessFilter]}
                <AppIcon name="close" size={16} />
              </button>
            )}
            {visibilityFilter !== 'all' && (
              <button type="button" onClick={() => setVisibilityFilter('all')} className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer">
                Visibility: {VISIBILITY_LABELS[visibilityFilter]}
                <AppIcon name="close" size={16} />
              </button>
            )}
          </div>
        )}

        {filtersOpen && (
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 text-xs flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="res-f-cat" className="font-medium text-[var(--shell-text-muted)]">Category</label>
              <select id="res-f-cat" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | ResourceCategory)} className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                <option value="all">All categories</option>
                {RESOURCE_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="res-f-acc" className="font-medium text-[var(--shell-text-muted)]">Access status</label>
              <select id="res-f-acc" value={accessFilter} onChange={(e) => setAccessFilter(e.target.value as 'all' | ResourceAccessStatus)} className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                <option value="all">All statuses</option>
                {Object.entries(ACCESS_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="res-f-vis" className="font-medium text-[var(--shell-text-muted)]">Visibility</label>
              <select id="res-f-vis" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value as 'all' | VisibilityLevel)} className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]">
                <option value="all">All visibility</option>
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="bookmarks"
          title="No matching resources"
          description="Add a canonical document, bulk import URLs, or clear your active filters."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((res) => {
            const isFav = favorites.includes(res.id);
            const refs = getReferences(res.id);
            const refCount =
              refs.skills.length +
              refs.tools.length +
              refs.workflows.length +
              refs.apps.length +
              refs.knowledge.length +
              refs.projects.length;
            return (
              <article
                key={res.id}
                className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--shell-border-strong)] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectId(res.id)}
                        className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {res.title}
                      </button>
                      <p className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular truncate">
                        {res.category ?? RESOURCE_TYPE_LABELS[res.resourceType]} ·{' '}
                        {ACCESS_STATUS_LABELS[res.accessStatus ?? 'untested']}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={isFav ? `Unfavorite ${res.title}` : `Favorite ${res.title}`}
                      onClick={() => onToggleFavorite(res.id)}
                      className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0"
                    >
                      <AppIcon name="star" size={16} filled={isFav} />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-2">
                    {res.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <EvidenceBadge status={res.evidenceStatus} />
                    <VisibilityBadge visibility={res.visibility} />
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[var(--shell-border)] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">
                    {refCount} {refCount === 1 ? 'link' : 'links'}
                  </span>
                  <div className="flex items-center gap-3">
                    {res.url && isSafeExternalUrl(res.url) && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shell-focus inline-flex items-center gap-1 text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]"
                      >
                        Open
                        <AppIcon name="open_in_new" size={16} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectId(res.id)}
                      className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline cursor-pointer"
                    >
                      Details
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
          {filtered.map((res) => (
            <div key={res.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectId(res.id)}
                  className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer"
                >
                  {res.title}
                </button>
                <p className="text-xs text-[var(--shell-text-secondary)] truncate">
                  {res.category ?? RESOURCE_TYPE_LABELS[res.resourceType]} · {res.summary}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-[var(--shell-text-muted)]">
                  {ACCESS_STATUS_LABELS[res.accessStatus ?? 'untested']}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectId(res.id)}
                  className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text)] cursor-pointer"
                >
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalState.open && (
        <ResourceFormModal
          key={modalState.editing?.id ?? 'new'}
          editing={modalState.editing}
          onClose={() => setModalState({ open: false, editing: null })}
          onSubmit={onSaveResource}
        />
      )}

      {bulkOpen && (
        <BulkUrlImportModal
          existingResources={workspace.resources}
          onClose={() => setBulkOpen(false)}
          onImport={onBulkAddResources}
        />
      )}
    </div>
  );
};
