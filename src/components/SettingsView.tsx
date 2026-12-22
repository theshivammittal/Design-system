import React, { useRef, useState } from 'react';
import {
  buildBackupJson,
  estimateStorageUsageBytes,
  parseBackupJson,
  type DesignOsBackupPayload,
} from '../engine/storage';
import {
  ACCENT_PRESETS,
  type AccentPresetId,
  type AppearanceMode,
  type DesignOsPreferences,
  type OsDensity,
  type PngBackgroundMode,
} from '../types/designOs';
import type { WorkspaceStoreState } from '../types/phase3';
import type { Project } from '../types/system';
import { AppIcon } from './ui/AppIcon';
import { ConfirmDialog, PageHeader, StatusNotice } from './ui/Primitives';

interface SettingsViewProps {
  preferences: DesignOsPreferences;
  projects: Project[];
  favorites: string[];
  workspace?: WorkspaceStoreState;
  authEmail?: string;
  onSignOut?: () => void;
  onUpdatePreferences: (patch: Partial<DesignOsPreferences>) => void;
  onImportBackup: (payload: DesignOsBackupPayload) => void;
  onOpenImportModal?: () => void;
  onResetSamples: () => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  projects,
  favorites,
  workspace,
  authEmail,
  onSignOut,
  onUpdatePreferences,
  onImportBackup,
  onOpenImportModal,
  onResetSamples,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const avatarRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const storage = estimateStorageUsageBytes();

