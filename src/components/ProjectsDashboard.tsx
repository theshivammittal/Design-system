import React, { useMemo, useState } from 'react';
import type { ProductType, Project } from '../types/system';
import { AppIcon } from './ui/AppIcon';
import { ConfirmDialog, EmptyState, SearchField, StatusNotice, ViewSwitcher } from './ui/Primitives';

interface ProjectsDashboardProps {
  projects: Project[];
  designerName?: string;
  shellTheme?: 'light' | 'dark';
  storageNotice?: string;
  embedded?: boolean;
  onToggleTheme?: () => void;
  onSignOut?: () => void;
  onCreateProject: () => void;
  onOpenProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onToggleArchive: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onResetSamples: () => void;
}

const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  website: 'Website',
  'web-app': 'Web App / SaaS',
  'mobile-app': 'Mobile App',
  'web-mobile': 'Web + Mobile',
  custom: 'Custom',
};

function formatRelativeDate(iso: string): string {
  const diffDays = Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const ProjectsDashboard: React.FC<ProjectsDashboardProps> = ({
  projects,
  storageNotice,
  embedded = false,
  onCreateProject,
  onOpenProject,
  onDuplicateProject,
  onToggleArchive,
  onDeleteProject,
  onResetSamples,
}) => {
  const [query, setQuery] = useState('');
  const [statusTab, setStatusTab] = useState<'active' | 'archived' | 'all'>('active');
  const [typeFilter, setTypeFilter] = useState<'all' | ProductType>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (statusTab === 'active' && p.archived) return false;
        if (statusTab === 'archived' && !p.archived) return false;
        if (typeFilter !== 'all' && p.brief.productType !== typeFilter) return false;
        if (!q) return true;
        return (
          p.brief.name.toLowerCase().includes(q) ||
          p.brief.client.toLowerCase().includes(q) ||
          p.brief.description.toLowerCase().includes(q) ||
          p.manifest.platforms.join(' ').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [projects, query, statusTab, typeFilter]);

  const counts = useMemo(
    () => ({
      active: projects.filter((p) => !p.archived).length,
      archived: projects.filter((p) => p.archived).length,
      all: projects.length,
    }),
    [projects]
  );

  const totalComponents = useMemo(
    () => projects.reduce((sum, p) => sum + (p.archived ? 0 : p.manifest.countsByPlatform.total), 0),
    [projects]
  );

  const clearFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setStatusTab('all');
  };

  return (
    <div className="space-y-5">
      {storageNotice && (
        <StatusNotice tone="warning" title="Storage notice">
          {storageNotice}
        </StatusNotice>
      )}

      {/* Honest local-storage & summary bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--shell-text-muted)]">
          <span className="font-mono-tabular">{counts.active} active</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{totalComponents} scoped definitions</span>
          <span aria-hidden="true">·</span>
          <span>Local demo storage (browser only)</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetSamples}
            className="shell-focus text-xs font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Restore samples
          </button>
          {!embedded && (
            <button
              type="button"
              onClick={onCreateProject}
              className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="add" size={16} />
              New system
            </button>
          )}
        </div>
      </div>

      {/* Standard toolbar order: tabs -> filters -> search -> view controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
            {(['active', 'archived', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`shell-focus px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap capitalize cursor-pointer ${
                  statusTab === tab
                    ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                    : 'text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                }`}
              >
                {tab} <span className="ml-1 font-mono-tabular opacity-65">{counts[tab]}</span>
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by product type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ProductType)}
            className="shell-focus h-9 px-3 text-xs font-medium rounded-lg bg-[var(--shell-surface)] border border-[var(--shell-border)] text-[var(--shell-text)]"
          >
            <option value="all">All product types</option>
            <option value="website">Website</option>
            <option value="web-app">Web App / SaaS</option>
            <option value="mobile-app">Mobile App</option>
            <option value="web-mobile">Web + Mobile</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search projects, clients…"
            ariaLabel="Search generated design systems"
            className="flex-1 sm:w-64 lg:flex-none"
          />
          <ViewSwitcher mode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <EmptyState
          icon="layers"
          title="No matching design systems"
          description={
            projects.length === 0
              ? 'Create your first project to generate a scoped, platform-aware design system.'
              : 'Adjust your search query or filters to view other generated systems.'
          }
          secondaryAction={
            (query || typeFilter !== 'all' || statusTab !== 'active') && (
              <button
                type="button"
                onClick={clearFilters}
                className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                Clear filters
              </button>
            )
          }
          action={
            <button
              type="button"
              onClick={onCreateProject}
              className="shell-focus h-9 px-4 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer"
            >
              Create design system
            </button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const activeVer = project.versions.find((v) => v.id === project.activeVersionId);
            return (
              <article
                key={project.id}
                className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--shell-border-strong)] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="mt-0.5 w-8 h-8 rounded-md shrink-0 border border-black/10 dark:border-white/10"
                        style={{ backgroundColor: project.brand.primaryHex }}
                        title={`Primary color: ${project.brand.primaryHex}`}
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 truncate block max-w-full cursor-pointer"
                        >
                          {project.brief.name}
                        </button>
                        <p className="text-[11px] text-[var(--shell-text-muted)] truncate mt-0.5">
                          {project.brief.client || 'Internal'} · v{activeVer?.versionNumber ?? '1.0.0'}
                          {project.archived ? ' · Archived' : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--shell-text-secondary)] line-clamp-2 leading-relaxed">
                    {project.brief.description || `${PRODUCT_TYPE_LABELS[project.brief.productType]} scoped system`}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--shell-border)] text-xs font-mono-tabular">
                    <div>
                      <span className="text-[10px] font-sans text-[var(--shell-text-muted)] block">Items</span>
                      {project.manifest.countsByPlatform.total}
                    </div>
                    <div>
                      <span className="text-[10px] font-sans text-[var(--shell-text-muted)] block">Tokens</span>
                      {project.manifest.resolvedTokenIds.length}
                    </div>
                    <div>
                      <span className="text-[10px] font-sans text-[var(--shell-text-muted)] block">Pair Check</span>
                      {activeVer?.passRate ?? 100}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--shell-border)]">
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="shell-focus h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                  >
                    <AppIcon name="folder_open" size={16} />
                    Open
                  </button>
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(project.id)}
                      aria-label={`Duplicate ${project.brief.name}`}
                      title="Duplicate"
                      className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                    >
                      <AppIcon name="content_copy" size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchive(project.id)}
                      aria-label={project.archived ? `Restore ${project.brief.name}` : `Archive ${project.brief.name}`}
                      title={project.archived ? 'Restore' : 'Archive'}
                      className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                    >
                      <AppIcon name={project.archived ? 'refresh' : 'archive'} size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(project)}
                      aria-label={`Delete ${project.brief.name}`}
                      title="Delete"
                      className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                    >
                      <AppIcon name="delete" size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text-muted)]">
                  <th className="py-3 px-5">System</th>
                  <th className="py-3 px-4">Platform Scope</th>
                  <th className="py-3 px-4 text-right">Components</th>
                  <th className="py-3 px-4 text-right">Tokens</th>
                  <th className="py-3 px-4 text-right" title="Automated color-token contrast pair checks only">
                    Pair Check
                  </th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--shell-border)] text-sm">
                {filtered.map((project) => {
                  const activeVer = project.versions.find((v) => v.id === project.activeVersionId);
                  const platformDesc =
                    project.manifest.platforms.length === 2
                      ? `Web + Mobile (${project.manifest.mobileOS ?? 'cross-platform'})`
                      : project.manifest.platforms[0] === 'mobile'
                      ? `Mobile · ${
                          project.manifest.mobileOS === 'ios'
                            ? 'iOS'
                            : project.manifest.mobileOS === 'android'
                            ? 'Android'
                            : 'Cross-platform'
                        }`
                      : `Web · ${project.manifest.webViewports.length} viewports`;

                  return (
                    <tr
                      key={project.id}
                      className="group hover:bg-[var(--shell-surface-subtle)]/70 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-start gap-3">
                          <span
                            className="mt-0.5 w-8 h-8 rounded-md shrink-0 border border-black/10 dark:border-white/10"
                            style={{ backgroundColor: project.brand.primaryHex }}
                            title={`Brand primary: ${project.brand.primaryHex}`}
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              className="shell-focus text-left font-medium text-[var(--shell-text)] hover:underline underline-offset-2 truncate max-w-[260px] block cursor-pointer"
                            >
                              {project.brief.name}
                            </button>
                            <p className="text-xs text-[var(--shell-text-muted)] mt-0.5 truncate max-w-[300px]">
                              {project.brief.client || 'Internal'} · v{activeVer?.versionNumber ?? '1.0.0'}
                              {project.hasUnsavedDraft ? ' · Draft edits' : ''}
                              {project.archived ? ' · Archived' : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-[var(--shell-text)]">
                          {PRODUCT_TYPE_LABELS[project.brief.productType]}
                        </p>
                        <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">{platformDesc}</p>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono-tabular text-xs text-[var(--shell-text)]">
                        {project.manifest.countsByPlatform.total}
                        <span className="text-[var(--shell-text-muted)] block text-[11px]">
                          {project.manifest.countsByPlatform.excluded} excl.
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono-tabular text-xs text-[var(--shell-text)]">
                        {project.manifest.resolvedTokenIds.length}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono-tabular text-xs text-[var(--shell-text)]">
                        {activeVer?.passRate ?? 100}%
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[var(--shell-text-secondary)] whitespace-nowrap">
                        {formatRelativeDate(project.updatedAt)}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            aria-label={`Open ${project.brief.name}`}
                            className="shell-focus h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                          >
                            <AppIcon name="folder_open" size={16} />
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(project.id)}
                            aria-label={`Duplicate ${project.brief.name}`}
                            title="Duplicate"
                            className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                          >
                            <AppIcon name="content_copy" size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleArchive(project.id)}
                            aria-label={project.archived ? `Restore ${project.brief.name}` : `Archive ${project.brief.name}`}
                            title={project.archived ? 'Restore' : 'Archive'}
                            className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                          >
                            <AppIcon name={project.archived ? 'refresh' : 'archive'} size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(project)}
                            aria-label={`Delete ${project.brief.name}`}
                            title="Delete"
                            className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                          >
                            <AppIcon name="delete" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={confirmDelete ? `Delete “${confirmDelete.brief.name}”?` : ''}
        description={
          confirmDelete
            ? `This removes the project, its token configuration, and ${confirmDelete.versions.length} saved version snapshot(s) from local browser storage. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete system"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) {
            onDeleteProject(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
};
