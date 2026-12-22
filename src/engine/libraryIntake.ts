import type { LibraryFamily } from '../types/designOs';

export type IntakeSourceType = 'screenshot' | 'reference-link' | 'ai-assisted';

export interface LibraryIntakeDraft {
  id: string;
  sourceType: IntakeSourceType;
  title: string;
  family: LibraryFamily;
  platforms: ('web' | 'mobile')[];
  referenceUrl?: string;
  notes: string;
  extractedSwatches?: string[];
  screenshotPreviewUrl?: string;
  specPrompt?: string;
  status: 'draft' | 'queued';
  createdAt: string;
}

const INTAKE_KEY = 'design_os_library_intake_v1';

export function loadIntakeDrafts(): LibraryIntakeDraft[] {
  try {
    const raw = window.localStorage.getItem(INTAKE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveIntakeDrafts(drafts: LibraryIntakeDraft[]): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(INTAKE_KEY, JSON.stringify(drafts));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Local storage is full. Remove old screenshot previews or export a backup.',
    };
  }
}
