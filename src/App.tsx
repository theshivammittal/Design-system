import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DesignOsShell, type BreadcrumbItem } from './components/DesignOsShell';
import { GenerationModal } from './components/GenerationModal';
import { LoginView } from './components/LoginView';
import { MasterLibraryView } from './components/MasterLibraryView';
import { ActivityView, OverviewView, SkeletalModuleView } from './components/ModuleViews';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { ProjectWizard } from './components/ProjectWizard';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { PublicPortfolioView } from './components/PublicPortfolioView';
import { PublishModal } from './components/PublishModal';
import { SettingsView } from './components/SettingsView';
import { useAuth } from './contexts/AuthContext';
import { AiStudioView } from './components/phase3/AiStudioView';
import { KnowledgeBridgeView } from './components/phase3/KnowledgeBridgeView';
import { ResourcesBridgeView } from './components/phase3/ResourcesBridgeView';
import { ToolsSkillsView } from './components/phase3/ToolsSkillsView';
import { WorkflowsView } from './components/phase3/WorkflowsView';
import { NotionImportModal } from './components/phase4/NotionImportModal';
import { ProjectsView } from './components/phase4/ProjectsView';
import { AppIcon } from './components/ui/AppIcon';
import { ModuleNav, PageHeader, ToastBar, type ToastMessage } from './components/ui/Primitives';
import { registerCustomFont } from './engine/brandUtils';
import { generateTokenBundle } from './engine/colorEngine';
import { getMasterLibraryItemById } from './engine/masterLibraryExtras';
import {
  applyPhase4Import,
  parsePhase4MarkdownBundle,
  PHASE_4_BUNDLE_URL,
  PHASE_4_COLLECTION_ID,
} from './engine/notionBundleImporter';
import {
  buildPublishedSnapshot,
  fetchPublishedPortfolio,
  loadLastPublishedMeta,
  loadPortfolioSettings,
  publishPortfolioSnapshot,
  savePortfolioSettings,
  unpublishPortfolioSnapshot,
} from './engine/portfolioPublisher';
import {
  buildAiStudioPath,
  buildGeneratorPath,
  buildKnowledgePath,
  buildLibraryPath,
  buildProjectPath,
  buildResourcePath,
  buildSkillsPath,
  buildWorkflowPath,
  parseLocationPath,
  type ParsedRoute,
} from './engine/router';
import {
  loadFavorites,
  loadPreferences,
  loadProjects,
  resetToSeedProjects,
  saveFavorites,
  savePreferences,
  saveProjects,
  type DesignOsBackupPayload,
} from './engine/storage';
import {
  loadWorkspaceStore,
  makeActivityEntry,
  saveWorkspaceStore,
} from './engine/workspaceStore';
import {
  getAccentPreset,
  TOP_NAV_ITEMS,
  type DesignOsPreferences,
  type MasterLibraryTab,
  type TopModuleId,
} from './types/designOs';
import type {
  ApplicationEntity,
  KnowledgeBridgeEntity,
  Phase3EntityType,
  PortfolioProjectEntity,
  ResourceEntity,
  SkillEntity,
  ToolEntity,
  WorkflowEntity,
  WorkspaceStoreState,
} from './types/phase3';
import type {
  PortfolioSiteSettings,
  PublishedPortfolioRecord,
} from './types/portfolio';
import type {
  BrandConfig,
  Project,
  ProjectBrief,
  ProjectVersion,
  QualityChecklistItem,
  ReviewComment,
  ScopeManifest,
} from './types/system';

