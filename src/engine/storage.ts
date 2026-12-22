import { createSeedProjects } from './seedProjects';
import type { Project } from '../types/system';

const PROJECTS_KEY = 'uds_platform_projects_v1';
const THEME_KEY = 'uds_shell_theme_v1';

export function loadProjects(): Project[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (!raw) {
      const seeds = createSeedProjects();
      saveProjects(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return createSeedProjects();
  } catch {
    return createSeedProjects();
  }
}

export function saveProjects(projects: Project[]): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Local storage unavailable. Changes are kept in memory for this session.',
    };
  }
}

export function loadShellTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveShellTheme(theme: 'light' | 'dark') {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

export function resetToSeedProjects(): Project[] {
  const seeds = createSeedProjects();
  saveProjects(seeds);
  return seeds;
}
