import React, { useMemo, useState } from 'react';
import { buildAiStudioPath } from '../../engine/router';
import { isSafeExternalUrl, isValidOptionalUrl, slugifyText } from '../../engine/workspaceStore';
import type {
  ApplicationDevStatus,
  ApplicationEntity,
  ApplicationType,
  OwnerContribution,
  VisibilityLevel,
  WorkspaceStoreState,
} from '../../types/phase3';
import { AppIcon } from '../ui/AppIcon';
import { ConfirmDialog, EmptyState, ModuleNav, PageHeader, SearchField } from '../ui/Primitives';
import {
  APP_DEV_STATUS_LABELS,
  copyStableLink,
  SourceListCard,
  TagRow,
  ViewModeToggle,
  VISIBILITY_LABELS,
  VisibilityBadge,
} from './Phase3Shared';

interface AiStudioViewProps {
  workspace: WorkspaceStoreState;
  favorites: string[];
  activeId: string | null;
  onSelectId: (id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onSaveApp: (app: ApplicationEntity, isNew: boolean) => void;
  onArchiveApp: (id: string, archive: boolean) => void;
  onDeleteApp: (id: string) => void;
  onOpenSkill: (id: string) => void;
  onOpenTool: (id: string) => void;
  onOpenWorkflow: (id: string) => void;
  onOpenResource: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

type StudioTab = 'all' | ApplicationType | 'favorites' | 'archived';

const CONTRIBUTION_LABELS: Record<OwnerContribution, string> = {
  'created-by-me': 'Created by me',
  'contributed-to': 'Contributed to',
  experiment: 'Experiment',
  planned: 'Planned',
};

const APP_TYPE_LABELS: Record<ApplicationType, string> = {
  application: 'Application',
  agent: 'Agent',
  utility: 'Utility',
  experiment: 'Experiment',
};

const EMPTY_FORM: Omit<ApplicationEntity, 'id' | 'slug' | 'entityType' | 'createdAt' | 'updatedAt' | 'version'> = {
  title: '',
  summary: '',
  applicationType: 'application',
  developmentStatus: 'draft',
  contribution: 'created-by-me',
  description: '',
  capabilities: [],
  technologies: [],
  platforms: ['Web'],
  liveUrl: '',
  repoUrl: '',
  mediaUrl: '',
  mediaAlt: '',
  accessNote: '',
  limitations: '',
  notes: '',
  toolIds: [],
  skillIds: [],
  workflowIds: [],
  sourceIds: [],
  tags: [],
  status: 'draft',
  visibility: 'private',
};

const AppFormModal: React.FC<{
  open: boolean;
  editing: ApplicationEntity | null;
  workspace: WorkspaceStoreState;
  onClose: () => void;
  onSubmit: (app: ApplicationEntity, isNew: boolean) => void;
}> = ({ open, editing, workspace, onClose, onSubmit }) => {
  const [form, setForm] = useState(() =>
    editing
      ? {
          title: editing.title,
          summary: editing.summary,
          applicationType: editing.applicationType,
          developmentStatus: editing.developmentStatus,
          contribution: editing.contribution,
          description: editing.description,
          capabilities: editing.capabilities,
          technologies: editing.technologies,
          platforms: editing.platforms,
          liveUrl: editing.liveUrl ?? '',
          repoUrl: editing.repoUrl ?? '',
          mediaUrl: editing.mediaUrl ?? '',
          mediaAlt: editing.mediaAlt ?? '',
          accessNote: editing.accessNote ?? '',
          limitations: editing.limitations ?? '',
          notes: editing.notes ?? '',
          toolIds: editing.toolIds,
          skillIds: editing.skillIds,
          workflowIds: editing.workflowIds,
          sourceIds: editing.sourceIds,
          tags: editing.tags,
          status: editing.status,
          visibility: editing.visibility,
        }
      : { ...EMPTY_FORM }
  );
  const [capsText, setCapsText] = useState(editing ? editing.capabilities.join('\n') : '');
  const [techText, setTechText] = useState(editing ? editing.technologies.join(', ') : '');
  const [tagsText, setTagsText] = useState(editing ? editing.tags.join(', ') : '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Application title is required.');
      return;
    }
    if (!isValidOptionalUrl(form.liveUrl)) {
      setError('Live app URL must be a valid http(s) URL.');
      return;
    }
    if (!isValidOptionalUrl(form.repoUrl)) {
      setError('Repository URL must be a valid http(s) URL.');
      return;
    }
    if (!isValidOptionalUrl(form.mediaUrl)) {
      setError('Media URL must be a valid http(s) URL.');
      return;
    }

    const now = new Date().toISOString();
    const record: ApplicationEntity = {
      id: editing?.id ?? `app-${slugifyText(form.title)}-${Date.now().toString(36)}`,
      slug: editing?.slug ?? slugifyText(form.title),
      entityType: 'application',
      title: form.title.trim(),
      summary: form.summary.trim() || 'Owner-built application entry.',
      applicationType: form.applicationType,
      developmentStatus: form.developmentStatus,
      contribution: form.contribution,
      description: form.description.trim(),
      capabilities: capsText.split('\n').map((s) => s.trim()).filter(Boolean),
      technologies: techText.split(',').map((s) => s.trim()).filter(Boolean),
      platforms: form.platforms.length ? form.platforms : ['Web'],
      liveUrl: form.liveUrl?.trim() || undefined,
      repoUrl: form.repoUrl?.trim() || undefined,
      mediaUrl: form.mediaUrl?.trim() || undefined,
      mediaAlt: form.mediaAlt?.trim() || undefined,
      accessNote: form.accessNote?.trim() || undefined,
      limitations: form.limitations?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
      toolIds: form.toolIds,
      skillIds: form.skillIds,
      workflowIds: form.workflowIds,
      sourceIds: form.sourceIds,
      tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
      status: form.developmentStatus === 'archived' ? 'archived' : form.status,
      visibility: form.visibility,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
      version: editing ? editing.version + 1 : 1,
    };

    onSubmit(record, !editing);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Edit application' : 'Add application'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">
            {editing ? `Edit — ${editing.title}` : 'Add Application'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="close" size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="app-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Title *
              </label>
              <input
                id="app-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Prompt Audit Helper"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="app-summary" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Short purpose
              </label>
              <input
                id="app-summary"
                type="text"
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="One-line explanation of what this application does"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-type" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Type</label>
              <select
                id="app-type"
                value={form.applicationType}
                onChange={(e) => setForm({ ...form, applicationType: e.target.value as ApplicationType })}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(APP_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-dev" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Development status</label>
              <select
                id="app-dev"
                value={form.developmentStatus}
                onChange={(e) => setForm({ ...form, developmentStatus: e.target.value as ApplicationDevStatus })}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(APP_DEV_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-contrib" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Ownership / contribution</label>
              <select
                id="app-contrib"
                value={form.contribution}
                onChange={(e) => setForm({ ...form, contribution: e.target.value as OwnerContribution })}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(CONTRIBUTION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-vis" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Visibility classification</label>
              <select
                id="app-vis"
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value as VisibilityLevel })}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {Object.entries(VISIBILITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-live" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Live app URL (optional)</label>
              <input
                id="app-live"
                type="url"
                value={form.liveUrl}
                onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                placeholder="https://…"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-repo" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Repository URL (optional)</label>
              <input
                id="app-repo"
                type="url"
                value={form.repoUrl}
                onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
                placeholder="https://github.com/…"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="app-desc" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Problem solved & overview</label>
              <textarea
                id="app-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-caps" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Capabilities (one per line)</label>
              <textarea
                id="app-caps"
                rows={3}
                value={capsText}
                onChange={(e) => setCapsText(e.target.value)}
                className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-tech" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Technologies (comma-separated)</label>
              <input
                id="app-tech"
                type="text"
                value={techText}
                onChange={(e) => setTechText(e.target.value)}
                placeholder="React, TypeScript, Gemini API"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
              <label htmlFor="app-tags" className="block font-medium text-[var(--shell-text-secondary)] mb-1 mt-2.5">Tags (comma-separated)</label>
              <input
                id="app-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-media" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Screenshot URL (optional)</label>
              <input
                id="app-media"
                type="url"
                value={form.mediaUrl}
                onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                placeholder="https://…"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-media-alt" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Media alt text</label>
              <input
                id="app-media-alt"
                type="text"
                value={form.mediaAlt}
                onChange={(e) => setForm({ ...form, mediaAlt: e.target.value })}
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            {workspace.tools.length > 0 && (
              <div className="sm:col-span-2 space-y-1.5">
                <span className="font-medium text-[var(--shell-text-secondary)]">Linked Tools</span>
                <div className="flex flex-wrap gap-1.5">
                  {workspace.tools.map((tool) => {
                    const active = form.toolIds.includes(tool.id);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setForm({ ...form, toolIds: toggleId(form.toolIds, tool.id) })}
                        className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                          active
                            ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                            : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'
                        }`}
                      >
                        {tool.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {workspace.skills.length > 0 && (
              <div className="sm:col-span-2 space-y-1.5">
                <span className="font-medium text-[var(--shell-text-secondary)]">Linked Skills</span>
                <div className="flex flex-wrap gap-1.5">
                  {workspace.skills.map((skill) => {
                    const active = form.skillIds.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => setForm({ ...form, skillIds: toggleId(form.skillIds, skill.id) })}
                        className={`shell-focus px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                          active
                            ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                            : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'
                        }`}
                      >
                        {skill.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="app-access" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Access note (optional)</label>
              <input
                id="app-access"
                type="text"
                value={form.accessNote}
                onChange={(e) => setForm({ ...form, accessNote: e.target.value })}
                placeholder="e.g. Local prototype — no live deployment"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div>
              <label htmlFor="app-limit" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Known limitations (optional)</label>
              <input
                id="app-limit"
                type="text"
                value={form.limitations}
                onChange={(e) => setForm({ ...form, limitations: e.target.value })}
                placeholder="e.g. No live pricing or backend auth"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="app-notes" className="block font-medium text-[var(--shell-text-secondary)] mb-1">Notes</label>
              <textarea
                id="app-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
          </div>

          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}

          <p className="text-[11px] text-[var(--shell-text-muted)]">
            Visibility labels are metadata only while data is stored locally in this browser. Do not embed credentials or API keys.
          </p>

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
              {editing ? 'Save Changes' : 'Save Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AiStudioView: React.FC<AiStudioViewProps> = ({
  workspace,
  favorites,
  activeId,
  onSelectId,
  onToggleFavorite,
  onSaveApp,
  onArchiveApp,
  onDeleteApp,
  onOpenSkill,
  onOpenTool,
  onOpenWorkflow,
  onOpenResource,
  onToast,
}) => {
  const [tab, setTab] = useState<StudioTab>('all');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationDevStatus>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ApplicationEntity | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ApplicationEntity | null>(null);

  const activeApp = activeId ? workspace.applications.find((a) => a.id === activeId) : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspace.applications.filter((app) => {
      if (tab === 'archived') {
        if (app.status !== 'archived') return false;
      } else {
        if (app.status === 'archived') return false;
        if (tab === 'favorites' && !favorites.includes(app.id)) return false;
        if (tab !== 'all' && tab !== 'favorites' && app.applicationType !== tab) return false;
      }
      if (statusFilter !== 'all' && app.developmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.summary.toLowerCase().includes(q) ||
        app.technologies.some((t) => t.toLowerCase().includes(q)) ||
        app.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [workspace.applications, tab, favorites, statusFilter, query]);

  if (activeApp) {
    const isFav = favorites.includes(activeApp.id);
    const linkedTools = workspace.tools.filter((t) => activeApp.toolIds.includes(t.id));
    const linkedSkills = workspace.skills.filter((s) => activeApp.skillIds.includes(s.id));
    const linkedWorkflows = workspace.workflows.filter((w) => activeApp.workflowIds.includes(w.id));
    const linkedSources = workspace.resources.filter((r) => activeApp.sourceIds.includes(r.id));

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--shell-border)]">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectId(null)}
              aria-label="Back to AI Studio"
              className="shell-focus h-8 w-8 mt-0.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <AppIcon name="arrow_back" size={16} />
            </button>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">{activeApp.title}</h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
                  {APP_TYPE_LABELS[activeApp.applicationType]}
                </span>
                <VisibilityBadge visibility={activeApp.visibility} />
              </div>
              <p className="text-sm text-[var(--shell-text-secondary)] max-w-2xl">{activeApp.summary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            {activeApp.liveUrl && isSafeExternalUrl(activeApp.liveUrl) && (
              <a
                href={activeApp.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90"
              >
                Open App
                <AppIcon name="open_in_new" size={16} />
              </a>
            )}
            <button
              type="button"
              onClick={() => copyStableLink(buildAiStudioPath(activeApp.id), activeApp.title, onToast)}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="link" size={16} />
              Copy link
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(activeApp.id)}
              aria-pressed={isFav}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="star" size={16} filled={isFav} />
              {isFav ? 'Favorited' : 'Favorite'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(activeApp);
                setFormOpen(true);
              }}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name="edit" size={16} />
              Edit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            {activeApp.mediaUrl && isSafeExternalUrl(activeApp.mediaUrl) && (
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
                <img
                  src={activeApp.mediaUrl}
                  alt={activeApp.mediaAlt || `${activeApp.title} preview`}
                  className="w-full max-h-[380px] object-contain bg-[var(--shell-surface-subtle)]"
                />
              </div>
            )}

            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Overview</h2>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                {activeApp.description || activeApp.summary}
              </p>
              {activeApp.capabilities.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)]">Capabilities</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--shell-text-secondary)]">
                    {activeApp.capabilities.map((cap) => (
                      <li key={cap}>{cap}</li>
                    ))}
                  </ul>
                </div>
              )}
              {activeApp.accessNote && (
                <div className="pt-2 border-t border-[var(--shell-border)]">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)] mb-1">Access note</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)]">{activeApp.accessNote}</p>
                </div>
              )}
              {activeApp.limitations && (
                <div className="pt-2 border-t border-[var(--shell-border)]">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)] mb-1">Limitations</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)]">{activeApp.limitations}</p>
                </div>
              )}
              {activeApp.notes && (
                <div className="pt-2 border-t border-[var(--shell-border)]">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)] mb-1">Notes</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)]">{activeApp.notes}</p>
                </div>
              )}
            </section>

            <SourceListCard sources={linkedSources} onOpenResource={onOpenResource} />
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-semibold text-[var(--shell-text)] pb-2 border-b border-[var(--shell-border)]">Metadata</h2>
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Status</dt>
                  <dd className="font-medium text-[var(--shell-text)]">{APP_DEV_STATUS_LABELS[activeApp.developmentStatus]}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Contribution</dt>
                  <dd className="font-medium text-[var(--shell-text)]">{CONTRIBUTION_LABELS[activeApp.contribution]}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--shell-text-muted)]">Platforms</dt>
                  <dd className="text-[var(--shell-text)]">{activeApp.platforms.join(', ')}</dd>
                </div>
              </dl>
              {activeApp.technologies.length > 0 && (
                <div className="pt-2 border-t border-[var(--shell-border)] space-y-1.5">
                  <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Technologies</p>
                  <TagRow tags={activeApp.technologies} limit={10} />
                </div>
              )}
              {activeApp.repoUrl && isSafeExternalUrl(activeApp.repoUrl) && (
                <a
                  href={activeApp.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shell-focus h-8 px-3 w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
                >
                  <AppIcon name="code" size={16} />
                  Repository
                </a>
              )}
              <div className="pt-2 border-t border-[var(--shell-border)] flex gap-2">
                <button
                  type="button"
                  onClick={() => onArchiveApp(activeApp.id, activeApp.status !== 'archived')}
                  className="shell-focus flex-1 h-8 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
                >
                  {activeApp.status === 'archived' ? 'Restore' : 'Archive'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(activeApp)}
                  className="shell-focus h-8 px-3 rounded-md border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </section>

            {(linkedTools.length > 0 || linkedSkills.length > 0 || linkedWorkflows.length > 0) && (
              <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3 text-xs">
                <h2 className="font-semibold text-[var(--shell-text)]">Related Evidence</h2>
                <div className="space-y-2">
                  {linkedTools.map((t) => (
                    <button key={t.id} type="button" onClick={() => onOpenTool(t.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                      <AppIcon name="build" size={16} className="text-[var(--shell-text-muted)]" />
                      {t.title}
                    </button>
                  ))}
                  {linkedSkills.map((s) => (
                    <button key={s.id} type="button" onClick={() => onOpenSkill(s.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                      <AppIcon name="auto_awesome" size={16} className="text-[var(--shell-text-muted)]" />
                      {s.title}
                    </button>
                  ))}
                  {linkedWorkflows.map((w) => (
                    <button key={w.id} type="button" onClick={() => onOpenWorkflow(w.id)} className="shell-focus w-full text-left flex items-center gap-2 text-[var(--shell-text)] hover:underline cursor-pointer">
                      <AppIcon name="account_tree" size={16} className="text-[var(--shell-text-muted)]" />
                      {w.title}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>

        {formOpen && (
          <AppFormModal
            key={editing?.id ?? 'new'}
            open={formOpen}
            editing={editing}
            workspace={workspace}
            onClose={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            onSubmit={onSaveApp}
          />
        )}

        <ConfirmDialog
          open={Boolean(confirmDelete)}
          title="Delete application?"
          description={`Permanently remove “${confirmDelete?.title ?? ''}” from local workspace storage.`}
          confirmLabel="Delete"
          destructive
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => {
            if (confirmDelete) {
              onDeleteApp(confirmDelete.id);
              onSelectId(null);
            }
            setConfirmDelete(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Studio"
        description="Owner-created applications, agents, utilities, and experiments. External tools and documented skills live under Tools & Skills."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="add" size={16} />
            Add Application
          </button>
        }
      />

      <ModuleNav
        items={[
          { id: 'all', label: 'All', count: workspace.applications.filter((a) => a.status !== 'archived').length },
          { id: 'application', label: 'Applications' },
          { id: 'agent', label: 'Agents' },
          { id: 'utility', label: 'Utilities' },
          { id: 'experiment', label: 'Experiments' },
          { id: 'favorites', label: 'Favorites', count: workspace.applications.filter((a) => a.status !== 'archived' && favorites.includes(a.id)).length },
          ...(workspace.applications.some((a) => a.status === 'archived')
            ? [{ id: 'archived', label: 'Archived', count: workspace.applications.filter((a) => a.status === 'archived').length }]
            : []),
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as StudioTab)}
        ariaLabel="AI Studio sections"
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
            {statusFilter !== 'all' && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] leading-none">
                1
              </span>
            )}
          </button>

          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search applications, tech, tags…"
            ariaLabel="Search AI Studio"
            className="flex-1 min-w-[180px]"
          />

          <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0">
            {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          </span>

          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </div>

        {statusFilter !== 'all' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
            >
              Status: {APP_DEV_STATUS_LABELS[statusFilter]}
              <AppIcon name="close" size={16} />
            </button>
          </div>
        )}

        {filtersOpen && (
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 text-xs flex flex-wrap items-center gap-3">
            <label htmlFor="studio-status-filter" className="text-[var(--shell-text-muted)] font-medium">
              Development status
            </label>
            <select
              id="studio-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ApplicationDevStatus)}
              className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
            >
              <option value="all">All statuses</option>
              {Object.entries(APP_DEV_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        workspace.applications.length === 0 ? (
          <EmptyState
            icon="auto_awesome"
            title="No owner-built applications yet"
            description="Use Add Application in the top right to record a real app, prototype, agent, utility, or experiment. External tools and documented skills live under Tools & Skills."
          />
        ) : (
          <EmptyState
            icon="search"
            title="No matching applications"
            description="Clear or adjust your search and filters to view other entries."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  setTab('all');
                }}
                className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] cursor-pointer"
              >
                Clear filters
              </button>
            }
          />
        )
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((app) => {
            const isFav = favorites.includes(app.id);
            return (
              <article key={app.id} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden flex flex-col hover:border-[var(--shell-border-strong)] transition-colors">
                {app.mediaUrl && isSafeExternalUrl(app.mediaUrl) ? (
                  <img
                    src={app.mediaUrl}
                    alt={app.mediaAlt || app.title}
                    className="h-36 w-full object-cover border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]"
                  />
                ) : (
                  <div className="h-24 w-full border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/60 flex items-center justify-center text-[var(--shell-text-muted)]">
                    <AppIcon name="auto_awesome" size={24} />
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectId(app.id)}
                        className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {app.title}
                      </button>
                      <button
                        type="button"
                        aria-label={isFav ? `Remove ${app.title} from favorites` : `Add ${app.title} to favorites`}
                        onClick={() => onToggleFavorite(app.id)}
                        className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0"
                      >
                        <AppIcon name="star" size={16} filled={isFav} />
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--shell-text-muted)]">
                      {APP_TYPE_LABELS[app.applicationType]} · {APP_DEV_STATUS_LABELS[app.developmentStatus]} · {CONTRIBUTION_LABELS[app.contribution]}
                    </p>
                    <p className="text-xs text-[var(--shell-text-secondary)] line-clamp-2">{app.summary}</p>
                    <TagRow tags={app.technologies} limit={3} />
                  </div>

                  <div className="pt-2.5 border-t border-[var(--shell-border)] flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onSelectId(app.id)}
                      className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline cursor-pointer"
                    >
                      View details
                      <AppIcon name="arrow_forward" size={16} />
                    </button>
                    {app.liveUrl && isSafeExternalUrl(app.liveUrl) && (
                      <a
                        href={app.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shell-focus inline-flex items-center gap-1 text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]"
                      >
                        Open App
                        <AppIcon name="open_in_new" size={16} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]">
          {filtered.map((app) => (
            <div key={app.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <button
                  type="button"
                  onClick={() => onSelectId(app.id)}
                  className="shell-focus text-sm font-semibold text-[var(--shell-text)] hover:underline text-left cursor-pointer"
                >
                  {app.title}
                </button>
                <p className="text-xs text-[var(--shell-text-secondary)] truncate">{app.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-xs">
                <span className="text-[11px] text-[var(--shell-text-muted)]">{APP_DEV_STATUS_LABELS[app.developmentStatus]}</span>
                <VisibilityBadge visibility={app.visibility} />
                <button
                  type="button"
                  onClick={() => onSelectId(app.id)}
                  className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text)] cursor-pointer"
                >
                  Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <AppFormModal
          key={editing?.id ?? 'new'}
          open={formOpen}
          editing={editing}
          workspace={workspace}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={onSaveApp}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete application?"
        description={`Permanently remove “${confirmDelete?.title ?? ''}” from local workspace storage.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) onDeleteApp(confirmDelete.id);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
};