function nextVersionNumber(versions: ProjectVersion[]): string {
  const latest = versions[versions.length - 1];
  if (!latest) return '1.0.0';
  const parts = latest.versionNumber.split('.').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return `1.${versions.length}.0`;
  return `${parts[0]}.${parts[1] + 1}.0`;
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const {
    user,
    profile,
    authReady,
    signingIn,
    authError,
    signInWithGoogle,
    logout,
    clearAuthError,
  } = useAuth();
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [workspace, setWorkspace] = useState<WorkspaceStoreState>(() => loadWorkspaceStore());
  const [preferences, setPreferences] = useState<DesignOsPreferences>(() => loadPreferences());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() => getSystemTheme());
  const [route, setRoute] = useState<ParsedRoute>(() => parseLocationPath(window.location.pathname));
  const [storageNotice, setStorageNotice] = useState<string | undefined>(undefined);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const autoImportStartedRef = useRef(false);

  // Public portfolio publishing state
  const [portfolioSettings, setPortfolioSettings] = useState<PortfolioSiteSettings>(() =>
    loadPortfolioSettings(loadPreferences())
  );
  const [publishedRecord, setPublishedRecord] = useState<PublishedPortfolioRecord | null>(null);
  const [loadingPublished, setLoadingPublished] = useState(true);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [previewMode, setPreviewMode] = useState<'draft' | 'live' | null>(null);
  const [authScreenRequested, setAuthScreenRequested] = useState(
    () => typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/login'
  );
  const [lastPublishedMeta, setLastPublishedMeta] = useState(() => loadLastPublishedMeta());

  // Pending generation job state (commits atomically only on completion)
  const [pendingJob, setPendingJob] = useState<{
    isEdit: boolean;
    brief: ProjectBrief;
    brand: BrandConfig;
    manifest: ScopeManifest;
  } | null>(null);

  const pushToast = useCallback((tone: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Listen to OS color-scheme changes for System mode
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    preferences.appearance === 'system' ? systemTheme : preferences.appearance;

  // Apply theme + configurable accent tokens on :root
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const accent = getAccentPreset(preferences.accent);
    root.style.setProperty('--shell-accent', resolvedTheme === 'dark' ? accent.darkBg : accent.lightBg);
    root.style.setProperty('--shell-accent-fg', resolvedTheme === 'dark' ? accent.darkFg : accent.lightFg);
    root.style.setProperty('--shell-focus', resolvedTheme === 'dark' ? accent.darkBg : accent.lightBg);

    savePreferences(preferences);
  }, [resolvedTheme, preferences]);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPop = () => {
      const cleaned = window.location.pathname.replace(/\/+$/, '') || '/';
      setAuthScreenRequested(cleaned === '/login');
      if (cleaned === '/portfolio') {
        setPreviewMode('live');
      } else {
        setPreviewMode(null);
      }
      setRoute(parseLocationPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Load the live published portfolio snapshot once on startup
  useEffect(() => {
    let active = true;
    fetchPublishedPortfolio()
      .then((rec) => {
        if (!active) return;
        setPublishedRecord(rec);
        if (rec) {
          setLastPublishedMeta({
            version: rec.version,
            contentHash: rec.contentHash,
            publishedAtIso: rec.publishedAtIso,
          });
        }
      })
      .finally(() => {
        if (active) setLoadingPublished(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep authScreenRequested cleared once signed in and leave /login cleanly
  useEffect(() => {
    if (user && authScreenRequested) {
      setAuthScreenRequested(false);
      if (window.location.pathname.replace(/\/+$/, '') === '/login') {
        window.history.replaceState({}, '', '/overview');
        setRoute(parseLocationPath('/overview'));
      }
    }
  }, [user, authScreenRequested]);

  const navigatePath = useCallback((path: string) => {
    const cleaned = path.replace(/\/+$/, '') || '/';
    setAuthScreenRequested(cleaned === '/login');
    if (cleaned !== '/portfolio') {
      setPreviewMode(null);
    }
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseLocationPath(path));
    document.querySelector("[data-scroll-root]")?.scrollTo({ top: 0 });
  }, []);

  const persistProjects = (next: Project[]) => {
    setProjects(next);
    const res = saveProjects(next);
    setStorageNotice(res.ok ? undefined : res.error);
  };

  const persistWorkspace = (next: WorkspaceStoreState) => {
    setWorkspace(next);
    const res = saveWorkspaceStore(next);
    if (!res.ok) {
      pushToast('error', res.error ?? 'Failed to save workspace changes to local storage.');
    }
  };

  // One-time automatic Phase 4 Notion bundle hydration (idempotent; preserves owner edits & existing Phase 3 records)
  useEffect(() => {
    if (!user) return;
    if (autoImportStartedRef.current) return;
    if (workspace.importedCollectionIds.includes(PHASE_4_COLLECTION_ID)) return;
    autoImportStartedRef.current = true;

    let cancelled = false;
    fetch(PHASE_4_BUNDLE_URL)
      .then((res) => (res.ok ? res.text() : null))
      .then((text) => {
        if (!text || cancelled) return;
        const parsed = parsePhase4MarkdownBundle(text);
        if (parsed.pages.length === 0) return;
        setWorkspace((prev) => {
          if (prev.importedCollectionIds.includes(PHASE_4_COLLECTION_ID)) return prev;
          const result = applyPhase4Import(prev, parsed, {
            includeSeedProjects: true,
            includeOptionalApps: true,
          });
          saveWorkspaceStore(result.next);
          return result.next;
        });
      })
      .catch(() => {
        // Fallback: user can still trigger manual import via Knowledge or Settings
      });

    return () => {
      cancelled = true;
    };
  }, [user, workspace.importedCollectionIds]);

  const handleOpenPhase3Entity = useCallback(
    (entityType: Phase3EntityType, entityId: string) => {
      switch (entityType) {
        case 'application':
          navigatePath(buildAiStudioPath(entityId));
          break;
        case 'skill':
          navigatePath(buildSkillsPath('skills', entityId));
          break;
        case 'tool':
          navigatePath(buildSkillsPath('tools', entityId));
          break;
        case 'workflow':
          navigatePath(buildWorkflowPath(entityId));
          break;
        case 'knowledge':
          navigatePath(buildKnowledgePath(entityId));
          break;
        case 'resource':
          navigatePath(buildResourcePath(entityId));
          break;
        case 'project':
          navigatePath(buildProjectPath(entityId));
          break;
      }
    },
    [navigatePath]
  );

  // Phase 3 canonical entity CRUD handlers (all persist locally + log real activity)
  const handleSaveApp = (app: ApplicationEntity, isNew: boolean) => {
    const applications = isNew
      ? [app, ...workspace.applications]
      : workspace.applications.map((a) => (a.id === app.id ? app : a));
    const entry = makeActivityEntry({
      entityType: 'application',
      entityId: app.id,
      entityTitle: app.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Added new AI Studio entry.' : 'Updated AI Studio entry details.',
      visibility: app.visibility,
    });
    persistWorkspace({
      ...workspace,
      applications,
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', isNew ? `Added “${app.title}”.` : `Updated “${app.title}”.`);
  };

  const handleArchiveApp = (id: string, archive: boolean) => {
    const target = workspace.applications.find((a) => a.id === id);
    if (!target) return;
    const now = new Date().toISOString();
    const updated: ApplicationEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      developmentStatus: archive
        ? 'archived'
        : target.developmentStatus === 'archived'
        ? 'draft'
        : target.developmentStatus,
      updatedAt: now,
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'application',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived AI Studio entry.' : 'Restored AI Studio entry.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      applications: workspace.applications.map((a) => (a.id === id ? updated : a)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleDeleteApp = (id: string) => {
    const target = workspace.applications.find((a) => a.id === id);
    persistWorkspace({
      ...workspace,
      applications: workspace.applications.filter((a) => a.id !== id),
    });
    if (target) pushToast('info', `Deleted “${target.title}”.`);
  };

  const handleSaveTool = (tool: ToolEntity, isNew: boolean) => {
    const tools = isNew
      ? [tool, ...workspace.tools]
      : workspace.tools.map((t) => (t.id === tool.id ? tool : t));
    const entry = makeActivityEntry({
      entityType: 'tool',
      entityId: tool.id,
      entityTitle: tool.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Added tool reference record.' : 'Updated tool details.',
      visibility: tool.visibility,
    });
    persistWorkspace({ ...workspace, tools, activityLog: [entry, ...workspace.activityLog] });
    pushToast('success', isNew ? `Added “${tool.title}”.` : `Updated “${tool.title}”.`);
  };

  const handleArchiveTool = (id: string, archive: boolean) => {
    const target = workspace.tools.find((t) => t.id === id);
    if (!target) return;
    const updated: ToolEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      updatedAt: new Date().toISOString(),
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'tool',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived tool record.' : 'Restored tool record.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      tools: workspace.tools.map((t) => (t.id === id ? updated : t)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleSaveSkill = (skill: SkillEntity, isNew: boolean) => {
    const skills = isNew
      ? [skill, ...workspace.skills]
      : workspace.skills.map((s) => (s.id === skill.id ? skill : s));
    const tools = workspace.tools.map((t) => {
      const shouldLink = skill.toolIds.includes(t.id);
      const hasLink = t.skillIds.includes(skill.id);
      if (shouldLink && !hasLink) return { ...t, skillIds: [...t.skillIds, skill.id] };
      if (!shouldLink && hasLink) return { ...t, skillIds: t.skillIds.filter((x) => x !== skill.id) };
      return t;
    });
    const entry = makeActivityEntry({
      entityType: 'skill',
      entityId: skill.id,
      entityTitle: skill.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Added documented skill record.' : 'Updated skill record.',
      visibility: skill.visibility,
    });
    persistWorkspace({
      ...workspace,
      skills,
      tools,
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', isNew ? `Added “${skill.title}”.` : `Updated “${skill.title}”.`);
  };

  const handleArchiveSkill = (id: string, archive: boolean) => {
    const target = workspace.skills.find((s) => s.id === id);
    if (!target) return;
    const updated: SkillEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      updatedAt: new Date().toISOString(),
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'skill',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived skill record.' : 'Restored skill record.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      skills: workspace.skills.map((s) => (s.id === id ? updated : s)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleSaveWorkflow = (wf: WorkflowEntity, isNew: boolean) => {
    const workflows = isNew
      ? [wf, ...workspace.workflows]
      : workspace.workflows.map((w) => (w.id === wf.id ? wf : w));
    const entry = makeActivityEntry({
      entityType: 'workflow',
      entityId: wf.id,
      entityTitle: wf.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Documented new workflow.' : 'Updated workflow steps or notes.',
      visibility: wf.visibility,
    });
    persistWorkspace({
      ...workspace,
      workflows,
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', isNew ? `Added “${wf.title}”.` : `Updated “${wf.title}”.`);
  };

  const handleArchiveWorkflow = (id: string, archive: boolean) => {
    const target = workspace.workflows.find((w) => w.id === id);
    if (!target) return;
    const updated: WorkflowEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      updatedAt: new Date().toISOString(),
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'workflow',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived workflow.' : 'Restored workflow.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      workflows: workspace.workflows.map((w) => (w.id === id ? updated : w)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleSaveResource = (res: ResourceEntity, isNew: boolean) => {
    const resources = isNew
      ? [res, ...workspace.resources]
      : workspace.resources.map((r) => (r.id === res.id ? res : r));
    const entry = makeActivityEntry({
      entityType: 'resource',
      entityId: res.id,
      entityTitle: res.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Saved canonical resource.' : 'Updated canonical resource.',
      visibility: res.visibility,
    });
    persistWorkspace({
      ...workspace,
      resources,
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', isNew ? `Added “${res.title}”.` : `Updated “${res.title}”.`);
  };

  const handleArchiveResource = (id: string, archive: boolean) => {
    const target = workspace.resources.find((r) => r.id === id);
    if (!target) return;
    const updated: ResourceEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      updatedAt: new Date().toISOString(),
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'resource',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived resource record.' : 'Restored resource record.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      resources: workspace.resources.map((r) => (r.id === id ? updated : r)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleBulkAddResources = (items: ResourceEntity[]) => {
    if (items.length === 0) return;
    const entry = makeActivityEntry({
      entityType: 'resource',
      entityId: items[0].id,
      entityTitle: `Bulk URL import (${items.length})`,
      action: 'imported',
      description: `Added ${items.length} canonical resource link(s) via bulk URL import.`,
      visibility: 'private',
    });
    persistWorkspace({
      ...workspace,
      resources: [...items, ...workspace.resources],
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', `Imported ${items.length} unique URL${items.length === 1 ? '' : 's'}.`);
  };

  const handleSaveKnowledge = (item: KnowledgeBridgeEntity, isNew: boolean) => {
    const knowledge = isNew
      ? [item, ...workspace.knowledge]
      : workspace.knowledge.map((k) => (k.id === item.id ? item : k));
    const entry = makeActivityEntry({
      entityType: 'knowledge',
      entityId: item.id,
      entityTitle: item.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Added knowledge entry.' : 'Updated knowledge entry or owner notes.',
      visibility: item.visibility,
    });
    persistWorkspace({
      ...workspace,
      knowledge,
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', isNew ? `Added “${item.title}”.` : `Saved “${item.title}”.`);
  };

  const handleArchiveKnowledge = (id: string, archive: boolean) => {
    const target = workspace.knowledge.find((k) => k.id === id);
    if (!target) return;
    const updated: KnowledgeBridgeEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      updatedAt: new Date().toISOString(),
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'knowledge',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived knowledge entry.' : 'Restored knowledge entry.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      knowledge: workspace.knowledge.map((k) => (k.id === id ? updated : k)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleSaveProject = (proj: PortfolioProjectEntity, isNew: boolean) => {
    const nextProjects = isNew
      ? [proj, ...workspace.projects]
      : workspace.projects.map((p) => (p.id === proj.id ? proj : p));
    const entry = makeActivityEntry({
      entityType: 'project',
      entityId: proj.id,
      entityTitle: proj.title,
      action: isNew ? 'created' : 'updated',
      description: isNew ? 'Added portfolio project draft.' : 'Updated portfolio project.',
      visibility: proj.visibility,
    });
    persistWorkspace({
      ...workspace,
      projects: nextProjects,
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('success', isNew ? `Added “${proj.title}”.` : `Updated “${proj.title}”.`);
  };

  const handleArchiveProject = (id: string, archive: boolean) => {
    const target = workspace.projects.find((p) => p.id === id);
    if (!target) return;
    const updated: PortfolioProjectEntity = {
      ...target,
      status: archive ? 'archived' : 'draft',
      caseStudyStatus: archive
        ? 'archived'
        : target.caseStudyStatus === 'archived'
        ? 'draft'
        : target.caseStudyStatus,
      updatedAt: new Date().toISOString(),
      version: target.version + 1,
    };
    const entry = makeActivityEntry({
      entityType: 'project',
      entityId: updated.id,
      entityTitle: updated.title,
      action: archive ? 'archived' : 'restored',
      description: archive ? 'Archived portfolio project.' : 'Restored portfolio project.',
      visibility: updated.visibility,
    });
    persistWorkspace({
      ...workspace,
      projects: workspace.projects.map((p) => (p.id === id ? updated : p)),
      activityLog: [entry, ...workspace.activityLog],
    });
    pushToast('info', archive ? `Archived “${target.title}”.` : `Restored “${target.title}”.`);
  };

  const handleDeleteProject = (id: string) => {
    const target = workspace.projects.find((p) => p.id === id);
    persistWorkspace({
      ...workspace,
      projects: workspace.projects.filter((p) => p.id !== id),
    });
    if (target) pushToast('info', `Deleted “${target.title}”.`);
  };

  const handleClearActivity = () => {
    persistWorkspace({ ...workspace, activityLog: [] });
    pushToast('info', 'Cleared workspace activity log.');
  };

  const handleExportActivity = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      activityLog: workspace.activityLog,
      importHistory: workspace.importHistory,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-os-activity-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast('success', 'Exported activity log as JSON.');
  };

  const updatePreferences = (patch: Partial<DesignOsPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  };

  const activeProject = useMemo(
    () => (route.projectId ? projects.find((p) => p.id === route.projectId) ?? null : null),
    [projects, route.projectId]
  );

  // Register custom fonts uploaded for active generator project
  useEffect(() => {
    const fonts = activeProject?.brand.customFonts ?? [];
    fonts.forEach((asset) => {
      registerCustomFont(asset).catch(() => {});
    });
  }, [activeProject?.id, activeProject?.brand.customFonts]);

  // Project CRUD handlers (all existing features preserved)
  const handleDuplicate = (projectId: string) => {
    const orig = projects.find((p) => p.id === projectId);
    if (!orig) return;
    const now = new Date().toISOString();
    const copyId = `proj-${Date.now()}`;
    const copy: Project = {
      ...JSON.parse(JSON.stringify(orig)),
      id: copyId,
      createdAt: now,
      updatedAt: now,
      archived: false,
      brief: { ...orig.brief, name: `${orig.brief.name} (Copy)` },
    };
    persistProjects([copy, ...projects]);
    pushToast('success', `Duplicated “${orig.brief.name}”.`);
  };

  const handleToggleArchive = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    persistProjects(
      projects.map((p) =>
        p.id === projectId ? { ...p, archived: !p.archived, updatedAt: new Date().toISOString() } : p
      )
    );
    if (target) {
      pushToast('info', target.archived ? `Restored “${target.brief.name}”.` : `Archived “${target.brief.name}”.`);
    }
  };

  const handleDelete = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    persistProjects(projects.filter((p) => p.id !== projectId));
    if (route.projectId === projectId) {
      navigatePath(buildGeneratorPath('list'));
    }
    if (target) {
      pushToast('info', `Deleted “${target.brief.name}”.`);
    }
  };

  const handleCommitGeneration = () => {
    if (!pendingJob) return;
    const { isEdit, brief, brand, manifest } = pendingJob;
    const tokens = generateTokenBundle(brand);
    const now = new Date().toISOString();

    if (isEdit && activeProject) {
      const versionNum = nextVersionNumber(activeProject.versions);
      const rev = activeProject.revision + 1;
      const version: ProjectVersion = {
        id: `${activeProject.id}-v${rev}`,
        versionNumber: versionNum,
        revision: rev,
        createdAt: now,
        note: `Updated scope (${manifest.countsByPlatform.total} components, ${manifest.platforms.join(' + ')})`,
        status: 'approved',
        brief,
        brand,
        manifest,
        componentCount: manifest.countsByPlatform.total,
        tokenCount: manifest.resolvedTokenIds.length,
        passRate: tokens.meta.passRate,
      };
      const updated: Project = {
        ...activeProject,
        updatedAt: now,
        revision: rev,
        hasUnsavedDraft: false,
        brief,
        brand,
        manifest,
        versions: [...activeProject.versions, version],
        activeVersionId: version.id,
      };
      persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
      setPendingJob(null);
      navigatePath(buildGeneratorPath('workspace', updated.id));
      pushToast('success', `Saved scope update v${versionNum}.`);
    } else {
      const newId = `proj-${Date.now()}`;
      const version: ProjectVersion = {
        id: `${newId}-v1`,
        versionNumber: '1.0.0',
        revision: 1,
        createdAt: now,
        note: `Initial approved scope (${manifest.platforms.join(' + ')})`,
        status: 'approved',
        brief,
        brand,
        manifest,
        componentCount: manifest.countsByPlatform.total,
        tokenCount: manifest.resolvedTokenIds.length,
        passRate: tokens.meta.passRate,
      };
      const created: Project = {
        id: newId,
        owner: preferences.ownerName || 'Shivam Mittal',
        workspaceId: 'ws-personal',
        createdAt: now,
        updatedAt: now,
        revision: 1,
        archived: false,
        hasUnsavedDraft: false,
        brief,
        brand,
        manifest,
        versions: [version],
        activeVersionId: version.id,
        qualityReviews: {},
      };
      persistProjects([created, ...projects]);
      setPendingJob(null);
      navigatePath(buildGeneratorPath('workspace', newId));
      pushToast('success', `Created “${brief.name}”.`);
    }
  };

  const handleChangeBrand = (nextBrand: BrandConfig) => {
    if (!activeProject) return;
    const updated: Project = {
      ...activeProject,
      brand: nextBrand,
      hasUnsavedDraft: true,
      updatedAt: new Date().toISOString(),
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleSaveVersion = (note: string) => {
    if (!activeProject) return;
    const tokens = generateTokenBundle(activeProject.brand);
    const rev = activeProject.revision + 1;
    const now = new Date().toISOString();
    const version: ProjectVersion = {
      id: `${activeProject.id}-v${rev}`,
      versionNumber: nextVersionNumber(activeProject.versions),
      revision: rev,
      createdAt: now,
      note,
      status: 'approved',
      brief: activeProject.brief,
      brand: activeProject.brand,
      manifest: activeProject.manifest,
      componentCount: activeProject.manifest.countsByPlatform.total,
      tokenCount: activeProject.manifest.resolvedTokenIds.length,
      passRate: tokens.meta.passRate,
    };
    const updated: Project = {
      ...activeProject,
      revision: rev,
      updatedAt: now,
      hasUnsavedDraft: false,
      versions: [...activeProject.versions, version],
      activeVersionId: version.id,
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
    pushToast('success', `Saved snapshot v${version.versionNumber}.`);
  };

  const handleRestoreVersion = (versionId: string) => {
    if (!activeProject) return;
    const ver = activeProject.versions.find((v) => v.id === versionId);
    if (!ver) return;
    const updated: Project = {
      ...activeProject,
      brief: ver.brief,
      brand: ver.brand,
      manifest: ver.manifest,
      activeVersionId: ver.id,
      hasUnsavedDraft: true,
      updatedAt: new Date().toISOString(),
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
    pushToast('info', `Restored v${ver.versionNumber} as draft.`);
  };

  const handleUpdateQuality = (componentId: string, items: QualityChecklistItem[]) => {
    if (!activeProject) return;
    const updated: Project = {
      ...activeProject,
      qualityReviews: { ...activeProject.qualityReviews, [componentId]: items },
      updatedAt: new Date().toISOString(),
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleUpdateReviewStatus = (status: NonNullable<Project['reviewStatus']>) => {
    if (!activeProject) return;
    const updated: Project = {
      ...activeProject,
      reviewStatus: status,
      updatedAt: new Date().toISOString(),
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleAddReviewComment = (comment: Omit<ReviewComment, 'id' | 'createdAt' | 'resolved'>) => {
    if (!activeProject) return;
    const entry: ReviewComment = {
      ...comment,
      id: `cmt-${Date.now()}`,
      resolved: false,
      createdAt: new Date().toISOString(),
    };
    const updated: Project = {
      ...activeProject,
      reviewComments: [entry, ...(activeProject.reviewComments ?? [])],
      updatedAt: new Date().toISOString(),
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleToggleResolveComment = (commentId: string) => {
    if (!activeProject) return;
    const updated: Project = {
      ...activeProject,
      reviewComments: (activeProject.reviewComments ?? []).map((c) =>
        c.id === commentId ? { ...c, resolved: !c.resolved } : c
      ),
      updatedAt: new Date().toISOString(),
    };
    persistProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleImportBackup = (payload: DesignOsBackupPayload) => {
    persistProjects(payload.projects);
    setPreferences(payload.preferences);
    savePreferences(payload.preferences);
    setFavorites(payload.favorites);
    saveFavorites(payload.favorites);
    if (payload.workspace) {
      persistWorkspace(payload.workspace);
    }
  };

  const handleNavigateModule = (moduleId: TopModuleId) => {
    if (moduleId === 'design-system') {
      // Design System defaults to Master Library per Master Spec Section 3
      navigatePath(buildLibraryPath('foundations'));
      return;
    }
    const target = TOP_NAV_ITEMS.find((i) => i.id === moduleId);
    navigatePath(target?.path ?? '/overview');
  };

  // Compute dynamic header breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = useMemo(() => {
    if (route.module === 'design-system') {
      const items: BreadcrumbItem[] = [
        {
          label: 'Design System',
          onClick: () => navigatePath(buildLibraryPath('foundations')),
        },
      ];
      if (route.dsSection === 'library') {
        const tabLabel = route.libraryTab[0].toUpperCase() + route.libraryTab.slice(1);
        items.push({
          label: 'Master Library',
          onClick: route.libraryComponentId
            ? () => navigatePath(buildLibraryPath(route.libraryTab))
            : undefined,
        });
        if (route.libraryComponentId) {
          const itemDef = getMasterLibraryItemById(route.libraryComponentId);
          items.push({
            label: tabLabel,
            onClick: () => navigatePath(buildLibraryPath(route.libraryTab)),
          });
          if (itemDef) {
            items.push({ label: itemDef.name });
          }
        }
      } else {
        items.push({
          label: 'Create Design System',
          onClick:
            route.generatorMode !== 'list'
              ? () => navigatePath(buildGeneratorPath('list'))
              : undefined,
        });
        if (route.generatorMode === 'wizard-create') {
          items.push({ label: 'New System' });
        } else if (route.generatorMode === 'wizard-edit' && activeProject) {
          items.push({ label: activeProject.brief.name });
          items.push({ label: 'Edit Scope' });
        } else if (route.generatorMode === 'workspace' && activeProject) {
          items.push({ label: activeProject.brief.name });
        }
      }
      return items;
    }

    if (route.module === 'ai-studio' && route.entityId) {
      const app = workspace.applications.find((a) => a.id === route.entityId);
      return [
        { label: 'AI Studio', onClick: () => navigatePath(buildAiStudioPath()) },
        { label: app?.title ?? 'Application' },
      ];
    }

    if (route.module === 'skills') {
      const activeTab = (route.entityTab === 'tools' || route.entityTab === 'favorites'
        ? route.entityTab
        : 'skills') as 'tools' | 'skills' | 'favorites';
      if (route.entityId) {
        const label =
          activeTab === 'tools'
            ? workspace.tools.find((t) => t.id === route.entityId)?.title ?? 'Tool'
            : workspace.skills.find((s) => s.id === route.entityId)?.title ?? 'Skill';
        return [
          { label: 'Tools & Skills', onClick: () => navigatePath(buildSkillsPath('skills')) },
          {
            label: activeTab === 'tools' ? 'Tools' : 'Skills',
            onClick: () => navigatePath(buildSkillsPath(activeTab === 'tools' ? 'tools' : 'skills')),
          },
          { label },
        ];
      }
      return [{ label: 'Tools & Skills' }];
    }

    if (route.module === 'workflows' && route.entityId) {
      const wf = workspace.workflows.find((w) => w.id === route.entityId);
      return [
        { label: 'Workflows', onClick: () => navigatePath(buildWorkflowPath()) },
        { label: wf?.title ?? 'Workflow' },
      ];
    }

    if (route.module === 'projects' && route.entityId) {
      const proj = workspace.projects.find((p) => p.id === route.entityId);
      return [
        { label: 'Projects', onClick: () => navigatePath(buildProjectPath()) },
        { label: proj?.title ?? 'Project' },
      ];
    }

    if (route.module === 'knowledge' && route.entityId) {
      const entry = workspace.knowledge.find((k) => k.id === route.entityId);
      const parentEntry = entry?.parentId
        ? workspace.knowledge.find((k) => k.id === entry.parentId)
        : undefined;
      const linkedSkill =
        entry?.linkedEntityType === 'skill'
          ? workspace.skills.find((s) => s.id === entry.linkedEntityId)
          : undefined;
      return [
        { label: 'Knowledge', onClick: () => navigatePath(buildKnowledgePath()) },
        ...(parentEntry
          ? [
              {
                label: parentEntry.title,
                onClick: () => navigatePath(buildKnowledgePath(parentEntry.id)),
              },
            ]
          : []),
        { label: linkedSkill?.title ?? entry?.title ?? 'Entry' },
      ];
    }

    if (route.module === 'resources' && route.entityId) {
      const res = workspace.resources.find((r) => r.id === route.entityId);
      return [
        { label: 'Resources', onClick: () => navigatePath(buildResourcePath()) },
        { label: res?.title ?? 'Resource' },
      ];
    }

    const nav = TOP_NAV_ITEMS.find((i) => i.id === route.module);
    return [{ label: nav?.label ?? 'Overview' }];
  }, [route, activeProject, workspace, navigatePath]);

  const inGeneratorSubView =
    route.module === 'design-system' &&
    route.dsSection === 'create' &&
    route.generatorMode !== 'list';

  const inLibraryDetail =
    route.module === 'design-system' &&
    route.dsSection === 'library' &&
    Boolean(route.libraryComponentId);

  const authEmail = profile?.email || user?.email || undefined;
  const authPhotoUrl = profile?.photoURL || user?.photoURL || undefined;
  const isOwner =
    profile?.role === 'owner' ||
    Boolean(user?.emailVerified && user.email?.toLowerCase() === 'theshivammittal@gmail.com');

  const draftSnapshot = useMemo(
    () =>
      buildPublishedSnapshot({
        settings: portfolioSettings,
        preferences,
        authPhotoUrl,
        workspace,
        designSystems: projects,
      }),
    [portfolioSettings, preferences, authPhotoUrl, workspace, projects]
  );

  const effectivePublishedVersion = publishedRecord?.version ?? lastPublishedMeta?.version ?? 0;
  const effectivePublishedHash = publishedRecord?.contentHash ?? lastPublishedMeta?.contentHash ?? '';
  const effectivePublishedAtIso = publishedRecord?.publishedAtIso ?? lastPublishedMeta?.publishedAtIso ?? null;
  const isPublished = Boolean(publishedRecord);
  const hasUnpublishedChanges = isPublished && draftSnapshot.contentHash !== effectivePublishedHash;

  const handleUpdatePortfolioSettings = (next: PortfolioSiteSettings) => {
    setPortfolioSettings(next);
    savePortfolioSettings(next);
  };

  const handlePublish = async () => {
    if (!user || !isOwner) {
      pushToast('error', 'Only the verified workspace owner can publish the portfolio.');
      return;
    }
    setPublishing(true);
    try {
      const saved = await publishPortfolioSnapshot({
        ownerUid: user.uid,
        previousVersion: effectivePublishedVersion,
        settings: portfolioSettings,
        preferences,
        authPhotoUrl,
        workspace,
        designSystems: projects,
      });
      setPublishedRecord(saved);
      setLastPublishedMeta({
        version: saved.version,
        contentHash: saved.contentHash,
        publishedAtIso: saved.publishedAtIso,
      });
      pushToast('success', `Portfolio published live (v${saved.version}).`);
      if (previewMode === 'draft') {
        setPreviewMode('live');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish portfolio.';
      pushToast('error', msg);
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!user || !isOwner) return;
    setUnpublishing(true);
    try {
      await unpublishPortfolioSnapshot();
      setPublishedRecord(null);
      setLastPublishedMeta(null);
      pushToast('info', 'Portfolio unpublished. Your workspace remains safe.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to unpublish portfolio.';
      pushToast('error', msg);
    } finally {
      setUnpublishing(false);
    }
  };

  const handleSignOut = () => {
    setPreviewMode(null);
    setPublishModalOpen(false);
    void logout().then(() => {
      navigatePath('/');
    });
  };

  const handleToggleTheme = () => {
    updatePreferences({ appearance: resolvedTheme === 'light' ? 'dark' : 'light' });
  };

  const draftPreviewRecord: PublishedPortfolioRecord = useMemo(
    () => ({
      id: 'live',
      version: Math.max(1, effectivePublishedVersion + 1),
      ownerUid: user?.uid ?? '',
      ownerName: draftSnapshot.payload.profile.displayName,
      ownerRole: draftSnapshot.payload.profile.role,
      headline: draftSnapshot.payload.profile.headline,
      accent: preferences.accent,
      defaultTheme: preferences.appearance,
      contentHash: draftSnapshot.contentHash,
      payload: draftSnapshot.payload,
      publishedAtIso: new Date().toISOString(),
    }),
    [effectivePublishedVersion, user?.uid, draftSnapshot, preferences.accent, preferences.appearance]
  );

  // Brief startup loader while Firebase checks auth state
  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--shell-bg)] text-[var(--shell-text-secondary)]">
        <AppIcon name="progress_activity" size={24} className="animate-spin text-[var(--shell-text)]" />
        <p className="text-xs font-medium">Loading…</p>
      </div>
    );
  }

  // Signed-out visitors: show Login page on /login, or the Live Public Portfolio Website on / (and future custom domain!)
  if (!user) {
    if (authScreenRequested) {
      return (
        <>
          <LoginView
            resolvedTheme={resolvedTheme}
            signingIn={signingIn}
            error={authError}
            onToggleTheme={handleToggleTheme}
            onSignIn={() => {
              void signInWithGoogle();
            }}
            onDismissError={clearAuthError}
            onBackToPortfolio={() => navigatePath('/')}
          />
          <ToastBar
            toasts={toasts}
            onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          />
        </>
      );
    }

    return (
      <>
        <PublicPortfolioView
          record={publishedRecord}
          loading={loadingPublished}
          resolvedTheme={resolvedTheme}
          isSignedIn={false}
          onToggleTheme={handleToggleTheme}
          onOwnerLogin={() => navigatePath('/login')}
          onToast={pushToast}
        />
        <ToastBar
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  // Signed-in owner previewing Draft or Live public portfolio website
  if (previewMode !== null) {
    return (
      <>
        <PublicPortfolioView
          record={previewMode === 'draft' ? draftPreviewRecord : publishedRecord}
          loading={previewMode === 'live' && loadingPublished}
          resolvedTheme={resolvedTheme}
          isOwnerPreview
          isDraftPreview={previewMode === 'draft'}
          isSignedIn
          hasUnpublishedChanges={hasUnpublishedChanges}
          publishing={publishing}
          onToggleTheme={handleToggleTheme}
          onOwnerLogin={() => setPreviewMode(null)}
          onBackToStudio={() => {
            setPreviewMode(null);
            if (window.location.pathname === '/portfolio') {
              navigatePath('/overview');
            }
          }}
          onPublishNow={() => {
            void handlePublish();
          }}
          onToast={pushToast}
        />
        <ToastBar
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  return (
    <>
      <DesignOsShell
        activeModule={route.module}
        breadcrumbs={breadcrumbs}
        preferences={preferences}
        resolvedTheme={resolvedTheme}
        projects={projects}
        workspace={workspace}
        authEmail={authEmail}
        authPhotoUrl={authPhotoUrl}
        canPublish={isOwner}
        isPublished={isPublished}
        hasUnpublishedChanges={hasUnpublishedChanges}
        onOpenPublish={() => setPublishModalOpen(true)}
        onViewPortfolio={() => setPreviewMode(isPublished ? 'live' : 'draft')}
        onSignOut={handleSignOut}
        onNavigateModule={handleNavigateModule}
        onOpenLibraryItem={(componentId) => navigatePath(buildLibraryPath('components', componentId))}
        onOpenGeneratorProject={(projectId) => navigatePath(buildGeneratorPath('workspace', projectId))}
        onOpenPhase3Entity={handleOpenPhase3Entity}
        onChangeAppearance={(mode) => updatePreferences({ appearance: mode })}
        onToggleSidebar={() => updatePreferences({ sidebarCollapsed: !preferences.sidebarCollapsed })}
      >
        {route.module === 'overview' && (
          <OverviewView
            preferences={preferences}
            projects={projects}
            favorites={favorites}
            workspace={workspace}
            onNavigateModule={handleNavigateModule}
            onOpenMasterLibrary={() => navigatePath(buildLibraryPath('foundations'))}
            onOpenCreateDesignSystem={() => navigatePath(buildGeneratorPath('list'))}
            onOpenGeneratorProject={(id) => navigatePath(buildGeneratorPath('workspace', id))}
            onOpenPhase3Entity={handleOpenPhase3Entity}
          />
        )}

        {route.module === 'design-system' && (
          <div className="space-y-5">
            {/* Show top-level Design System header & switcher except inside deep generator or library detail views */}
            {!inGeneratorSubView && !inLibraryDetail && (
              <>
                <PageHeader
                  title="Design System"
                  description={
                    route.dsSection === 'library'
                      ? 'Universal personal Master Library—independent from generated project scopes.'
                      : 'Project-based Design System Generator with deterministic platform scoping, themes, QA, versioning, and exports.'
                  }
                  actions={
                    route.dsSection === 'create' ? (
                      <button
                        type="button"
                        onClick={() => navigatePath(buildGeneratorPath('wizard-create'))}
                        className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap"
                      >
                        <AppIcon name="add" size={16} />
                        Create Design System
                      </button>
                    ) : undefined
                  }
                />

                <ModuleNav
                  items={[
                    { id: 'library', label: 'Master Library', icon: 'layers' },
                    { id: 'create', label: 'Create Design System', icon: 'tune', count: projects.filter((p) => !p.archived).length },
                  ]}
                  activeId={route.dsSection}
                  onChange={(sec) => {
                    if (sec === 'library') navigatePath(buildLibraryPath(route.libraryTab));
                    else navigatePath(buildGeneratorPath('list'));
                  }}
                  ariaLabel="Design System sections"
                />
              </>
            )}

            {/* Independent Master Library */}
            {route.dsSection === 'library' && (
              <MasterLibraryView
                activeTab={route.libraryTab}
                activeComponentId={route.libraryComponentId}
                favorites={favorites}
                accentId={preferences.accent}
                resolvedTheme={resolvedTheme}
                pngBackground={preferences.pngBackground}
                onChangeTab={(tab: MasterLibraryTab) => navigatePath(buildLibraryPath(tab))}
                onSelectComponent={(id) => navigatePath(buildLibraryPath(route.libraryTab, id))}
                onToggleFavorite={toggleFavorite}
                onToast={pushToast}
              />
            )}

            {/* Preserved Full Project-Based Design System Generator */}
            {route.dsSection === 'create' && route.generatorMode === 'list' && (
              <ProjectsDashboard
                embedded
                projects={projects}
                storageNotice={storageNotice}
                onCreateProject={() => navigatePath(buildGeneratorPath('wizard-create'))}
                onOpenProject={(id) => navigatePath(buildGeneratorPath('workspace', id))}
                onDuplicateProject={handleDuplicate}
                onToggleArchive={handleToggleArchive}
                onDeleteProject={handleDelete}
                onResetSamples={() => {
                  persistProjects(resetToSeedProjects());
                  pushToast('info', 'Restored sample Generator projects.');
                }}
              />
            )}

            {route.dsSection === 'create' && route.generatorMode === 'wizard-create' && (
              <ProjectWizard
                existingNames={projects.map((p) => p.brief.name)}
                mode="create"
                onCancel={() => navigatePath(buildGeneratorPath('list'))}
                onApproveAndGenerate={(brief, brand, manifest) =>
                  setPendingJob({ isEdit: false, brief, brand, manifest })
                }
              />
            )}

            {route.dsSection === 'create' && route.generatorMode === 'wizard-edit' && activeProject && (
              <ProjectWizard
                existingNames={projects.filter((p) => p.id !== activeProject.id).map((p) => p.brief.name)}
                initialBrief={activeProject.brief}
                initialBrand={activeProject.brand}
                previousManifest={activeProject.manifest}
                mode="edit-scope"
                onCancel={() => navigatePath(buildGeneratorPath('workspace', activeProject.id))}
                onApproveAndGenerate={(brief, brand, manifest) =>
                  setPendingJob({ isEdit: true, brief, brand, manifest })
                }
              />
            )}

            {route.dsSection === 'create' && route.generatorMode === 'workspace' && activeProject && (
              <ProjectWorkspace
                project={activeProject}
                shellTheme={resolvedTheme}
                pngBackground={preferences.pngBackground}
                onBackToProjects={() => navigatePath(buildGeneratorPath('list'))}
                onEditScope={() => navigatePath(buildGeneratorPath('wizard-edit', activeProject.id))}
                onChangeBrand={handleChangeBrand}
                onSaveVersion={handleSaveVersion}
                onRestoreVersion={handleRestoreVersion}
                onUpdateQuality={handleUpdateQuality}
                onUpdateReviewStatus={handleUpdateReviewStatus}
                onAddReviewComment={handleAddReviewComment}
                onToggleResolveComment={handleToggleResolveComment}
                onToast={pushToast}
              />
            )}

            {route.dsSection === 'create' &&
              (route.generatorMode === 'workspace' || route.generatorMode === 'wizard-edit') &&
              !activeProject && (
                <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[var(--shell-text)]">Project not found</p>
                  <p className="text-xs text-[var(--shell-text-secondary)]">
                    This generated design system may have been deleted from local browser storage.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigatePath(buildGeneratorPath('list'))}
                    className="shell-focus h-9 px-4 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] cursor-pointer"
                  >
                    Back to Create Design System
                  </button>
                </div>
              )}
          </div>
        )}

        {route.module === 'ai-studio' && (
          <AiStudioView
            workspace={workspace}
            favorites={favorites}
            activeId={route.entityId}
            onSelectId={(id) => navigatePath(buildAiStudioPath(id))}
            onToggleFavorite={toggleFavorite}
            onSaveApp={handleSaveApp}
            onArchiveApp={handleArchiveApp}
            onDeleteApp={handleDeleteApp}
            onOpenSkill={(id) => navigatePath(buildSkillsPath('skills', id))}
            onOpenTool={(id) => navigatePath(buildSkillsPath('tools', id))}
            onOpenWorkflow={(id) => navigatePath(buildWorkflowPath(id))}
            onOpenResource={(id) => navigatePath(buildResourcePath(id))}
            onToast={pushToast}
          />
        )}

        {route.module === 'skills' && (
          <ToolsSkillsView
            workspace={workspace}
            favorites={favorites}
            activeTab={
              route.entityTab === 'tools' || route.entityTab === 'favorites'
                ? route.entityTab
                : 'skills'
            }
            activeId={route.entityId}
            onChangeTab={(tab) => navigatePath(buildSkillsPath(tab))}
            onSelectEntity={(tab, id) => navigatePath(buildSkillsPath(tab, id))}
            onToggleFavorite={toggleFavorite}
            onSaveTool={handleSaveTool}
            onSaveSkill={handleSaveSkill}
            onArchiveTool={handleArchiveTool}
            onArchiveSkill={handleArchiveSkill}
            onOpenWorkflow={(id) => navigatePath(buildWorkflowPath(id))}
            onOpenApp={(id) => navigatePath(buildAiStudioPath(id))}
            onOpenResource={(id) => navigatePath(buildResourcePath(id))}
            onToast={pushToast}
          />
        )}

        {route.module === 'workflows' && (
          <WorkflowsView
            workspace={workspace}
            favorites={favorites}
            activeId={route.entityId}
            resolvedTheme={resolvedTheme}
            pngBackground={preferences.pngBackground}
            onSelectId={(id) => navigatePath(buildWorkflowPath(id))}
            onToggleFavorite={toggleFavorite}
            onSaveWorkflow={handleSaveWorkflow}
            onArchiveWorkflow={handleArchiveWorkflow}
            onOpenSkill={(id) => navigatePath(buildSkillsPath('skills', id))}
            onOpenTool={(id) => navigatePath(buildSkillsPath('tools', id))}
            onOpenResource={(id) => navigatePath(buildResourcePath(id))}
            onToast={pushToast}
          />
        )}

        {route.module === 'projects' && (
          <ProjectsView
            workspace={workspace}
            favorites={favorites}
            activeId={route.entityId}
            onSelectId={(id) => navigatePath(buildProjectPath(id))}
            onToggleFavorite={toggleFavorite}
            onSaveProject={handleSaveProject}
            onArchiveProject={handleArchiveProject}
            onDeleteProject={handleDeleteProject}
            onOpenTool={(id) => navigatePath(buildSkillsPath('tools', id))}
            onOpenSkill={(id) => navigatePath(buildSkillsPath('skills', id))}
            onOpenWorkflow={(id) => navigatePath(buildWorkflowPath(id))}
            onOpenKnowledge={(id) => navigatePath(buildKnowledgePath(id))}
            onOpenResource={(id) => navigatePath(buildResourcePath(id))}
            onToast={pushToast}
          />
        )}

        {route.module === 'knowledge' && (
          <KnowledgeBridgeView
            workspace={workspace}
            favorites={favorites}
            activeId={route.entityId}
            resolvedTheme={resolvedTheme}
            pngBackground={preferences.pngBackground}
            onSelectId={(id) => navigatePath(buildKnowledgePath(id))}
            onToggleFavorite={toggleFavorite}
            onSaveKnowledge={handleSaveKnowledge}
            onArchiveKnowledge={handleArchiveKnowledge}
            onOpenImportModal={() => setImportModalOpen(true)}
            onOpenMasterLibrary={() => navigatePath(buildLibraryPath('components'))}
            onOpenSkill={(id) => navigatePath(buildSkillsPath('skills', id))}
            onOpenTool={(id) => navigatePath(buildSkillsPath('tools', id))}
            onOpenWorkflow={(id) => navigatePath(buildWorkflowPath(id))}
            onOpenResource={(id) => navigatePath(buildResourcePath(id))}
            onToast={pushToast}
          />
        )}

        {route.module === 'resources' && (
          <ResourcesBridgeView
            workspace={workspace}
            favorites={favorites}
            activeId={route.entityId}
            onSelectId={(id) => navigatePath(buildResourcePath(id))}
            onToggleFavorite={toggleFavorite}
            onSaveResource={handleSaveResource}
            onBulkAddResources={handleBulkAddResources}
            onArchiveResource={handleArchiveResource}
            onOpenSkill={(id) => navigatePath(buildSkillsPath('skills', id))}
            onOpenTool={(id) => navigatePath(buildSkillsPath('tools', id))}
            onOpenWorkflow={(id) => navigatePath(buildWorkflowPath(id))}
            onOpenApp={(id) => navigatePath(buildAiStudioPath(id))}
            onOpenKnowledge={(id) => navigatePath(buildKnowledgePath(id))}
            onOpenProject={(id) => navigatePath(buildProjectPath(id))}
            onToast={pushToast}
          />
        )}

        {route.module === 'activity' && (
          <ActivityView
            projects={projects}
            workspace={workspace}
            onClearActivity={handleClearActivity}
            onExportActivity={handleExportActivity}
            onOpenGeneratorProject={(id) => navigatePath(buildGeneratorPath('workspace', id))}
            onOpenPhase3Entity={handleOpenPhase3Entity}
          />
        )}

        {route.module === 'settings' && (
          <SettingsView
            preferences={preferences}
            projects={projects}
            favorites={favorites}
            workspace={workspace}
            authEmail={authEmail}
            onSignOut={handleSignOut}
            onUpdatePreferences={updatePreferences}
            onImportBackup={handleImportBackup}
            onOpenImportModal={() => setImportModalOpen(true)}
            onResetSamples={() => persistProjects(resetToSeedProjects())}
            onToast={pushToast}
          />
        )}

        {route.module === 'access' && <SkeletalModuleView moduleId="access" />}
      </DesignOsShell>

      <NotionImportModal
        open={importModalOpen}
        workspace={workspace}
        onClose={() => setImportModalOpen(false)}
        onApply={(next) => persistWorkspace(next)}
        onToast={pushToast}
      />

      <PublishModal
        open={publishModalOpen}
        settings={portfolioSettings}
        preferences={preferences}
        authPhotoUrl={authPhotoUrl}
        workspace={workspace}
        designSystems={projects}
        isPublished={isPublished}
        publishedVersion={effectivePublishedVersion}
        publishedAtIso={effectivePublishedAtIso}
        hasUnpublishedChanges={hasUnpublishedChanges}
        publishing={publishing}
        unpublishing={unpublishing}
        onClose={() => setPublishModalOpen(false)}
        onUpdateSettings={handleUpdatePortfolioSettings}
        onPublish={() => {
          void handlePublish();
        }}
        onUnpublish={() => {
          void handleUnpublish();
        }}
        onPreviewDraft={() => {
          setPublishModalOpen(false);
          setPreviewMode('draft');
        }}
        onViewLive={() => {
          setPublishModalOpen(false);
          setPreviewMode('live');
        }}
        onToast={pushToast}
      />

      {pendingJob && (
        <GenerationModal
          projectName={pendingJob.brief.name}
          manifest={pendingJob.manifest}
          onCancel={() => setPendingJob(null)}
          onComplete={handleCommitGeneration}
        />
      )}

      <ToastBar
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
