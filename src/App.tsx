import { useEffect, useState } from 'react';
import { DemoLoginView } from './components/DemoLoginView';
import { GenerationModal } from './components/GenerationModal';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { ProjectWizard } from './components/ProjectWizard';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { registerCustomFont } from './engine/brandUtils';
import { generateTokenBundle } from './engine/colorEngine';
import {
  loadProjects,
  loadShellTheme,
  resetToSeedProjects,
  saveProjects,
  saveShellTheme,
} from './engine/storage';
import type {
  BrandConfig,
  Project,
  ProjectBrief,
  ProjectVersion,
  QualityChecklistItem,
  ReviewComment,
  ScopeManifest,
} from './types/system';

type AppRoute = 'login' | 'dashboard' | 'wizard-create' | 'wizard-edit' | 'workspace';

function nextVersionNumber(versions: ProjectVersion[]): string {
  const latest = versions[versions.length - 1];
  if (!latest) return '1.0.0';
  const parts = latest.versionNumber.split('.').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return `1.${versions.length}.0`;
  return `${parts[0]}.${parts[1] + 1}.0`;
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [shellTheme, setShellTheme] = useState<'light' | 'dark'>(() => loadShellTheme());
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [designerName, setDesignerName] = useState('Himani Gupta');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [storageNotice, setStorageNotice] = useState<string | undefined>(undefined);

  // Pending generation job state (commits atomically only on completion!)
  const [pendingJob, setPendingJob] = useState<{
    isEdit: boolean;
    brief: ProjectBrief;
    brand: BrandConfig;
    manifest: ScopeManifest;
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (shellTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveShellTheme(shellTheme);
  }, [shellTheme]);

  const persist = (next: Project[]) => {
    setProjects(next);
    const res = saveProjects(next);
    setStorageNotice(res.ok ? undefined : res.error);
  };

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  useEffect(() => {
    const fonts = activeProject?.brand.customFonts ?? [];
    fonts.forEach((asset) => {
      registerCustomFont(asset).catch(() => {});
    });
  }, [activeProject?.id, activeProject?.brand.customFonts]);

  const toggleTheme = () => setShellTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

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
    persist([copy, ...projects]);
  };

  const handleToggleArchive = (projectId: string) => {
    persist(
      projects.map((p) =>
        p.id === projectId ? { ...p, archived: !p.archived, updatedAt: new Date().toISOString() } : p
      )
    );
  };

  const handleDelete = (projectId: string) => {
    const next = projects.filter((p) => p.id !== projectId);
    persist(next);
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
      setRoute('dashboard');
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
      persist(projects.map((p) => (p.id === updated.id ? updated : p)));
      setPendingJob(null);
      setRoute('workspace');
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
        owner: designerName,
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
      persist([created, ...projects]);
      setActiveProjectId(newId);
      setPendingJob(null);
      setRoute('workspace');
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
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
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
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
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
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleUpdateQuality = (componentId: string, items: QualityChecklistItem[]) => {
    if (!activeProject) return;
    const updated: Project = {
      ...activeProject,
      qualityReviews: { ...activeProject.qualityReviews, [componentId]: items },
      updatedAt: new Date().toISOString(),
    };
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleUpdateReviewStatus = (status: NonNullable<Project['reviewStatus']>) => {
    if (!activeProject) return;
    const updated: Project = {
      ...activeProject,
      reviewStatus: status,
      updatedAt: new Date().toISOString(),
    };
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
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
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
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
    persist(projects.map((p) => (p.id === updated.id ? updated : p)));
  };

  return (
    <>
      {route === 'login' && (
        <DemoLoginView
          shellTheme={shellTheme}
          onToggleTheme={toggleTheme}
          onEnterWorkspace={(name) => {
            setDesignerName(name);
            setRoute('dashboard');
          }}
        />
      )}

      {route === 'dashboard' && (
        <ProjectsDashboard
          projects={projects}
          designerName={designerName}
          shellTheme={shellTheme}
          storageNotice={storageNotice}
          onToggleTheme={toggleTheme}
          onSignOut={() => setRoute('login')}
          onCreateProject={() => setRoute('wizard-create')}
          onOpenProject={(id) => {
            setActiveProjectId(id);
            setRoute('workspace');
          }}
          onDuplicateProject={handleDuplicate}
          onToggleArchive={handleToggleArchive}
          onDeleteProject={handleDelete}
          onResetSamples={() => persist(resetToSeedProjects())}
        />
      )}

      {route === 'wizard-create' && (
        <ProjectWizard
          existingNames={projects.map((p) => p.brief.name)}
          mode="create"
          onCancel={() => setRoute('dashboard')}
          onApproveAndGenerate={(brief, brand, manifest) =>
            setPendingJob({ isEdit: false, brief, brand, manifest })
          }
        />
      )}

      {route === 'wizard-edit' && activeProject && (
        <ProjectWizard
          existingNames={projects.filter((p) => p.id !== activeProject.id).map((p) => p.brief.name)}
          initialBrief={activeProject.brief}
          initialBrand={activeProject.brand}
          previousManifest={activeProject.manifest}
          mode="edit-scope"
          onCancel={() => setRoute('workspace')}
          onApproveAndGenerate={(brief, brand, manifest) =>
            setPendingJob({ isEdit: true, brief, brand, manifest })
          }
        />
      )}

      {route === 'workspace' && activeProject && (
        <ProjectWorkspace
          project={activeProject}
          shellTheme={shellTheme}
          onToggleShellTheme={toggleTheme}
          onBackToProjects={() => setRoute('dashboard')}
          onEditScope={() => setRoute('wizard-edit')}
          onChangeBrand={handleChangeBrand}
          onSaveVersion={handleSaveVersion}
          onRestoreVersion={handleRestoreVersion}
          onUpdateQuality={handleUpdateQuality}
          onUpdateReviewStatus={handleUpdateReviewStatus}
          onAddReviewComment={handleAddReviewComment}
          onToggleResolveComment={handleToggleResolveComment}
        />
      )}

      {pendingJob && (
        <GenerationModal
          projectName={pendingJob.brief.name}
          manifest={pendingJob.manifest}
          onCancel={() => setPendingJob(null)}
          onComplete={handleCommitGeneration}
        />
      )}
    </>
  );
}