  const ownerInitials =
    preferences.ownerName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'SM';

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('error', 'Please choose a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onToast('error', 'Profile photo must be under 4 MB.');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read failed'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('decode failed'));
          img.onload = () => {
            const max = 256;
            const canvas = document.createElement('canvas');
            canvas.width = max;
            canvas.height = max;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(String(reader.result));
            const size = Math.min(img.width, img.height);
            const sx = (img.width - size) / 2;
            const sy = (img.height - size) / 2;
            ctx.drawImage(img, sx, sy, size, size, 0, 0, max, max);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      onUpdatePreferences({ ownerAvatarDataUrl: dataUrl });
      onToast('success', 'Updated profile photo.');
    } catch {
      onToast('error', 'Could not process the selected image.');
    }
  };

  const handleExportBackup = () => {
    const json = buildBackupJson(projects, preferences, favorites, workspace);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('success', 'Downloaded Design OS JSON backup.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      if (!parsed.ok) {
        onToast('error', parsed.error);
        return;
      }
      onImportBackup(parsed.data);
      onToast('success', `Restored ${parsed.data.projects.length} project(s) from backup.`);
    } catch {
      onToast('error', 'Failed to read backup file.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure appearance, accent token, layout preferences, profile, PNG export defaults, and local data backup."
      />

      <StatusNotice tone="warning" title="Storage status · Google Sign-In active · Local workspace data">
        Sign-in and your account profile are managed with Firebase Authentication and owner-scoped Firestore rules. Workspace content—including projects, design systems, knowledge entries, preferences, profile photo, and favorites—is still stored only in this browser via localStorage. Export a JSON backup before clearing browser storage.
      </StatusNotice>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Appearance & Accent */}
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-5">
          <div className="pb-3 border-b border-[var(--shell-border)]">
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Appearance</h2>
            <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
              Persisted locally across reloads.
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--shell-text-secondary)]">Theme Mode</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'light', label: 'Light', icon: 'light_mode' },
                { id: 'dark', label: 'Dark', icon: 'dark_mode' },
                { id: 'system', label: 'System', icon: 'devices' },
              ] as { id: AppearanceMode; label: string; icon: string }[]).map((opt) => {
                const active = preferences.appearance === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdatePreferences({ appearance: opt.id })}
                    className={`shell-focus h-10 rounded-lg border inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                        : 'border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]'
                    }`}
                  >
                    <AppIcon name={opt.icon} size={16} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--shell-text-secondary)]">
              Accent Token
            </span>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PRESETS.map((preset) => {
                const active = preferences.accent === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdatePreferences({ accent: preset.id as AccentPresetId })}
                    className={`shell-focus h-9 px-3 rounded-lg border inline-flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--shell-text)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text)]'
                        : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--shell-text-secondary)]">UI Density</span>
              <div className="inline-flex w-full p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs">
                {(['comfortable', 'compact'] as OsDensity[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdatePreferences({ density: d })}
                    className={`shell-focus flex-1 py-1.5 rounded-md capitalize font-medium cursor-pointer ${
                      preferences.density === d
                        ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                        : 'text-[var(--shell-text-muted)]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--shell-text-secondary)]">PNG Export BG</span>
              <div className="inline-flex w-full p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs">
                {(['surface', 'transparent'] as PngBackgroundMode[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => onUpdatePreferences({ pngBackground: bg })}
                    className={`shell-focus flex-1 py-1.5 rounded-md capitalize font-medium cursor-pointer ${
                      preferences.pngBackground === bg
                        ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                        : 'text-[var(--shell-text-muted)]'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 pt-2 text-xs cursor-pointer">
            <span className="text-[var(--shell-text-secondary)]">Collapse desktop sidebar by default</span>
            <input
              type="checkbox"
              checked={preferences.sidebarCollapsed}
              onChange={(e) => onUpdatePreferences({ sidebarCollapsed: e.target.checked })}
              className="w-4 h-4 accent-neutral-900 dark:accent-neutral-100"
            />
          </label>
        </section>

        {/* Profile & Storage */}
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-5">
          <div className="pb-3 border-b border-[var(--shell-border)] flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Profile & Local Storage</h2>
              <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
                {authEmail
                  ? `Signed in with Google as ${authEmail}.`
                  : 'Local profile preferences stored in this browser.'}
              </p>
            </div>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="shell-focus h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] shrink-0 cursor-pointer"
              >
                <AppIcon name="logout" size={16} />
                Sign out
              </button>
            )}
          </div>

          {/* Profile photo upload/remove */}
          <div className="flex items-center gap-3.5">
            {preferences.ownerAvatarDataUrl ? (
              <img
                src={preferences.ownerAvatarDataUrl}
                alt={preferences.ownerName}
                className="w-12 h-12 rounded-full object-cover border border-[var(--shell-border-strong)] shrink-0"
              />
            ) : (
              <span className="w-12 h-12 rounded-full bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-sm font-semibold inline-flex items-center justify-center shrink-0">
                {ownerInitials}
              </span>
            )}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => avatarRef.current?.click()}
                  className="shell-focus h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                >
                  <AppIcon name="upload" size={16} />
                  {preferences.ownerAvatarDataUrl ? 'Change photo' : 'Upload photo'}
                </button>
                {preferences.ownerAvatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePreferences({ ownerAvatarDataUrl: undefined });
                      onToast('info', 'Removed profile photo.');
                    }}
                    className="shell-focus h-8 px-2.5 text-xs text-[var(--shell-text-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              <p className="text-[11px] text-[var(--shell-text-muted)]">
                Square-cropped locally (max 256×256) and stored in browser localStorage.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="os-owner-name" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                Display name
              </label>
              <input
                id="os-owner-name"
                type="text"
                value={preferences.ownerName}
                onChange={(e) => onUpdatePreferences({ ownerName: e.target.value })}
                className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
            <div>
              <label htmlFor="os-owner-role" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                Role label
              </label>
              <input
                id="os-owner-role"
                type="text"
                value={preferences.ownerRole}
                onChange={(e) => onUpdatePreferences({ ownerRole: e.target.value })}
                className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
          </div>

          <StatusNotice tone={storage.available ? 'info' : 'warning'} title="Storage status">
            {storage.available
              ? `Browser localStorage active · ${formatBytes(storage.totalBytes)} used across ${projects.length} design system(s), ${workspace?.projects.length ?? 0} project(s), ${workspace?.knowledge.length ?? 0} knowledge page(s), ${workspace?.resources.length ?? 0} resource(s), ${workspace?.attachments.length ?? 0} attachment(s), and ${favorites.length} favorite(s). Not cloud-synced.`
              : 'localStorage is unavailable in this browser context. Changes are kept in memory only.'}
          </StatusNotice>

          <div className="space-y-2.5 pt-1">
            <span className="block text-xs font-medium text-[var(--shell-text-secondary)]">
              Backup & Restore
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="download" size={16} />
                Export JSON backup
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="upload" size={16} />
                Import backup
              </button>
              {onOpenImportModal && (
                <button
                  type="button"
                  onClick={onOpenImportModal}
                  className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                >
                  <AppIcon name="upload_file" size={16} />
                  Import Knowledge Bundle
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div className="text-xs text-[var(--shell-text-muted)]">
              Reset Generator projects back to initial sample records.
            </div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="shell-focus h-8 px-3 text-xs font-medium rounded-md border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 cursor-pointer"
            >
              Restore samples
            </button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Restore sample Generator projects?"
        description="This replaces your current Generator projects in local storage with the three initial sample projects. Export a JSON backup first if you want to keep your edits."
        confirmLabel="Restore samples"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetSamples();
          setConfirmReset(false);
          onToast('info', 'Restored sample Generator projects.');
        }}
      />
    </div>
  );
};
