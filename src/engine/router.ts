import type { DesignSystemSection, MasterLibraryTab, TopModuleId } from '../types/designOs';

export interface ParsedRoute {
  module: TopModuleId;
  dsSection: DesignSystemSection;
  libraryTab: MasterLibraryTab;
  libraryComponentId: string | null;
  generatorMode: 'list' | 'wizard-create' | 'wizard-edit' | 'workspace';
  projectId: string | null;
  entityTab: string | null;
  entityId: string | null;
  pathname: string;
}

const LIBRARY_TABS: MasterLibraryTab[] = [
  'foundations',
  'components',
  'patterns',
  'tokens',
  'styles',
  'icons',
  'guidelines',
  'favorites',
];

const SIMPLE_MODULES: Record<string, TopModuleId> = {
  overview: 'overview',
  activity: 'activity',
  access: 'access',
  settings: 'settings',
};

const PHASE3_MODULES: Record<string, TopModuleId> = {
  'ai-studio': 'ai-studio',
  skills: 'skills',
  workflows: 'workflows',
  projects: 'projects',
  knowledge: 'knowledge',
  resources: 'resources',
};

export function parseLocationPath(rawPath: string): ParsedRoute {
  const cleaned = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const parts = cleaned.split('/').filter(Boolean);

  const base: ParsedRoute = {
    module: 'overview',
    dsSection: 'library',
    libraryTab: 'foundations',
    libraryComponentId: null,
    generatorMode: 'list',
    projectId: null,
    entityTab: null,
    entityId: null,
    pathname: cleaned,
  };

  if (parts.length === 0) {
    return base;
  }

  const head = parts[0];

  if (head in SIMPLE_MODULES) {
    return { ...base, module: SIMPLE_MODULES[head] };
  }

  if (head === 'skills') {
    const second = parts[1];
    const third = parts[2];
    if (second === 'tools' || second === 'skills' || second === 'favorites') {
      return {
        ...base,
        module: 'skills',
        entityTab: second,
        entityId: third ? decodeURIComponent(third) : null,
      };
    }
    return {
      ...base,
      module: 'skills',
      entityTab: 'skills',
      entityId: second ? decodeURIComponent(second) : null,
    };
  }

  if (head in PHASE3_MODULES) {
    const second = parts[1];
    return {
      ...base,
      module: PHASE3_MODULES[head],
      entityId: second ? decodeURIComponent(second) : null,
    };
  }

  if (head === 'design-system') {
    const sub = parts[1];

    // Legacy aliases: /design-system/generator, /design-system/projects -> Create Design System
    if (sub === 'create' || sub === 'generator' || sub === 'projects') {
      const third = parts[2];
      const fourth = parts[3];

      if (!third) {
        return { ...base, module: 'design-system', dsSection: 'create', generatorMode: 'list' };
      }
      if (third === 'new') {
        return { ...base, module: 'design-system', dsSection: 'create', generatorMode: 'wizard-create' };
      }
      if (fourth === 'edit-scope') {
        return {
          ...base,
          module: 'design-system',
          dsSection: 'create',
          generatorMode: 'wizard-edit',
          projectId: decodeURIComponent(third),
        };
      }
      return {
        ...base,
        module: 'design-system',
        dsSection: 'create',
        generatorMode: 'workspace',
        projectId: decodeURIComponent(third),
      };
    }

    // Master Library routes: /design-system or /design-system/library/:tab/:componentId
    if (!sub || sub === 'library') {
      const tabCandidate = parts[2] as MasterLibraryTab | undefined;
      const libraryTab = tabCandidate && LIBRARY_TABS.includes(tabCandidate) ? tabCandidate : 'foundations';
      const libraryComponentId = parts[3] ? decodeURIComponent(parts[3]) : null;
      return {
        ...base,
        module: 'design-system',
        dsSection: 'library',
        libraryTab,
        libraryComponentId,
      };
    }

    // Direct tab shorthand: /design-system/components
    if (LIBRARY_TABS.includes(sub as MasterLibraryTab)) {
      return {
        ...base,
        module: 'design-system',
        dsSection: 'library',
        libraryTab: sub as MasterLibraryTab,
        libraryComponentId: parts[2] ? decodeURIComponent(parts[2]) : null,
      };
    }

    return { ...base, module: 'design-system', dsSection: 'library' };
  }

  // Fallback to overview for unknown routes
  return base;
}

export function buildLibraryPath(tab: MasterLibraryTab = 'foundations', componentId?: string | null): string {
  if (componentId) return `/design-system/library/${tab}/${encodeURIComponent(componentId)}`;
  return `/design-system/library/${tab}`;
}

export function buildGeneratorPath(
  mode: 'list' | 'wizard-create' | 'wizard-edit' | 'workspace',
  projectId?: string | null
): string {
  if (mode === 'wizard-create') return '/design-system/create/new';
  if (mode === 'wizard-edit' && projectId) return `/design-system/create/${encodeURIComponent(projectId)}/edit-scope`;
  if (mode === 'workspace' && projectId) return `/design-system/create/${encodeURIComponent(projectId)}`;
  return '/design-system/create';
}

export function buildAiStudioPath(appId?: string | null): string {
  return appId ? `/ai-studio/${encodeURIComponent(appId)}` : '/ai-studio';
}

export function buildSkillsPath(
  tab: 'tools' | 'skills' | 'favorites' = 'skills',
  entityId?: string | null
): string {
  if (entityId) return `/skills/${tab}/${encodeURIComponent(entityId)}`;
  return `/skills/${tab}`;
}

export function buildWorkflowPath(workflowId?: string | null): string {
  return workflowId ? `/workflows/${encodeURIComponent(workflowId)}` : '/workflows';
}

export function buildProjectPath(projectId?: string | null): string {
  return projectId ? `/projects/${encodeURIComponent(projectId)}` : '/projects';
}

export function buildKnowledgePath(knowledgeId?: string | null): string {
  return knowledgeId ? `/knowledge/${encodeURIComponent(knowledgeId)}` : '/knowledge';
}

export function buildResourcePath(resourceId?: string | null): string {
  return resourceId ? `/resources/${encodeURIComponent(resourceId)}` : '/resources';
}
