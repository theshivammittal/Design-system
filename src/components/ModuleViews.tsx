import React, { useMemo, useState } from 'react';
import { COMPONENT_REGISTRY } from '../engine/registry';
import type { DesignOsPreferences, TopModuleId } from '../types/designOs';
import type {
  ActivityAction,
  ActivityLogEntry,
  Phase3EntityType,
  WorkspaceStoreState,
} from '../types/phase3';
import type { Project } from '../types/system';
import { AppIcon } from './ui/AppIcon';
import { ConfirmDialog, EmptyState, PageHeader } from './ui/Primitives';

interface ActivityNavigationHandlers {
  onOpenGeneratorProject: (projectId: string) => void;
  onOpenPhase3Entity?: (entityType: Phase3EntityType, entityId: string) => void;
}

const ENTITY_TYPE_LABEL: Record<Phase3EntityType | 'import' | 'backup' | 'generator', string> = {
  application: 'AI Studio',
  project: 'Project',
  tool: 'Tool',
  skill: 'Skill',
  workflow: 'Workflow',
  knowledge: 'Knowledge',
  resource: 'Resource',
  import: 'Import',
  backup: 'Backup',
  generator: 'Generator',
};

function isPhase3EntityType(t: ActivityLogEntry['entityType']): t is Phase3EntityType {
  return (
    t === 'application' ||
    t === 'project' ||
    t === 'tool' ||
    t === 'skill' ||
    t === 'workflow' ||
    t === 'knowledge' ||
    t === 'resource'
  );
}

function entityExists(workspace: WorkspaceStoreState, entityType: Phase3EntityType, id: string): boolean {
  switch (entityType) {
    case 'application':
      return workspace.applications.some((x) => x.id === id);
    case 'project':
      return workspace.projects.some((x) => x.id === id);
    case 'tool':
      return workspace.tools.some((x) => x.id === id);
    case 'skill':
      return workspace.skills.some((x) => x.id === id);
    case 'workflow':
      return workspace.workflows.some((x) => x.id === id);
    case 'knowledge':
      return workspace.knowledge.some((x) => x.id === id);
    case 'resource':
      return workspace.resources.some((x) => x.id === id);
  }
}

/* =========================================================================
   OVERVIEW (Practical live summary — no redundant module grid or phase jargon)
   ========================================================================= */
