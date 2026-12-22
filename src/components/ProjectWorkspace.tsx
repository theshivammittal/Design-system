import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  History,
  LayoutGrid,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { generateTokenBundle } from '../engine/colorEngine';
import { ComponentWorkbench } from './ComponentWorkbench';
import {
  AccessibilityReportView,
  ExportCenterView,
  ProjectOverviewView,
  SettingsQaView,
  ThemeEditorView,
  VersionsView,
} from './WorkspaceViews';
import { ReviewView } from './ReviewView';
import type { BrandConfig, LibraryCategory, Project, QualityChecklistItem, ReviewComment } from '../types/system';

interface ProjectWorkspaceProps {
  project: Project;
  shellTheme: 'light' | 'dark';
  onToggleShellTheme: () => void;
  onBackToProjects: () => void;
  onEditScope: () => void;
  onChangeBrand: (brand: BrandConfig) => void;
  onSaveVersion: (note: string) => void;
  onRestoreVersion: (versionId: string) => void;
  onUpdateQuality: (componentId: string, items: QualityChecklistItem[]) => void;
  onUpdateReviewStatus: (status: NonNullable<Project['reviewStatus']>) => void;
  onAddReviewComment: (comment: Omit<ReviewComment, 'id' | 'createdAt' | 'resolved'>) => void;
  onToggleResolveComment: (commentId: string) => void;
}

type WorkspaceView = 'overview' | 'theme' | 'accessibility' | 'review' | 'versions' | 'export' | 'settings' | 'component';

