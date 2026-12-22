import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MASTER_LIBRARY_CATALOG } from '../engine/masterLibraryExtras';
import {
  TOP_NAV_ITEMS,
  type AppearanceMode,
  type DesignOsPreferences,
  type TopModuleId,
} from '../types/designOs';
import type { Phase3EntityType, WorkspaceStoreState } from '../types/phase3';
import type { Project } from '../types/system';
import { AppIcon } from './ui/AppIcon';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface DesignOsShellProps {
  activeModule: TopModuleId;
  breadcrumbs: BreadcrumbItem[];
  preferences: DesignOsPreferences;
  resolvedTheme: 'light' | 'dark';
  projects: Project[];
  workspace?: WorkspaceStoreState;
  authEmail?: string;
  authPhotoUrl?: string;
  canPublish?: boolean;
  isPublished?: boolean;
  hasUnpublishedChanges?: boolean;
  onOpenPublish?: () => void;
  onViewPortfolio?: () => void;
  onSignOut?: () => void;
  onNavigateModule: (moduleId: TopModuleId) => void;
  onOpenLibraryItem: (componentId: string) => void;
  onOpenGeneratorProject: (projectId: string) => void;
  onOpenPhase3Entity?: (entityType: Phase3EntityType, entityId: string) => void;
  onChangeAppearance: (mode: AppearanceMode) => void;
  onToggleSidebar: () => void;
  children: React.ReactNode;
}

