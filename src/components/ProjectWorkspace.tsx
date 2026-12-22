import React, { useMemo, useState } from 'react';
import { generateTokenBundle } from '../engine/colorEngine';
import type { PngBackgroundMode } from '../types/designOs';
import type { BrandConfig, LibraryCategory, Project, QualityChecklistItem, ReviewComment } from '../types/system';
import { ComponentWorkbench } from './ComponentWorkbench';
import { ReviewView } from './ReviewView';
import { AppIcon } from './ui/AppIcon';
import { ModuleNav, SearchField } from './ui/Primitives';
import {
  AccessibilityReportView,
  ExportCenterView,
  ProjectOverviewView,
  SettingsQaView,
  ThemeEditorView,
  VersionsView,
} from './WorkspaceViews';

interface ProjectWorkspaceProps {
  project: Project;
  shellTheme?: 'light' | 'dark';
  pngBackground?: PngBackgroundMode;
  onToggleShellTheme?: () => void;
  onBackToProjects: () => void;
  onEditScope: () => void;
  onChangeBrand: (brand: BrandConfig) => void;
  onSaveVersion: (note: string) => void;
  onRestoreVersion: (versionId: string) => void;
  onUpdateQuality: (componentId: string, items: QualityChecklistItem[]) => void;
  onUpdateReviewStatus: (status: NonNullable<Project['reviewStatus']>) => void;
  onAddReviewComment: (comment: Omit<ReviewComment, 'id' | 'createdAt' | 'resolved'>) => void;
  onToggleResolveComment: (commentId: string) => void;
  onToast?: (tone: 'success' | 'error' | 'info', text: string) => void;
}

type WorkspaceView = 'overview' | 'components' | 'theme' | 'accessibility' | 'review' | 'versions' | 'export' | 'settings';

