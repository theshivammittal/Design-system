import { createSeedProjects } from './seedProjects';
import { estimateWorkspaceStorageBytes } from './workspaceStore';
import type { Project } from '../types/system';
import type { DesignOsPreferences } from '../types/designOs';
import type { WorkspaceStoreState } from '../types/phase3';

const PROJECTS_KEY = 'uds_platform_projects_v1';
const THEME_KEY = 'uds_shell_theme_v1';
const PREFS_KEY = 'design_os_preferences_v1';
const FAVORITES_KEY = 'design_os_favorites_v1';

export const DEFAULT_PREFERENCES: DesignOsPreferences = {
  appearance: 'light',
  accent: 'neutral',
  sidebarCollapsed: false,
  density: 'comfortable',
  pngBackground: 'surface',
  ownerName: 'Shivam Mittal',
  ownerRole: 'Product Designer',
};

export function loadProjects(): Project[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (!raw) {
      const seeds = createSeedProjects();
      saveProjects(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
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
      error:
        err instanceof Error
          ? err.message
          : 'Local storage unavailable. Changes are kept in memory for this session.',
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

export function loadPreferences(): DesignOsPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      const legacyTheme = loadShellTheme();
      return { ...DEFAULT_PREFERENCES, appearance: legacyTheme };
    }
    const parsed = JSON.parse(raw) as Partial<DesignOsPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      appearance:
        parsed.appearance === 'light' || parsed.appearance === 'dark' || parsed.appearance === 'system'
          ? parsed.appearance
          : DEFAULT_PREFERENCES.appearance,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: DesignOsPreferences): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    if (prefs.appearance === 'light' || prefs.appearance === 'dark') {
      saveShellTheme(prefs.appearance);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save preferences to local storage.',
    };
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    // ignore
  }
  return [];
}

export function saveFavorites(ids: string[]): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(new Set(ids))));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save favorites to local storage.',
    };
  }
}

export function resetToSeedProjects(): Project[] {
  const seeds = createSeedProjects();
  saveProjects(seeds);
  return seeds;
}

export function estimateStorageUsageBytes(): { totalBytes: number; available: boolean } {
  try {
    const keys = [PROJECTS_KEY, THEME_KEY, PREFS_KEY, FAVORITES_KEY];
    let totalBytes = 0;
    for (const key of keys) {
      const val = window.localStorage.getItem(key);
      if (val) totalBytes += (key.length + val.length) * 2;
    }
    return { totalBytes: totalBytes + estimateWorkspaceStorageBytes(), available: true };
  } catch {
    return { totalBytes: 0, available: false };
  }
}

export interface DesignOsBackupPayload {
  schema: 'design-os-backup-v1';
  exportedAt: string;
  projects: Project[];
  preferences: DesignOsPreferences;
  favorites: string[];
  workspace?: WorkspaceStoreState;
}

export function buildBackupJson(
  projects: Project[],
  preferences: DesignOsPreferences,
  favorites: string[],
  workspace?: WorkspaceStoreState
): string {
  const payload: DesignOsBackupPayload = {
    schema: 'design-os-backup-v1',
    exportedAt: new Date().toISOString(),
    projects,
    preferences,
    favorites,
    ...(workspace ? { workspace } : {}),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(raw: string):
  | { ok: true; data: DesignOsBackupPayload }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<DesignOsBackupPayload>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid backup file: expected a JSON object.' };
    }
    if (!Array.isArray(parsed.projects)) {
      return { ok: false, error: 'Invalid backup file: missing projects array.' };
    }
    return {
      ok: true,
      data: {
        schema: 'design-os-backup-v1',
        exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
        projects: parsed.projects as Project[],
        preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences ?? {}) },
        favorites: Array.isArray(parsed.favorites)
          ? parsed.favorites.filter((x): x is string => typeof x === 'string')
          : [],
        workspace:
          parsed.workspace && typeof parsed.workspace === 'object'
            ? (parsed.workspace as WorkspaceStoreState)
            : undefined,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse backup JSON.',
    };
  }
}