export const OverviewView: React.FC<{
  preferences: DesignOsPreferences;
  projects: Project[];
  favorites: string[];
  workspace: WorkspaceStoreState;
  onNavigateModule: (moduleId: TopModuleId) => void;
  onOpenMasterLibrary: () => void;
  onOpenCreateDesignSystem: () => void;
  onOpenGeneratorProject: (projectId: string) => void;
  onOpenPhase3Entity?: (entityType: Phase3EntityType, entityId: string) => void;
}> = ({
  preferences,
  projects,
  favorites,
  workspace,
  onNavigateModule,
  onOpenMasterLibrary,
  onOpenCreateDesignSystem,
  onOpenGeneratorProject,
  onOpenPhase3Entity,
}) => {
  const activeGenProjects = projects.filter((p) => !p.archived);
  const activePortfolioProjects = workspace.projects.filter((p) => p.status !== 'archived');
  const activeApps = workspace.applications.filter((a) => a.status !== 'archived');
  const activeTools = workspace.tools.filter((t) => t.status !== 'archived');
  const activeSkills = workspace.skills.filter((s) => s.status !== 'archived');
  const activeWorkflows = workspace.workflows.filter((w) => w.status !== 'archived');
  const activeKnowledge = workspace.knowledge.filter((k) => k.status !== 'archived');
  const activeResources = workspace.resources.filter((r) => r.status !== 'archived');

  const recentGenProjects = [...activeGenProjects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const recentKnowledge = [...activeKnowledge]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const favoriteRecords = useMemo(() => {
    const items: {
      id: string;
      title: string;
      label: string;
      onClick?: () => void;
    }[] = [];
    for (const p of activePortfolioProjects) {
      if (favorites.includes(p.id)) {
        items.push({
          id: p.id,
          title: p.title,
          label: 'Project',
          onClick: onOpenPhase3Entity ? () => onOpenPhase3Entity('project', p.id) : undefined,
        });
      }
    }
    for (const a of activeApps) {
      if (favorites.includes(a.id)) {
        items.push({
          id: a.id,
          title: a.title,
          label: 'AI Studio',
          onClick: onOpenPhase3Entity ? () => onOpenPhase3Entity('application', a.id) : undefined,
        });
      }
    }
    for (const k of activeKnowledge) {
      if (favorites.includes(k.id)) {
        items.push({
          id: k.id,
          title: k.title,
          label: 'Knowledge',
          onClick: onOpenPhase3Entity ? () => onOpenPhase3Entity('knowledge', k.id) : undefined,
        });
      }
    }
    for (const s of activeSkills) {
      if (favorites.includes(s.id)) {
        items.push({
          id: s.id,
          title: s.title,
          label: 'Skill',
          onClick: onOpenPhase3Entity ? () => onOpenPhase3Entity('skill', s.id) : undefined,
        });
      }
    }
    for (const w of activeWorkflows) {
      if (favorites.includes(w.id)) {
        items.push({
          id: w.id,
          title: w.title,
          label: 'Workflow',
          onClick: onOpenPhase3Entity ? () => onOpenPhase3Entity('workflow', w.id) : undefined,
        });
      }
    }
    for (const r of activeResources) {
      if (favorites.includes(r.id)) {
        items.push({
          id: r.id,
          title: r.title,
          label: 'Resource',
          onClick: onOpenPhase3Entity ? () => onOpenPhase3Entity('resource', r.id) : undefined,
        });
      }
    }
    return items.slice(0, 6);
  }, [
    activePortfolioProjects,
    activeApps,
    activeKnowledge,
    activeSkills,
    activeWorkflows,
    activeResources,
    favorites,
    onOpenPhase3Entity,
  ]);

  const combinedActivity = useMemo(() => {
    const items: {
      id: string;
      timestamp: string;
      title: string;
      sourceLabel: string;
      onClick?: () => void;
    }[] = [];

    for (const proj of projects) {
      for (const ver of proj.versions) {
        items.push({
          id: `gen-${proj.id}-${ver.id}`,
          timestamp: ver.createdAt,
          title: `${proj.brief.name} · v${ver.versionNumber}`,
          sourceLabel: 'Generator',
          onClick: () => onOpenGeneratorProject(proj.id),
        });
      }
    }

    for (const entry of workspace.activityLog) {
      const canOpen =
        onOpenPhase3Entity &&
        isPhase3EntityType(entry.entityType) &&
        entityExists(workspace, entry.entityType, entry.entityId);
      items.push({
        id: `ws-${entry.id}`,
        timestamp: entry.timestamp,
        title: entry.entityTitle,
        sourceLabel: ENTITY_TYPE_LABEL[entry.entityType],
        onClick: canOpen
          ? () => onOpenPhase3Entity(entry.entityType as Phase3EntityType, entry.entityId)
          : undefined,
      });
    }

    return items.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [projects, workspace, onOpenGeneratorProject, onOpenPhase3Entity]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        eyebrow={preferences.ownerName}
        description="Live snapshot of design systems, portfolio projects, AI prototypes, skills, workflows, knowledge pages, and references."
      />

      {/* Compact live workspace counts */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <button
          type="button"
          onClick={onOpenMasterLibrary}
          className="shell-focus text-left rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 hover:border-[var(--shell-border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--shell-text-muted)]">Library</span>
            <AppIcon name="layers" size={16} className="text-[var(--shell-text-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono-tabular text-[var(--shell-text)]">
            {COMPONENT_REGISTRY.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--shell-text-secondary)] truncate">
            {activeGenProjects.length} generated
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('projects')}
          className="shell-focus text-left rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 hover:border-[var(--shell-border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--shell-text-muted)]">Projects</span>
            <AppIcon name="folder_open" size={16} className="text-[var(--shell-text-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono-tabular text-[var(--shell-text)]">
            {activePortfolioProjects.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--shell-text-secondary)] truncate">
            Case studies & concepts
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('ai-studio')}
          className="shell-focus text-left rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 hover:border-[var(--shell-border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--shell-text-muted)]">AI Studio</span>
            <AppIcon name="auto_awesome" size={16} className="text-[var(--shell-text-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono-tabular text-[var(--shell-text)]">
            {activeApps.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--shell-text-secondary)] truncate">
            Apps & prototypes
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('skills')}
          className="shell-focus text-left rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 hover:border-[var(--shell-border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--shell-text-muted)]">Tools & Skills</span>
            <AppIcon name="build" size={16} className="text-[var(--shell-text-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono-tabular text-[var(--shell-text)]">
            {activeSkills.length + activeTools.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--shell-text-secondary)] truncate">
            {activeWorkflows.length} {activeWorkflows.length === 1 ? 'workflow' : 'workflows'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('knowledge')}
          className="shell-focus text-left rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 hover:border-[var(--shell-border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--shell-text-muted)]">Knowledge</span>
            <AppIcon name="menu_book" size={16} className="text-[var(--shell-text-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono-tabular text-[var(--shell-text)]">
            {activeKnowledge.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--shell-text-secondary)] truncate">
            {workspace.attachments.length} attachments
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('resources')}
          className="shell-focus text-left rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 hover:border-[var(--shell-border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--shell-text-muted)]">Resources</span>
            <AppIcon name="bookmarks" size={16} className="text-[var(--shell-text-muted)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono-tabular text-[var(--shell-text)]">
            {activeResources.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--shell-text-secondary)] truncate">
            {favorites.length} favorites
          </p>
        </button>
      </div>

      {/* Main content snapshot panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Recent Knowledge</h2>
            <button
              type="button"
              onClick={() => onNavigateModule('knowledge')}
              className="shell-focus text-xs font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
            >
              Open module
            </button>
          </div>
          {recentKnowledge.length === 0 ? (
            <p className="text-xs text-[var(--shell-text-muted)] py-3">
              No knowledge entries yet. Import a Notion bundle inside Knowledge.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--shell-border)]">
              {recentKnowledge.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpenPhase3Entity?.('knowledge', item.id)}
                    className="shell-focus w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--shell-text)] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                        {item.category}
                      </p>
                    </div>
                    <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigateModule('activity')}
              className="shell-focus text-xs font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
            >
              View all
            </button>
          </div>

          {combinedActivity.length === 0 ? (
            <p className="text-xs text-[var(--shell-text-muted)] py-3">
              No recorded activity yet. Changes appear here as snapshots and records are saved.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--shell-border)]">
              {combinedActivity.slice(0, 5).map((ev) => (
                <li key={ev.id}>
                  <button
                    type="button"
                    disabled={!ev.onClick}
                    onClick={ev.onClick}
                    className="shell-focus w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 disabled:cursor-default cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--shell-text)] truncate">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                        {ev.sourceLabel}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] shrink-0">
                      {new Date(ev.timestamp).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Recent Design Systems</h2>
            <button
              type="button"
              onClick={onOpenCreateDesignSystem}
              className="shell-focus text-xs font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
            >
              Open generator
            </button>
          </div>

          {recentGenProjects.length === 0 ? (
            <p className="text-xs text-[var(--shell-text-muted)] py-3">
              No active generated design systems yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--shell-border)]">
              {recentGenProjects.map((proj) => {
                const ver = proj.versions.find((v) => v.id === proj.activeVersionId);
                return (
                  <li key={proj.id}>
                    <button
                      type="button"
                      onClick={() => onOpenGeneratorProject(proj.id)}
                      className="shell-focus w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-6 h-6 rounded border border-black/10 dark:border-white/10 shrink-0"
                          style={{ backgroundColor: proj.brand.primaryHex }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--shell-text)] truncate">
                            {proj.brief.name}
                          </p>
                          <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                            {proj.manifest.platforms.join(' + ')} · v{ver?.versionNumber ?? '1.0.0'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] shrink-0">
                        {proj.manifest.countsByPlatform.total} items
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Favorites</h2>
            <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">
              {favorites.length} saved
            </span>
          </div>
          {favoriteRecords.length === 0 ? (
            <p className="text-xs text-[var(--shell-text-muted)] py-3">
              Star any project, knowledge page, workflow, tool, skill, or resource to pin it here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--shell-border)]">
              {favoriteRecords.map((fav) => (
                <li key={fav.id}>
                  <button
                    type="button"
                    disabled={!fav.onClick}
                    onClick={fav.onClick}
                    className="shell-focus w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 disabled:cursor-default cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AppIcon name="star" size={16} filled className="text-[var(--shell-text-muted)] shrink-0" />
                      <span className="text-xs font-medium text-[var(--shell-text)] truncate">
                        {fav.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--shell-text-muted)] shrink-0">
                      {fav.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

/* =========================================================================
   ACTIVITY (Real events + filters + expandable grouped Import reports + Export/Clear)
   ========================================================================= */
export const ActivityView: React.FC<
  {
    projects: Project[];
    workspace: WorkspaceStoreState;
    onClearActivity: () => void;
    onExportActivity: () => void;
  } & ActivityNavigationHandlers
> = ({
  projects,
  workspace,
  onClearActivity,
  onExportActivity,
  onOpenGeneratorProject,
  onOpenPhase3Entity,
}) => {
  const [moduleFilter, setModuleFilter] = useState<'all' | keyof typeof ENTITY_TYPE_LABEL>('all');
  const [actionFilter, setActionFilter] = useState<'all' | ActivityAction>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [expandedBatchIds, setExpandedBatchIds] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  const toggleBatch = (id: string) => {
    setExpandedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const events = useMemo(() => {
    const list: {
      id: string;
      timestamp: string;
      title: string;
      summary: string;
      moduleKey: keyof typeof ENTITY_TYPE_LABEL;
      action: ActivityAction;
      badge: string;
      targetMissing: boolean;
      batchReport?: ActivityLogEntry['batchReport'];
      onOpen?: () => void;
    }[] = [];

    for (const proj of projects) {
      for (const ver of proj.versions) {
        list.push({
          id: `gen-${proj.id}-${ver.id}`,
          timestamp: ver.createdAt,
          title: `${proj.brief.name} · v${ver.versionNumber}`,
          summary: ver.note,
          moduleKey: 'generator',
          action: 'created',
          badge: 'Generator',
          targetMissing: false,
          onOpen: () => onOpenGeneratorProject(proj.id),
        });
      }
    }

    for (const entry of workspace.activityLog) {
      const entityType = entry.entityType;
      const linkable = isPhase3EntityType(entityType);
      const exists = isPhase3EntityType(entityType)
        ? entityExists(workspace, entityType, entry.entityId)
        : false;
      list.push({
        id: `ws-${entry.id}`,
        timestamp: entry.timestamp,
        title: `${entry.entityTitle} · ${entry.action}`,
        summary: entry.description,
        moduleKey: entityType,
        action: entry.action,
        badge: ENTITY_TYPE_LABEL[entityType],
        targetMissing: linkable && !exists,
        batchReport: entry.batchReport,
        onOpen:
          isPhase3EntityType(entityType) && exists && onOpenPhase3Entity
            ? () => onOpenPhase3Entity(entityType, entry.entityId)
            : undefined,
      });
    }

    const now = Date.now();
    return list
      .filter((ev) => {
        if (moduleFilter !== 'all' && ev.moduleKey !== moduleFilter) return false;
        if (actionFilter !== 'all' && ev.action !== actionFilter) return false;
        if (dateFilter !== 'all') {
          const ageMs = now - new Date(ev.timestamp).getTime();
          if (dateFilter === 'today' && ageMs > 24 * 60 * 60 * 1000) return false;
          if (dateFilter === '7d' && ageMs > 7 * 24 * 60 * 60 * 1000) return false;
          if (dateFilter === '30d' && ageMs > 30 * 24 * 60 * 60 * 1000) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [
    projects,
    workspace,
    moduleFilter,
    actionFilter,
    dateFilter,
    onOpenGeneratorProject,
    onOpenPhase3Entity,
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Activity"
        description="Chronological log of actual imports, record changes, backups, and design system version snapshots."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportActivity}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="download" size={16} />
              Export JSON
            </button>
            {workspace.activityLog.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-red-500/30 text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer whitespace-nowrap"
              >
                <AppIcon name="delete_sweep" size={16} />
                Clear log
              </button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        <select
          aria-label="Filter activity by module"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value as 'all' | keyof typeof ENTITY_TYPE_LABEL)}
          className="shell-focus h-9 px-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
        >
          <option value="all">All modules</option>
          {Object.entries(ENTITY_TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter activity by event type"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as 'all' | ActivityAction)}
          className="shell-focus h-9 px-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
        >
          <option value="all">All events</option>
          <option value="imported">Imported</option>
          <option value="created">Created</option>
          <option value="updated">Updated</option>
          <option value="archived">Archived</option>
          <option value="restored">Restored</option>
          <option value="exported">Exported</option>
          <option value="rollback">Rollback</option>
        </select>

        <select
          aria-label="Filter activity by date range"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | '7d' | '30d')}
          className="shell-focus h-9 px-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
        >
          <option value="all">All time</option>
          <option value="today">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>

        <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] ml-auto">
          {events.length} {events.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon="history"
          title="No matching activity"
          description="Try clearing filters or perform an import/update to record events here."
        />
      ) : (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] divide-y divide-[var(--shell-border)]">
          {events.map((ev) => {
            const isExpanded = expandedBatchIds.includes(ev.id);
            return (
              <div key={ev.id} className="px-5 py-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {ev.onOpen ? (
                        <button
                          type="button"
                          onClick={ev.onOpen}
                          className="shell-focus text-sm font-medium text-[var(--shell-text)] hover:underline underline-offset-2 text-left cursor-pointer"
                        >
                          {ev.title}
                        </button>
                      ) : (
                        <span className="text-sm font-medium text-[var(--shell-text)]">{ev.title}</span>
                      )}
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
                        {ev.badge}
                      </span>
                      {ev.targetMissing && (
                        <span className="text-[11px] text-[var(--shell-text-muted)] italic">
                          (record removed)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--shell-text-secondary)]">{ev.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.batchReport && (
                      <button
                        type="button"
                        onClick={() => toggleBatch(ev.id)}
                        className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <AppIcon name={isExpanded ? 'expand_less' : 'expand_more'} size={16} />
                        {isExpanded ? 'Hide report' : 'Batch report'}
                      </button>
                    )}
                    <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">
                      {new Date(ev.timestamp).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {ev.batchReport && isExpanded && (
                  <div className="rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 p-3.5 text-xs space-y-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-tabular text-[11px]">
                      <div>
                        <span className="text-[var(--shell-text-muted)]">Pages: </span>
                        <span className="font-semibold text-[var(--shell-text)]">
                          +{ev.batchReport.sourcePagesAdded} / ~{ev.batchReport.sourcePagesUpdated} / ={ev.batchReport.sourcePagesSkipped}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--shell-text-muted)]">Attachments: </span>
                        <span className="font-semibold text-[var(--shell-text)]">
                          {ev.batchReport.attachmentsImported}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--shell-text-muted)]">Resources: </span>
                        <span className="font-semibold text-[var(--shell-text)]">
                          +{ev.batchReport.resourcesAdded} ({ev.batchReport.resourcesLinked} linked)
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--shell-text-muted)]">Drafts: </span>
                        <span className="font-semibold text-[var(--shell-text)]">
                          {ev.batchReport.projectsAdded} proj · {ev.batchReport.appsAdded} apps
                        </span>
                      </div>
                    </div>
                    {ev.batchReport.conflicts.length > 0 && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        Conflicts ({ev.batchReport.conflicts.length}): {ev.batchReport.conflicts.join('; ')}
                      </p>
                    )}
                    {ev.batchReport.externalTargetsNotFetched.length > 0 && (
                      <p className="text-[11px] text-[var(--shell-text-muted)]">
                        {ev.batchReport.externalTargetsNotFetched.length} linked external targets were saved as references without fetching live content.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Clear workspace activity log?"
        description="This removes recorded workspace log entries (Design System version snapshots remain intact inside their projects)."
        confirmLabel="Clear log"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          onClearActivity();
          setConfirmClear(false);
        }}
      />
    </div>
  );
};

/* =========================================================================
   ACCESS (Honest local demo notice — backend auth & read-only links pending)
   ========================================================================= */
export const SkeletalModuleView: React.FC<{
  moduleId: 'access';
}> = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Access"
        description="Owner-only controls for scoped, read-only employer invitations, expiration, and revocation."
      />
      <EmptyState
        icon="lock"
        title="Access controls are inactive in local demo mode"
        description="Production authentication, server-side authorization, and expiring employer links are not implemented yet. Visibility labels (Private, Employer, Public) act as local metadata only—do not rely on this browser preview to enforce confidentiality."
        meta="Local browser storage only · Auth & cloud sync pending"
      />
    </div>
  );
};