const CATEGORIES: LibraryCategory[] = ['Foundations', 'Controls', 'Navigation', 'Feedback & Data'];

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  project,
  pngBackground = 'surface',
  onBackToProjects,
  onEditScope,
  onChangeBrand,
  onSaveVersion,
  onRestoreVersion,
  onUpdateQuality,
  onUpdateReviewStatus,
  onAddReviewComment,
  onToggleResolveComment,
  onToast,
}) => {
  const [view, setView] = useState<WorkspaceView>('overview');
  const [activeComponentId, setActiveComponentId] = useState<string>(
    project.manifest.included[0]?.componentId ?? ''
  );
  const [componentSearch, setComponentSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | LibraryCategory>('all');

  const tokens = useMemo(() => generateTokenBundle(project.brand), [project.brand]);

  const filteredComponents = useMemo(() => {
    const q = componentSearch.trim().toLowerCase();
    return project.manifest.included.filter((i) => {
      if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
      );
    });
  }, [componentSearch, categoryFilter, project.manifest.included]);

  const openComponent = (id: string) => {
    setActiveComponentId(id);
    setView('components');
  };

  const activeEntry = project.manifest.included.find((i) => i.componentId === activeComponentId);
  const siblingIds = useMemo(() => {
    if (!activeEntry) return [];
    return project.manifest.included
      .filter((i) => i.category === activeEntry.category && i.group === activeEntry.group)
      .map((i) => i.componentId);
  }, [activeEntry, project.manifest.included]);

  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'components', label: 'Components', count: project.manifest.countsByPlatform.total },
    { id: 'theme', label: 'Theme' },
    { id: 'accessibility', label: 'Accessibility' },
    { id: 'review', label: 'Review' },
    { id: 'versions', label: 'Versions' },
    { id: 'export', label: 'Export' },
    { id: 'settings', label: 'Scope & QA' },
  ];

  const activeVersion = project.versions.find((v) => v.id === project.activeVersionId);

  return (
    <div className="space-y-5">
      {/* Compact Project Context Header inside Design OS main column (no second wide dark sidebar!) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToProjects}
            aria-label="Back to Create Design System"
            className="shell-focus h-8 w-8 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] inline-flex items-center justify-center text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] shrink-0 cursor-pointer"
          >
            <AppIcon name="arrow_back" size={16} />
          </button>

          <span
            className="w-7 h-7 rounded-md shrink-0 border border-black/10 dark:border-white/10"
            style={{ backgroundColor: project.brand.primaryHex }}
            title={`Brand primary: ${project.brand.primaryHex}`}
          />

          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-[var(--shell-text)] truncate">
              {project.brief.name}
            </h1>
            <p className="text-xs text-[var(--shell-text-muted)] truncate">
              {project.brief.client || 'Internal'} · v{activeVersion?.versionNumber ?? '1.0.0'} · {project.manifest.platforms.join(' + ')}
              {project.manifest.mobileOS ? ` (${project.manifest.mobileOS})` : ''}
              {project.hasUnsavedDraft ? ' · Draft edits' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditScope}
            className="shell-focus h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="tune" size={16} />
            Edit scope
          </button>
          <button
            type="button"
            onClick={() => setView('export')}
            className="shell-focus h-8 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="download" size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Unified Horizontal Local Module Navigation */}
      <ModuleNav
        items={navItems}
        activeId={view}
        onChange={(id) => setView(id as WorkspaceView)}
        ariaLabel="Generated design system sections"
      />

      {/* Active Workspace Section */}
      {view === 'overview' && (
        <ProjectOverviewView
          project={project}
          tokens={tokens}
          onEditScope={onEditScope}
          onNavigate={(next) => {
            if (next === 'component') setView('components');
            else setView(next as WorkspaceView);
          }}
          onOpenComponent={openComponent}
        />
      )}

      {view === 'components' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Lightweight scoped component selector */}
          <aside className="lg:col-span-3 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-3 space-y-3 lg:sticky lg:top-[76px]">
            <SearchField
              value={componentSearch}
              onChange={setComponentSearch}
              placeholder="Filter scope…"
              ariaLabel="Filter components in project scope"
            />

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`shell-focus px-2 py-1 text-[11px] font-medium rounded cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                    : 'bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                }`}
              >
                All
              </button>
              {CATEGORIES.map((cat) => {
                const count = project.manifest.included.filter((i) => i.category === cat).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`shell-focus px-2 py-1 text-[11px] font-medium rounded cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                        : 'bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                    }`}
                  >
                    {cat === 'Feedback & Data' ? 'Data' : cat}
                  </button>
                );
              })}
            </div>

            <div className="max-h-[420px] lg:max-h-[60vh] overflow-y-auto no-scrollbar space-y-0.5 pt-1 border-t border-[var(--shell-border)]">
              {filteredComponents.length === 0 ? (
                <p className="p-3 text-xs text-[var(--shell-text-muted)]">No scoped components match.</p>
              ) : (
                filteredComponents.map((item) => {
                  const active = item.componentId === activeComponentId;
                  return (
                    <button
                      key={item.componentId}
                      type="button"
                      onClick={() => setActiveComponentId(item.componentId)}
                      className={`shell-focus w-full px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--shell-sidebar-active-bg)] text-[var(--shell-text)] font-medium'
                          : 'text-[var(--shell-text-secondary)] hover:bg-[var(--shell-surface-subtle)] hover:text-[var(--shell-text)]'
                      }`}
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="text-[10px] text-[var(--shell-text-muted)] shrink-0">
                        {item.platforms.length === 2 ? 'W+M' : item.platforms[0] === 'mobile' ? 'M' : 'W'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Main Component Workbench */}
          <div className="lg:col-span-9 min-w-0">
            <ComponentWorkbench
              project={project}
              tokens={tokens}
              siblingIds={siblingIds}
              activeComponentId={activeComponentId}
              pngBackground={pngBackground}
              onSelectComponent={openComponent}
              onUpdateQuality={onUpdateQuality}
              onToast={onToast}
            />
          </div>
        </div>
      )}

      {view === 'theme' && (
        <ThemeEditorView
          brand={project.brand}
          tokens={tokens}
          onChangeBrand={onChangeBrand}
          onCommitVersion={onSaveVersion}
        />
      )}

      {view === 'accessibility' && <AccessibilityReportView project={project} tokens={tokens} />}

      {view === 'review' && (
        <ReviewView
          project={project}
          tokens={tokens}
          onUpdateStatus={onUpdateReviewStatus}
          onAddComment={onAddReviewComment}
          onToggleResolve={onToggleResolveComment}
        />
      )}

      {view === 'versions' && (
        <VersionsView
          project={project}
          onSaveVersion={onSaveVersion}
          onRestoreVersion={onRestoreVersion}
        />
      )}

      {view === 'export' && <ExportCenterView project={project} />}

      {view === 'settings' && <SettingsQaView project={project} onEditScope={onEditScope} />}
    </div>
  );
};