export const DesignOsShell: React.FC<DesignOsShellProps> = ({
  activeModule,
  breadcrumbs,
  preferences,
  resolvedTheme,
  projects,
  workspace,
  authEmail,
  authPhotoUrl,
  canPublish = false,
  isPublished = false,
  hasUnpublishedChanges = false,
  onOpenPublish,
  onViewPortfolio,
  onSignOut,
  onNavigateModule,
  onOpenLibraryItem,
  onOpenGeneratorProject,
  onOpenPhase3Entity,
  onChangeAppearance,
  onToggleSidebar,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [appearanceMenuOpen, setAppearanceMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const appearanceRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);

  const collapsed = preferences.sidebarCollapsed;

  // Lock body scroll and close on Escape for mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  // Close popovers on outside click / Escape
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (appearanceRef.current && !appearanceRef.current.contains(target)) {
        setAppearanceMenuOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setAppearanceMenuOpen(false);
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Honest global search across authorized routes, real registry, generator systems, and non-archived Phase 3 records
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        modules: [],
        library: [],
        generator: [],
        applications: [],
        projects: [],
        tools: [],
        skills: [],
        workflows: [],
        knowledge: [],
        resources: [],
      };
    }

    const modules = TOP_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    ).slice(0, 4);

    const library = MASTER_LIBRARY_CATALOG.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q)
    ).slice(0, 5);

    const generator = projects
      .filter(
        (p) =>
          !p.archived &&
          (p.brief.name.toLowerCase().includes(q) ||
            p.brief.client.toLowerCase().includes(q) ||
            p.brief.productType.toLowerCase().includes(q))
      )
      .slice(0, 4);

    const applications = (workspace?.applications ?? [])
      .filter(
        (a) =>
          a.status !== 'archived' &&
          `${a.title} ${a.summary} ${a.technologies.join(' ')} ${a.tags.join(' ')}`
            .toLowerCase()
            .includes(q)
      )
      .slice(0, 4);

    const portfolioProjects = (workspace?.projects ?? [])
      .filter(
        (p) =>
          p.status !== 'archived' &&
          `${p.title} ${p.summary} ${p.category} ${p.clientAlias ?? ''} ${p.tags.join(' ')}`
            .toLowerCase()
            .includes(q)
      )
      .slice(0, 4);

    const tools = (workspace?.tools ?? [])
      .filter(
        (t) =>
          t.status !== 'archived' &&
          `${t.title} ${t.provider} ${t.summary} ${t.tags.join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const skills = (workspace?.skills ?? [])
      .filter(
        (s) =>
          s.status !== 'archived' &&
          `${s.title} ${s.summary} ${s.category} ${s.tags.join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const workflows = (workspace?.workflows ?? [])
      .filter(
        (w) =>
          w.status !== 'archived' &&
          `${w.title} ${w.goal} ${w.category} ${w.tags.join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const knowledge = (workspace?.knowledge ?? [])
      .filter(
        (k) =>
          k.status !== 'archived' &&
          `${k.title} ${k.summary} ${k.category} ${k.tags.join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const resources = (workspace?.resources ?? [])
      .filter(
        (r) =>
          r.status !== 'archived' &&
          `${r.title} ${r.summary} ${r.documentName ?? ''} ${r.tags.join(' ')}`
            .toLowerCase()
            .includes(q)
      )
      .slice(0, 4);

    return {
      modules,
      library,
      generator,
      applications,
      projects: portfolioProjects,
      tools,
      skills,
      workflows,
      knowledge,
      resources,
    };
  }, [searchQuery, projects, workspace]);

  const hasResults =
    searchResults.modules.length > 0 ||
    searchResults.library.length > 0 ||
    searchResults.generator.length > 0 ||
    searchResults.applications.length > 0 ||
    searchResults.projects.length > 0 ||
    searchResults.tools.length > 0 ||
    searchResults.skills.length > 0 ||
    searchResults.workflows.length > 0 ||
    searchResults.knowledge.length > 0 ||
    searchResults.resources.length > 0;

  const workspaceItems = TOP_NAV_ITEMS.filter((i) => i.group === 'workspace');
  const managementItems = TOP_NAV_ITEMS.filter((i) => i.group === 'management');

  const ownerInitials = preferences.ownerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'SM';

  const safeAuthPhoto =
    authPhotoUrl && authPhotoUrl.startsWith('https://') ? authPhotoUrl : undefined;
  const resolvedAvatarUrl = preferences.ownerAvatarDataUrl || safeAuthPhoto;

  const renderSidebarNav = (isDrawer: boolean) => {
    const isCompact = !isDrawer && collapsed;

    const renderGroup = (label: string, items: typeof TOP_NAV_ITEMS) => (
      <div key={label} className="space-y-1">
        {!isCompact && (
          <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--shell-text-muted)] whitespace-nowrap select-none">
            {label}
          </p>
        )}
        {isCompact && <div className="mx-3 my-2 h-px bg-[var(--shell-sidebar-border)]" aria-hidden="true" />}
        <ul className="space-y-0.5">
          {items.map((item) => {
            const active = activeModule === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  title={isCompact ? item.label : item.label}
                  aria-current={active ? 'page' : undefined}
                  aria-label={isCompact ? item.label : undefined}
                  onClick={() => {
                    onNavigateModule(item.id);
                    if (isDrawer) setMobileOpen(false);
                  }}
                  className={`shell-focus w-full h-8 rounded-md flex items-center transition-colors cursor-pointer ${
                    isCompact ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                  } ${
                    active
                      ? 'bg-[var(--shell-sidebar-active-bg)] text-[var(--shell-sidebar-text-active)] font-medium'
                      : 'text-[var(--shell-sidebar-text)] hover:bg-[var(--shell-sidebar-hover)] hover:text-[var(--shell-sidebar-text-active)]'
                  }`}
                >
                  <AppIcon name={item.icon} size={20} filled={active} />
                  {!isCompact && (
                    <span className="text-[13px] leading-none whitespace-nowrap truncate">
                      {item.label}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );

    return (
      <div className="h-full flex flex-col bg-[var(--shell-sidebar-bg)] border-r border-[var(--shell-sidebar-border)]">
        {/* Brand header */}
        <div
          className="px-3 flex items-center justify-between border-b border-[var(--shell-sidebar-border)] shrink-0"
          style={{ height: 'var(--os-header-h)' }}
        >
          {!isCompact ? (
            <button
              type="button"
              onClick={() => {
                onNavigateModule('overview');
                if (isDrawer) setMobileOpen(false);
              }}
              className="shell-focus flex items-center gap-2.5 px-1 py-1 rounded-md min-w-0 cursor-pointer"
            >
              <span
                className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--shell-accent)',
                  color: 'var(--shell-accent-fg)',
                }}
                aria-hidden="true"
              >
                D
              </span>
              <span className="text-[14px] font-semibold tracking-tight text-[var(--shell-text)] whitespace-nowrap truncate">
                Design OS
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateModule('overview')}
              title="Design OS"
              aria-label="Design OS — Go to Overview"
              className="shell-focus mx-auto w-7 h-7 rounded-md flex items-center justify-center text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--shell-accent)',
                color: 'var(--shell-accent-fg)',
              }}
            >
              D
            </button>
          )}

          {isDrawer ? (
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => {
                setMobileOpen(false);
                menuTriggerRef.current?.focus();
              }}
              className="shell-focus w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-secondary)] hover:bg-[var(--shell-sidebar-hover)] cursor-pointer"
            >
              <AppIcon name="close" size={20} />
            </button>
          ) : null}
        </div>

        {/* Nav lists */}
        <nav
          aria-label="Primary navigation"
          className="flex-1 overflow-y-auto no-scrollbar px-2 py-3 space-y-4"
        >
          {renderGroup('Workspace', workspaceItems)}
          {renderGroup('Management', managementItems)}
        </nav>

        {/* Bottom collapse control (desktop only) */}
        {!isDrawer && (
          <div className="p-2 border-t border-[var(--shell-sidebar-border)] shrink-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`shell-focus w-full h-8 rounded-md flex items-center text-xs text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-sidebar-hover)] transition-colors cursor-pointer ${
                isCompact ? 'justify-center px-0' : 'gap-2.5 px-2.5'
              }`}
            >
              <AppIcon name={isCompact ? 'panel_left_open' : 'panel_left_close'} size={20} />
              {!isCompact && <span className="whitespace-nowrap truncate">Collapse</span>}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="min-h-screen flex bg-[var(--shell-bg)] text-[var(--shell-text)]"
      data-density={preferences.density}
    >
      {/* Desktop persistent sidebar */}
      <aside
        className="hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 ease-out"
        style={{
          width: collapsed ? 'var(--os-sidebar-w-collapsed)' : 'var(--os-sidebar-w)',
        }}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile off-canvas navigation */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="h-full shadow-2xl shrink-0"
            style={{ width: 'var(--os-sidebar-w)', maxWidth: '85vw' }}
          >
            {renderSidebarNav(true)}
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="flex-1 bg-black/45 backdrop-blur-[1px]"
            onClick={() => {
              setMobileOpen(false);
              menuTriggerRef.current?.focus();
            }}
          />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global slim sticky header */}
        <header
          className="sticky top-0 z-30 px-4 md:px-6 flex items-center justify-between gap-3 border-b border-[var(--shell-border)] bg-[var(--shell-surface)]/95 backdrop-blur-sm"
          style={{ height: 'var(--os-header-h)' }}
        >
          {/* Left: Mobile toggle + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              ref={menuTriggerRef}
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden shell-focus w-9 h-9 -ml-1.5 inline-flex items-center justify-center rounded-md text-[var(--shell-text-secondary)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer shrink-0"
            >
              <AppIcon name="menu" size={20} />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0 overflow-hidden">
              {breadcrumbs.map((bc, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${bc.label}-${idx}`}>
                    {idx > 0 && (
                      <span className="text-[var(--shell-text-muted)] shrink-0" aria-hidden="true">
                        /
                      </span>
                    )}
                    {isLast || !bc.onClick ? (
                      <span
                        aria-current={isLast ? 'page' : undefined}
                        className={`truncate whitespace-nowrap ${
                          isLast ? 'font-medium text-[var(--shell-text)]' : 'text-[var(--shell-text-muted)]'
                        }`}
                      >
                        {bc.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={bc.onClick}
                        className="shell-focus text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:underline underline-offset-2 truncate whitespace-nowrap cursor-pointer"
                      >
                        {bc.label}
                      </button>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Right: Global Search + Appearance + Account */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search (authorized real entries only) */}
            <div ref={searchWrapRef} className="relative hidden sm:block">
              <AppIcon
                name="search"
                size={16}
                className="text-[var(--shell-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search workspace…"
                aria-label="Global workspace search"
                className="shell-focus h-8 w-44 md:w-60 pl-8 pr-3 text-xs rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/70 text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)]"
              />

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-2rem)] max-h-96 overflow-y-auto rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-xl p-1.5 z-50">
                  {!hasResults ? (
                    <p className="p-3 text-xs text-[var(--shell-text-muted)]">
                      No matching routes, Master Library items, or Generator projects.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {searchResults.modules.length > 0 && (
                        <div>
                          <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-[var(--shell-text-muted)]">
                            Pages
                          </p>
                          {searchResults.modules.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                onNavigateModule(m.id);
                                setSearchQuery('');
                                setSearchFocused(false);
                              }}
                              className="w-full px-2.5 py-2 rounded-md flex items-center gap-2.5 text-left hover:bg-[var(--shell-surface-subtle)] text-xs cursor-pointer"
                            >
                              <AppIcon name={m.icon} size={16} className="text-[var(--shell-text-muted)]" />
                              <span className="font-medium text-[var(--shell-text)]">{m.label}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.library.length > 0 && (
                        <div>
                          <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-[var(--shell-text-muted)]">
                            Master Library
                          </p>
                          {searchResults.library.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onOpenLibraryItem(item.id);
                                setSearchQuery('');
                                setSearchFocused(false);
                              }}
                              className="w-full px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-left hover:bg-[var(--shell-surface-subtle)] text-xs cursor-pointer"
                            >
                              <span className="font-medium text-[var(--shell-text)] truncate">{item.name}</span>
                              <span className="text-[11px] text-[var(--shell-text-muted)] shrink-0">{item.category}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.generator.length > 0 && (
                        <div>
                          <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-[var(--shell-text-muted)]">
                            Create Design System
                          </p>
                          {searchResults.generator.map((proj) => (
                            <button
                              key={proj.id}
                              type="button"
                              onClick={() => {
                                onOpenGeneratorProject(proj.id);
                                setSearchQuery('');
                                setSearchFocused(false);
                              }}
                              className="w-full px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-left hover:bg-[var(--shell-surface-subtle)] text-xs cursor-pointer"
                            >
                              <span className="font-medium text-[var(--shell-text)] truncate">{proj.brief.name}</span>
                              <span className="text-[11px] text-[var(--shell-text-muted)] shrink-0">Generator</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {([
                        { label: 'Projects', items: searchResults.projects, type: 'project' as const },
                        { label: 'AI Studio', items: searchResults.applications, type: 'application' as const },
                        { label: 'Skills', items: searchResults.skills, type: 'skill' as const },
                        { label: 'Tools', items: searchResults.tools, type: 'tool' as const },
                        { label: 'Workflows', items: searchResults.workflows, type: 'workflow' as const },
                        { label: 'Knowledge', items: searchResults.knowledge, type: 'knowledge' as const },
                        { label: 'Resources', items: searchResults.resources, type: 'resource' as const },
                      ]).map((group) =>
                        group.items.length > 0 ? (
                          <div key={group.label}>
                            <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-[var(--shell-text-muted)]">
                              {group.label}
                            </p>
                            {group.items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  onOpenPhase3Entity?.(group.type, item.id);
                                  setSearchQuery('');
                                  setSearchFocused(false);
                                }}
                                className="w-full px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-left hover:bg-[var(--shell-surface-subtle)] text-xs cursor-pointer"
                              >
                                <span className="font-medium text-[var(--shell-text)] truncate">{item.title}</span>
                                <span className="text-[11px] text-[var(--shell-text-muted)] shrink-0">{group.label}</span>
                              </button>
                            ))}
                          </div>
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Global Publish Button (visible from every studio page for owner) */}
            {canPublish && onOpenPublish ? (
              <button
                type="button"
                onClick={onOpenPublish}
                title={
                  !isPublished
                    ? 'Publish your portfolio website'
                    : hasUnpublishedChanges
                    ? 'You have unpublished edits — click to update live site'
                    : 'Portfolio is live and up to date'
                }
                className={`shell-focus h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  !isPublished || hasUnpublishedChanges
                    ? 'bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90'
                    : 'border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    !isPublished
                      ? 'bg-current opacity-60'
                      : hasUnpublishedChanges
                      ? 'bg-amber-400'
                      : 'bg-emerald-500'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {!isPublished ? 'Publish' : hasUnpublishedChanges ? 'Publish' : 'Published'}
                </span>
                <AppIcon name="public" size={16} className="sm:hidden" />
              </button>
            ) : onViewPortfolio ? (
              <button
                type="button"
                onClick={onViewPortfolio}
                className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <AppIcon name="public" size={16} />
                <span className="hidden sm:inline">Portfolio</span>
              </button>
            ) : null}

            {/* Appearance Menu (Light / Dark / System) */}
            <div ref={appearanceRef} className="relative">
              <button
                type="button"
                aria-label="Appearance theme"
                aria-expanded={appearanceMenuOpen}
                title={`Theme: ${preferences.appearance}`}
                onClick={() => setAppearanceMenuOpen((v) => !v)}
                className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors cursor-pointer"
              >
                <AppIcon name={resolvedTheme === 'dark' ? 'dark_mode' : 'light_mode'} size={16} />
              </button>

              {appearanceMenuOpen && (
                <div
                  role="menu"
                  aria-label="Select appearance"
                  className="absolute right-0 mt-1.5 w-36 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-xl p-1 z-50 text-xs"
                >
                  {([
                    { id: 'light', label: 'Light', icon: 'light_mode' },
                    { id: 'dark', label: 'Dark', icon: 'dark_mode' },
                    { id: 'system', label: 'System', icon: 'devices' },
                  ] as { id: AppearanceMode; label: string; icon: string }[]).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeAppearance(opt.id);
                        setAppearanceMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-md flex items-center justify-between gap-2 cursor-pointer ${
                        preferences.appearance === opt.id
                          ? 'bg-[var(--shell-surface-subtle)] text-[var(--shell-text)] font-medium'
                          : 'text-[var(--shell-text-secondary)] hover:bg-[var(--shell-surface-subtle)] hover:text-[var(--shell-text)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <AppIcon name={opt.icon} size={16} />
                        {opt.label}
                      </span>
                      {preferences.appearance === opt.id && <AppIcon name="check" size={16} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Profile menu (photo or monochrome initials, name, and professional role) */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                aria-label="Profile menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((v) => !v)}
                title={`${preferences.ownerName} — ${preferences.ownerRole}`}
                className="shell-focus h-8 pl-1 pr-2 rounded-full border border-[var(--shell-border)] hover:border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {resolvedAvatarUrl ? (
                  <img
                    src={resolvedAvatarUrl}
                    alt={preferences.ownerName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover shrink-0 border border-[var(--shell-border)]"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-[10px] font-semibold inline-flex items-center justify-center shrink-0">
                    {ownerInitials}
                  </span>
                )}
                <span className="hidden md:flex flex-col items-start leading-none max-w-[132px]">
                  <span className="text-[12px] font-medium text-[var(--shell-text)] truncate w-full text-left">
                    {preferences.ownerName}
                  </span>
                  <span className="text-[10px] text-[var(--shell-text-muted)] truncate w-full text-left mt-0.5">
                    {preferences.ownerRole}
                  </span>
                </span>
                <AppIcon name="expand_more" size={16} className="hidden md:inline-flex text-[var(--shell-text-muted)]" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Profile menu"
                  className="absolute right-0 mt-1.5 w-64 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-xl p-1.5 z-50 text-xs"
                >
                  <div className="px-2.5 py-2.5 border-b border-[var(--shell-border)] mb-1 flex items-center gap-2.5">
                    {resolvedAvatarUrl ? (
                      <img
                        src={resolvedAvatarUrl}
                        alt={preferences.ownerName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover shrink-0 border border-[var(--shell-border)]"
                      />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-semibold inline-flex items-center justify-center shrink-0">
                        {ownerInitials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--shell-text)] truncate">{preferences.ownerName}</p>
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate mt-0.5">
                        {preferences.ownerRole}
                      </p>
                      {authEmail && (
                        <p className="text-[10px] text-[var(--shell-text-muted)] truncate mt-0.5">
                          {authEmail}
                        </p>
                      )}
                    </div>
                  </div>
                  {onViewPortfolio && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onViewPortfolio();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-md flex items-center gap-2 text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                    >
                      <AppIcon name="public" size={16} />
                      View portfolio site
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onNavigateModule('settings');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-md flex items-center gap-2 text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                  >
                    <AppIcon name="settings" size={16} />
                    Settings & profile
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onNavigateModule('access');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-md flex items-center gap-2 text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                  >
                    <AppIcon name="lock" size={16} />
                    Access controls
                  </button>
                  {onSignOut && (
                    <>
                      <div className="my-1 h-px bg-[var(--shell-border)]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-md flex items-center gap-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <AppIcon name="logout" size={16} />
                        Sign out
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body (standardized 24-32px padding) */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto p-6 lg:p-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
