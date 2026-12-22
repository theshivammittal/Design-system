import React from 'react';
import type {
  ApplicationDevStatus,
  EvidenceStatus,
  RecordStatus,
  ResourceEntity,
  VisibilityLevel,
} from '../../types/phase3';
import { isSafeExternalUrl } from '../../engine/workspaceStore';
import { AppIcon } from '../ui/AppIcon';

export const VISIBILITY_LABELS: Record<VisibilityLevel, string> = {
  private: 'Private draft',
  employer: 'Employer review',
  public: 'Public-safe',
};

export const EVIDENCE_LABELS: Record<EvidenceStatus, string> = {
  'self-documented': 'Self-documented',
  'source-provided': 'Source provided',
  unverified: 'Unverified',
};

export const APP_DEV_STATUS_LABELS: Record<ApplicationDevStatus, string> = {
  draft: 'Draft',
  'in-development': 'In development',
  prototype: 'Prototype',
  live: 'Live (confirmed)',
  archived: 'Archived',
};

export const RECORD_STATUS_LABELS: Record<RecordStatus, string> = {
  draft: 'Draft',
  active: 'Approved',
  archived: 'Archived',
};

export const VisibilityBadge: React.FC<{ visibility: VisibilityLevel }> = ({ visibility }) => (
  <span
    title="Metadata classification only. Backend authorization is not active in local demo mode."
    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)] whitespace-nowrap"
  >
    <AppIcon name={visibility === 'private' ? 'lock' : visibility === 'employer' ? 'visibility' : 'public'} size={16} />
    {VISIBILITY_LABELS[visibility]}
  </span>
);

export const EvidenceBadge: React.FC<{ status: EvidenceStatus }> = ({ status }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] whitespace-nowrap">
    <AppIcon name={status === 'source-provided' ? 'description' : 'edit_note'} size={16} />
    {EVIDENCE_LABELS[status]}
  </span>
);

export const RecordStatusBadge: React.FC<{ status: RecordStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap ${
      status === 'active'
        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
        : status === 'archived'
        ? 'border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-muted)]'
        : 'border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]'
    }`}
  >
    {RECORD_STATUS_LABELS[status]}
  </span>
);

export const BrandMonogram: React.FC<{ name: string }> = ({ name }) => {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'T';
  return (
    <span
      aria-hidden="true"
      className="w-8 h-8 rounded-lg border border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text)] inline-flex items-center justify-center text-xs font-semibold shrink-0"
    >
      {letters}
    </span>
  );
};

export const SourceListCard: React.FC<{
  sources: ResourceEntity[];
  onOpenResource?: (id: string) => void;
}> = ({ sources, onOpenResource }) => {
  if (sources.length === 0) return null;
  return (
    <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
      <h2 className="text-xs font-semibold text-[var(--shell-text)]">Sources & Provenance</h2>
      <ul className="divide-y divide-[var(--shell-border)]">
        {sources.map((src) => (
          <li key={src.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs">
            <div className="min-w-0 space-y-0.5">
              {onOpenResource ? (
                <button
                  type="button"
                  onClick={() => onOpenResource(src.id)}
                  className="shell-focus font-medium text-[var(--shell-text)] hover:underline underline-offset-2 text-left cursor-pointer"
                >
                  {src.title}
                </button>
              ) : (
                <p className="font-medium text-[var(--shell-text)]">{src.title}</p>
              )}
              <p className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">
                {src.documentName ? `${src.documentName} · ` : ''}
                {src.sourceDate ? `Source date: ${src.sourceDate}` : 'No source date'}
              </p>
              <p className="text-[11px] text-[var(--shell-text-secondary)]">{src.accessNote}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <EvidenceBadge status={src.evidenceStatus} />
              {src.url && isSafeExternalUrl(src.url) && (
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] text-[11px] font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1"
                >
                  Open
                  <AppIcon name="open_in_new" size={16} />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const ViewModeToggle: React.FC<{
  mode: 'grid' | 'list';
  onChange: (mode: 'grid' | 'list') => void;
}> = ({ mode, onChange }) => (
  <div
    role="group"
    aria-label="View mode"
    className="inline-flex p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] shrink-0"
  >
    <button
      type="button"
      onClick={() => onChange('grid')}
      aria-pressed={mode === 'grid'}
      aria-label="Grid view"
      title="Grid view"
      className={`shell-focus h-7 w-7 inline-flex items-center justify-center rounded-md cursor-pointer transition-colors ${
        mode === 'grid'
          ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
          : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
      }`}
    >
      <AppIcon name="grid_view" size={16} />
    </button>
    <button
      type="button"
      onClick={() => onChange('list')}
      aria-pressed={mode === 'list'}
      aria-label="List view"
      title="List view"
      className={`shell-focus h-7 w-7 inline-flex items-center justify-center rounded-md cursor-pointer transition-colors ${
        mode === 'list'
          ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
          : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
      }`}
    >
      <AppIcon name="view_list" size={16} />
    </button>
  </div>
);

export const TagRow: React.FC<{ tags: string[]; limit?: number }> = ({ tags, limit = 4 }) => {
  if (tags.length === 0) return null;
  const shown = tags.slice(0, limit);
  const rest = tags.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((tag) => (
        <span
          key={tag}
          className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[var(--shell-text-secondary)]"
        >
          {tag}
        </span>
      ))}
      {rest > 0 && (
        <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular text-[var(--shell-text-muted)]">
          +{rest}
        </span>
      )}
    </div>
  );
};

export function copyStableLink(path: string, label: string, onToast: (tone: 'success' | 'error' | 'info', text: string) => void) {
  const url = `${window.location.origin}${path}`;
  navigator.clipboard?.writeText(url).then(
    () => onToast('success', `Copied link to ${label} (local workspace route)`),
    () => onToast('error', 'Clipboard unavailable.')
  );
}
