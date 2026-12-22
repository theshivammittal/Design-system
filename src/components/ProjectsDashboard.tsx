import React, { useMemo, useState } from 'react';
import {
  Archive,
  Copy,
  FolderOpen,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { ProductType, Project } from '../types/system';

interface ProjectsDashboardProps {
  projects: Project[];
  designerName: string;
  shellTheme: 'light' | 'dark';
  storageNotice?: string;
  onToggleTheme: () => void;
  onSignOut: () => void;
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
  designerName,
  shellTheme,
  storageNotice,
  onToggleTheme,
  onSignOut,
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
    <div className="min-h-screen flex flex-col bg-[var(--shell-bg)] text-[var(--shell-text)]">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-20 h-16 px-5 md:px-10 flex items-center justify-between gap-6 border-b border-[var(--shell-border)] bg-[var(--shell-surface)]">
        <span className="text-base font-semibold tracking-tight text-[var(--shell-text)] whitespace-nowrap shrink-0">
          Universal Smart Design System
        </span>

        <div className="hidden md:flex items-center gap-6 text-xs text-[var(--shell-text-muted)] whitespace-nowrap shrink-0">
          <span className="font-mono-tabular">{counts.active} active</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{totalComponents} scoped definitions</span>
          <span aria-hidden="true">·</span>
          <span>Local demo storage</span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${shellTheme === 'light' ? 'dark' : 'light'} theme`}
            className="shell-focus h-9 px-2.5 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors"
          >
            {shellTheme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Open demo sign-in screen"
            title={`Signed in as ${designerName} (demo)`}
            className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{designerName.split(' ')[0]}</span>
          </button>
          <button
            type="button"
            onClick={onCreateProject}
            className="shell-focus h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            New project
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 md:px-10 py-8 md:py-10">
        {storageNotice && (
          <div
            role="status"
            className="mb-6 p-3.5 rounded-lg border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs text-[var(--shell-text-secondary)]"
          >
            {storageNotice}
          </div>
        )}

        {/* Heading + quiet summary */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--shell-border)]">
          <div>
            <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[var(--shell-text)]">
              Projects
            </h1>
            <p className="mt-1.5 text-sm text-[var(--shell-text-secondary)] max-w-2xl">
              Generate isolated, platform-aware design systems from product requirements. Mobile, web, and dual-platform scopes never leak unrelated components or desktop variants.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetSamples}
            className="shell-focus self-start md:self-auto text-xs font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Restore sample projects
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Interactive status segmented buttons */}
            <div className="inline-flex items-center p-1 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
              {(['active', 'archived', 'all'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`shell-focus px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize ${
                    statusTab === tab
                      ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                      : 'text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                  }`}
                >
                  {tab} <span className="ml-1 font-mono-tabular opacity-70">{counts[tab]}</span>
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

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[var(--shell-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, clients…"
              aria-label="Search projects"
              className="shell-focus w-full h-9 pl-9 pr-8 text-xs rounded-lg bg-[var(--shell-surface)] border border-[var(--shell-border)] text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="shell-focus absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Project List Table / Cards */}
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] py-16 px-6 text-center">
            <p className="text-base font-medium text-[var(--shell-text)]">No matching projects</p>
            <p className="mt-1 text-sm text-[var(--shell-text-secondary)]">
              {projects.length === 0
                ? 'Create your first project to generate a scoped design system.'
                : 'Adjust your search query or filters to view other projects.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {(query || typeFilter !== 'all' || statusTab !== 'active') && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={onCreateProject}
                className="shell-focus h-9 px-4 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90"
              >
                Create project
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text-muted)]">
                    <th className="py-3 px-5">Project</th>
                    <th className="py-3 px-4">Platform Scope</th>
                    <th className="py-3 px-4 text-right">Components</th>
                    <th className="py-3 px-4 text-right">Tokens</th>
                    <th className="py-3 px-4 text-right">AA Pass</th>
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
                        ? `Mobile · ${project.manifest.mobileOS === 'ios' ? 'iOS' : project.manifest.mobileOS === 'android' ? 'Android' : 'Cross-platform'}`
                        : `Web · ${project.manifest.webViewports.length} viewports`;

                    return (
                      <tr
                        key={project.id}
                        className="group hover:bg-[var(--shell-surface-subtle)]/70 transition-colors"
                      >
                        <td className="py-4 px-5">
                          <div className="flex items-start gap-3.5">
                            <span
                              className="mt-0.5 w-8 h-8 rounded-md shrink-0 border border-black/10 dark:border-white/10"
                              style={{ backgroundColor: project.brand.primaryHex }}
                              title={`Brand primary: ${project.brand.primaryHex}`}
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenProject(project.id)}
                                className="shell-focus text-left font-medium text-[var(--shell-text)] hover:underline underline-offset-2 truncate max-w-[260px] block"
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

                        <td className="py-4 px-4">
                          <p className="text-xs font-medium text-[var(--shell-text)]">
                            {PRODUCT_TYPE_LABELS[project.brief.productType]}
                          </p>
                          <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">{platformDesc}</p>
                        </td>

                        <td className="py-4 px-4 text-right font-mono-tabular text-xs text-[var(--shell-text)]">
                          {project.manifest.countsByPlatform.total}
                          <span className="text-[var(--shell-text-muted)] block text-[11px]">
                            {project.manifest.countsByPlatform.excluded} excl.
                          </span>
                        </td>

                        <td className="py-4 px-4 text-right font-mono-tabular text-xs text-[var(--shell-text)]">
                          {project.manifest.resolvedTokenIds.length}
                        </td>

                        <td className="py-4 px-4 text-right font-mono-tabular text-xs text-[var(--shell-text)]">
                          {activeVer?.passRate ?? 100}%
                        </td>

                        <td className="py-4 px-4 text-xs text-[var(--shell-text-secondary)] whitespace-nowrap">
                          {formatRelativeDate(project.updatedAt)}
                        </td>

                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              aria-label={`Open ${project.brief.name}`}
                              title="Open workspace"
                              className="shell-focus h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateProject(project.id)}
                              aria-label={`Duplicate ${project.brief.name}`}
                              title="Duplicate project"
                              className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleArchive(project.id)}
                              aria-label={project.archived ? `Restore ${project.brief.name}` : `Archive ${project.brief.name}`}
                              title={project.archived ? 'Restore project' : 'Archive project'}
                              className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors"
                            >
                              {project.archived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(project)}
                              aria-label={`Delete ${project.brief.name}`}
                              title="Delete project"
                              className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-[var(--shell-surface-subtle)] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
      </main>

      {/* Accessible delete confirmation dialog */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 shadow-xl">
            <h2 id="delete-title" className="text-lg font-semibold text-[var(--shell-text)]">
              Delete “{confirmDelete.brief.name}”?
            </h2>
            <p className="mt-2 text-sm text-[var(--shell-text-secondary)]">
              This removes the project, its token configuration, and {confirmDelete.versions.length} saved version snapshot(s) from local browser storage. This cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="shell-focus h-9 px-4 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700"
              >
                Delete project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
