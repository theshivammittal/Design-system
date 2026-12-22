import type {
  ActivityAction,
  ActivityLogEntry,
  Phase3EntityType,
  VisibilityLevel,
  WorkspaceStoreState,
} from '../types/phase3';
import { applyCollection01SeedIdempotent } from './workspaceSeed';

const WORKSPACE_STORE_KEY = 'design_os_workspace_v1';

export function createEmptyWorkspaceStore(): WorkspaceStoreState {
  return {
    schemaVersion: 2,
    importedCollectionIds: [],
    tools: [],
    skills: [],
    workflows: [],
    applications: [],
    knowledge: [],
    resources: [],
    projects: [],
    attachments: [],
    importHistory: [],
    activityLog: [],
  };
}

/** Additive schema migration: preserves all existing Phase 3 user data and IDs */
export function migrateWorkspaceState(raw: Partial<WorkspaceStoreState>): WorkspaceStoreState {
  return {
    schemaVersion: 2,
    importedCollectionIds: Array.isArray(raw.importedCollectionIds)
      ? raw.importedCollectionIds
      : [],
    tools: Array.isArray(raw.tools) ? raw.tools : [],
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    workflows: Array.isArray(raw.workflows) ? raw.workflows : [],
    applications: Array.isArray(raw.applications) ? raw.applications : [],
    knowledge: Array.isArray(raw.knowledge) ? raw.knowledge : [],
    resources: Array.isArray(raw.resources) ? raw.resources : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    importHistory: Array.isArray(raw.importHistory) ? raw.importHistory : [],
    previousSnapshot: typeof raw.previousSnapshot === 'string' ? raw.previousSnapshot : undefined,
    activityLog: Array.isArray(raw.activityLog) ? raw.activityLog : [],
  };
}

export function loadWorkspaceStore(): WorkspaceStoreState {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORE_KEY);
    let base: WorkspaceStoreState;
    if (!raw) {
      base = createEmptyWorkspaceStore();
    } else {
      const parsed = JSON.parse(raw) as Partial<WorkspaceStoreState>;
      base = migrateWorkspaceState(parsed);
    }

    const seeded = applyCollection01SeedIdempotent(base);
    if (seeded.changed || !raw) {
      saveWorkspaceStore(seeded.next);
    }
    return seeded.next;
  } catch {
    return applyCollection01SeedIdempotent(createEmptyWorkspaceStore()).next;
  }
}

export function saveWorkspaceStore(state: WorkspaceStoreState): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(WORKSPACE_STORE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Local storage unavailable or full. Changes remain in memory for this session.',
    };
  }
}

export function estimateWorkspaceStorageBytes(): number {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORE_KEY);
    if (!raw) return 0;
    return (WORKSPACE_STORE_KEY.length + raw.length) * 2;
  } catch {
    return 0;
  }
}

export function makeActivityEntry(params: {
  entityType: Phase3EntityType | 'import' | 'backup';
  entityId: string;
  entityTitle: string;
  action: ActivityAction;
  description: string;
  visibility: VisibilityLevel;
  batchId?: string;
  batchReport?: ActivityLogEntry['batchReport'];
}): ActivityLogEntry {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...params,
  };
}

export function slugifyText(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

export function isValidOptionalUrl(raw: string | undefined): boolean {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  return isValidOptionalUrl(raw);
}

/**
 * Canonical URL deduplication key.
 * Keeps meaningful query parameters (e.g., node-id, source) and drops volatile tracking/hash fragments.
 */
export function normalizeCanonicalUrl(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return raw.trim();
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '') || '/';
    const keptParams = new URLSearchParams();
    const dropKeys = new Set(['pvs', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']);
    const entries = Array.from(parsed.searchParams.entries())
      .filter(([k]) => !dropKeys.has(k.toLowerCase()))
      .sort(([a], [b]) => a.localeCompare(b));
    for (const [k, v] of entries) {
      keptParams.append(k, v);
    }
    const qs = keptParams.toString();
    return `${parsed.protocol}//${host}${path}${qs ? `?${qs}` : ''}`;
  } catch {
    return raw.trim();
  }
}