const CATEGORIES: LibraryCategory[] = ['Foundations', 'Controls', 'Navigation', 'Feedback & Data'];

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  project,
  shellTheme,
  onToggleShellTheme,
  onBackToProjects,
  onEditScope,
  onChangeBrand,
  onSaveVersion,
  onRestoreVersion,
  onUpdateQuality,
  onUpdateReviewStatus,
  onAddReviewComment,
  onToggleResolveComment,
}) => {
  const [view, setView] = useState<WorkspaceView>('overview');
  const [activeComponentId, setActiveComponentId] = useState<string>(
    project.manifest.included[0]?.componentId ?? ''
  );
  const [collapsedRail, setCollapsedRail] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    Workspace: true,
    Foundations: true,
    Controls: true,
    Navigation: true,
    'Feedback & Data': true,
  });

  const tokens = useMemo(() => generateTokenBundle(project.brand), [project.brand]);

  const toggleGroup = (name: string) => {
    setExpandedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  // Search strictly respects active project scope
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return project.manifest.included.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [globalSearch, project.manifest.included]);

  const openComponent = (id: string) => {
    setActiveComponentId(id);
    setView('component');
    setGlobalSearch('');
    setMobileDrawerOpen(false);
  };

  const navigate = (nextView: string) => {
    setView(nextView as WorkspaceView);
    setMobileDrawerOpen(false);
  };

  const activeEntry = project.manifest.included.find((i) => i.componentId === activeComponentId);
  const siblingIds = useMemo(() => {
    if (!activeEntry) return [];
    return project.manifest.included
      .filter((i) => i.category === activeEntry.category && i.group === activeEntry.group)
      .map((i) => i.componentId);
  }, [activeEntry, project.manifest.included]);

  const breadcrumbTrail =
    view === 'component' && activeEntry
      ? `${activeEntry.category} / ${activeEntry.name}`
      : view === 'theme'
      ? 'Theme Editor'
      : view === 'accessibility'
      ? 'Accessibility Report'
      : view === 'review'
      ? 'Client Review'
      : view === 'versions'
      ? 'Versions'
      : view === 'export'
      ? 'Export'
      : view === 'settings'
      ? 'Scope & QA'
      : 'Overview';

  const workspaceItems: { id: WorkspaceView; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid className="w-4 h-4 shrink-0" /> },
    { id: 'theme', label: 'Theme', icon: <Palette className="w-4 h-4 shrink-0" /> },
    { id: 'accessibility', label: 'Accessibility', icon: <Accessibility className="w-4 h-4 shrink-0" /> },
    { id: 'review', label: 'Review', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { id: 'versions', label: 'Versions', icon: <History className="w-4 h-4 shrink-0" /> },
    { id: 'export', label: 'Export', icon: <Download className="w-4 h-4 shrink-0" /> },
    { id: 'settings', label: 'Scope & QA', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const sidebarContent = (isDrawer: boolean) => {
    const compact = !isDrawer && collapsedRail;
    return (
      <div className="h-full flex flex-col bg-[var(--shell-sidebar-bg)] text-[var(--shell-sidebar-text)]">
        {/* Top back / collapse bar */}
        <div className="h-16 px-3.5 flex items-center justify-between border-b border-[var(--shell-sidebar-border)] shrink-0">
          {!compact && (
            <button
              type="button"
              onClick={onBackToProjects}
              className="inline-flex items-center gap-2 text-xs font-medium text-[var(--shell-sidebar-text)] hover:text-white transition-colors truncate"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{project.brief.name}</span>
            </button>
          )}
          {isDrawer ? (
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1.5 rounded text-[var(--shell-sidebar-text)] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setCollapsedRail((v) => !v)}
              className="p-1.5 rounded text-[var(--shell-sidebar-text)] hover:text-white hover:bg-[var(--shell-sidebar-hover)] mx-auto"
              style={{ marginInline: compact ? 'auto' : undefined }}
            >
              {compact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Scrollable Navigation (hidden scrollbar per spec) */}
        <nav aria-label="Project workspace navigation" className="flex-1 overflow-y-auto no-scrollbar px-2.5 py-4 space-y-5">
          {/* Workspace section */}
          <div>
            {!compact && (
              <button
                type="button"
                aria-expanded={expandedGroups.Workspace}
                onClick={() => toggleGroup('Workspace')}
                className="w-full px-2 mb-1.5 flex items-center justify-between text-[11px] font-semibold text-zinc-400 hover:text-zinc-200"
              >
                <span>Workspace</span>
                {expandedGroups.Workspace ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            )}
            {(compact || expandedGroups.Workspace) && (
              <ul className="space-y-0.5">
                {workspaceItems.map((item) => {
                  const active = view === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        title={compact ? item.label : undefined}
                        onClick={() => navigate(item.id)}
                        className={`w-full flex items-center ${compact ? 'justify-center px-0' : 'gap-2.5 px-2.5 pl-4'} h-8 rounded-md text-xs font-medium transition-colors ${
                          active
                            ? 'bg-zinc-800 text-white'
                            : 'text-[var(--shell-sidebar-text)] hover:bg-[var(--shell-sidebar-hover)] hover:text-white'
                        }`}
                      >
                        {item.icon}
                        {!compact && <span className="truncate">{item.label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Library categories (hide empty categories per spec!) */}
          {!compact &&
            CATEGORIES.map((cat) => {
              const items = project.manifest.included.filter((i) => i.category === cat);
              if (items.length === 0) return null;
              const isOpen = expandedGroups[cat] !== false;
              return (
                <div key={cat}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleGroup(cat)}
                    className="w-full px-2 mb-1.5 flex items-center justify-between text-[11px] font-semibold text-zinc-400 hover:text-zinc-200"
                  >
                    <span>{cat}</span>
                    {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                  {isOpen && (
                    <ul className="space-y-0.5">
                      {items.map((item) => {
                        const active = view === 'component' && activeComponentId === item.componentId;
                        return (
                          <li key={item.componentId}>
                            <button
                              type="button"
                              onClick={() => openComponent(item.componentId)}
                              className={`w-full flex items-center gap-2 h-8 pl-5 pr-2.5 rounded-md text-xs transition-colors ${
                                active
                                  ? 'bg-zinc-800 text-white font-medium'
                                  : 'text-[var(--shell-sidebar-text)] hover:bg-[var(--shell-sidebar-hover)] hover:text-white'
                              }`}
                            >
                              <span className="truncate">{item.name}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
        </nav>

        {/* Quiet bottom metadata */}
        {!compact && (
          <div className="px-4 py-3 border-t border-[var(--shell-sidebar-border)] text-[11px] text-zinc-500">
            {project.manifest.platforms.join(' + ')}
            {project.manifest.mobileOS ? ` (${project.manifest.mobileOS})` : ''} · {project.manifest.countsByPlatform.total} items
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[var(--shell-bg)] text-[var(--shell-text)]">
      {/* Desktop persistent dark grey sidebar */}
      <aside
        className="hidden lg:block sticky top-0 h-screen shrink-0 border-r border-[var(--shell-sidebar-border)] transition-all duration-200"
        style={{ width: collapsedRail ? 68 : 248 }}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-[260px] max-w-[85vw] h-full shadow-2xl">{sidebarContent(true)}</div>
          <button
            type="button"
            aria-label="Close overlay"
            className="flex-1 bg-black/50"
            onClick={() => setMobileDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 px-4 md:px-8 flex items-center justify-between gap-4 border-b border-[var(--shell-border)] bg-[var(--shell-surface)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden shell-focus p-2 -ml-1 rounded-md text-[var(--shell-text-secondary)] hover:bg-[var(--shell-surface-subtle)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <nav aria-label="Breadcrumb" className="text-xs text-[var(--shell-text-muted)] truncate">
              <button
                type="button"
                onClick={onBackToProjects}
                className="shell-focus hover:text-[var(--shell-text)] hover:underline underline-offset-2"
              >
                Projects
              </button>
              <span className="mx-1.5" aria-hidden="true">/</span>
              <span className="text-[var(--shell-text)] font-medium">{breadcrumbTrail}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Project-scoped global search */}
            <div className="relative hidden sm:block">
              <Search className="w-3.5 h-3.5 text-[var(--shell-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setGlobalSearch('');
                }}
                placeholder="Search project scope…"
                aria-label="Search components in this project"
                className="shell-focus h-8 w-44 md:w-56 pl-8 pr-3 text-xs rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 text-[var(--shell-text)]"
              />
              {globalSearch.trim() && (
                <div className="absolute right-0 mt-1.5 w-72 max-h-72 overflow-y-auto rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-xl z-40 p-1.5">
                  {searchResults.length === 0 ? (
                    <p className="p-3 text-xs text-[var(--shell-text-muted)]">
                      No matches in this project’s scope.
                    </p>
                  ) : (
                    searchResults.map((res) => (
                      <button
                        key={res.componentId}
                        type="button"
                        onClick={() => openComponent(res.componentId)}
                        className="w-full text-left px-3 py-2 rounded-md hover:bg-[var(--shell-surface-subtle)] text-xs"
                      >
                        <span className="font-medium block text-[var(--shell-text)]">{res.name}</span>
                        <span className="text-[11px] text-[var(--shell-text-muted)]">
                          {res.category} · {res.platforms.join(', ')}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleShellTheme}
              aria-label={`Switch to ${shellTheme === 'light' ? 'dark' : 'light'} mode`}
              className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
            >
              {shellTheme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('export')}
              className="shell-focus h-8 px-3.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 whitespace-nowrap"
            >
              Export
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 md:px-8 py-7">
          {view === 'overview' && (
            <ProjectOverviewView
              project={project}
              tokens={tokens}
              onEditScope={onEditScope}
              onNavigate={navigate}
              onOpenComponent={openComponent}
            />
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
          {view === 'component' && (
            <ComponentWorkbench
              project={project}
              tokens={tokens}
              siblingIds={siblingIds}
              activeComponentId={activeComponentId}
              onSelectComponent={openComponent}
              onUpdateQuality={onUpdateQuality}
            />
          )}
        </main>
      </div>
    </div>
  );
};
