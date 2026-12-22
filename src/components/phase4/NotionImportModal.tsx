import React, { useRef, useState } from 'react';
import {
  applyPhase4Import,
  parsePhase4MarkdownBundle,
  PHASE_4_BUNDLE_URL,
  previewPhase4Import,
  rollbackLastImport,
  type Phase4ImportPreview,
} from '../../engine/notionBundleImporter';
import type { ImportBatchReport, WorkspaceStoreState } from '../../types/phase3';
import { AppIcon } from '../ui/AppIcon';

export const NotionImportModal: React.FC<{
  open: boolean;
  workspace: WorkspaceStoreState;
  onClose: () => void;
  onApply: (next: WorkspaceStoreState, report?: ImportBatchReport) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ open, workspace, onClose, onApply, onToast }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<Phase4ImportPreview | null>(null);
  const [report, setReport] = useState<ImportBatchReport | null>(null);
  const [includeProjects, setIncludeProjects] = useState(true);
  const [includeApps, setIncludeApps] = useState(true);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const loadFromText = (text: string) => {
    try {
      const parsed = parsePhase4MarkdownBundle(text);
      if (parsed.pages.length === 0) {
        setError('No Notion source page blocks (`## Source page — ...` + `~~~~notion-markdown`) found.');
        return;
      }
      setError(null);
      setReport(null);
      setPreview(previewPhase4Import(workspace, parsed, includeProjects, includeApps));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse markdown bundle.');
    }
  };

  const handleLoadAttachedBundle = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(PHASE_4_BUNDLE_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      loadFromText(text);
    } catch {
      setError('Could not load the attached Phase 4 document. Upload the .md file directly instead.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoading(true);
    try {
      const text = await file.text();
      loadFromText(text);
    } catch {
      setError('Failed to read selected file.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!preview) return;
    const result = applyPhase4Import(workspace, preview.bundle, {
      includeSeedProjects: includeProjects,
      includeOptionalApps: includeApps,
    });
    onApply(result.next, result.report);
    setReport(result.report);
    setPreview(null);
    onToast(
      'success',
      `Imported ${result.report.sourcePagesAdded} new and ${result.report.sourcePagesUpdated} updated Notion pages (${result.report.attachmentsImported} attachments).`
    );
  };

  const handleRollback = () => {
    const restored = rollbackLastImport(workspace);
    if (!restored) {
      onToast('error', 'No rollback snapshot available.');
      return;
    }
    onApply(restored);
    onToast('info', 'Rolled back latest import batch.');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Import Notion knowledge bundle"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">
              Import Knowledge Bundle
            </h2>
            <p className="text-[11px] text-[var(--shell-text-muted)]">
              Upserts by stable Notion page ID, deduplicates URLs, keeps owner notes safe, and defaults all records private.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="shell-focus w-8 h-8 rounded inline-flex items-center justify-center cursor-pointer">
            <AppIcon name="close" size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleLoadAttachedBundle}
              className="shell-focus h-9 px-3.5 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <AppIcon name="auto_awesome" size={16} />
              {loading ? 'Reading…' : 'Preview Phase 4 source bundle'}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <AppIcon name="upload_file" size={16} />
              Upload .md export
            </button>
            <input ref={fileRef} type="file" accept=".md,.txt,text/markdown" className="hidden" onChange={handleUploadFile} />
            {workspace.previousSnapshot && (
              <button
                type="button"
                onClick={handleRollback}
                className="shell-focus h-9 px-3 rounded-md border border-red-500/40 text-red-700 dark:text-red-400 font-medium inline-flex items-center gap-1.5 cursor-pointer ml-auto"
              >
                <AppIcon name="undo" size={16} />
                Rollback last import
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--shell-text-secondary)]">
              <input
                type="checkbox"
                checked={includeProjects}
                onChange={(e) => {
                  setIncludeProjects(e.target.checked);
                  if (preview) {
                    setPreview(previewPhase4Import(workspace, preview.bundle, e.target.checked, includeApps));
                  }
                }}
              />
              Include 3 private draft Projects
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--shell-text-secondary)]">
              <input
                type="checkbox"
                checked={includeApps}
                onChange={(e) => {
                  setIncludeApps(e.target.checked);
                  if (preview) {
                    setPreview(previewPhase4Import(workspace, preview.bundle, includeProjects, e.target.checked));
                  }
                }}
              />
              Include 2 AI Studio prototypes (Design OS & UnitCart)
            </label>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {preview && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50">
                  <p className="font-mono-tabular text-base font-semibold text-[var(--shell-text)]">{preview.counts.pages}</p>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">Notion pages</p>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50">
                  <p className="font-mono-tabular text-base font-semibold text-[var(--shell-text)]">{preview.counts.attachments}</p>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">Attachments</p>
                </div>
                <div className="p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10">
                  <p className="font-mono-tabular text-base font-semibold text-emerald-700 dark:text-emerald-300">{preview.counts.new}</p>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">New records</p>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50">
                  <p className="font-mono-tabular text-base font-semibold text-[var(--shell-text)]">
                    {preview.counts.update + preview.counts.conflict}
                  </p>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">Updates / conflicts</p>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--shell-border)] max-h-60 overflow-y-auto divide-y divide-[var(--shell-border)]">
                {preview.items.map((item) => (
                  <div key={`${item.entityType}-${item.id}`} className="px-3 py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--shell-text)] truncate">{item.title}</p>
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                        {item.entityType} · {item.detail}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium shrink-0 border ${
                        item.classification === 'new'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : item.classification === 'conflict'
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          : 'border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-muted)]'
                      }`}
                    >
                      {item.classification}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {report && (
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-2 text-[var(--shell-text)]">
              <p className="font-semibold">Import complete</p>
              <p className="text-[11px]">
                {report.sourcePagesTotal} source pages checked ({report.sourcePagesAdded} added, {report.sourcePagesUpdated} updated, {report.sourcePagesSkipped} unchanged) · {report.attachmentsImported} attachments imported · {report.resourcesAdded} resources added ({report.resourcesLinked} existing links merged) · {report.projectsAdded} draft projects · {report.appsAdded} prototypes.
              </p>
              {report.externalTargetsNotFetched.length > 0 && (
                <p className="text-[11px] text-[var(--shell-text-muted)]">
                  Note: {report.externalTargetsNotFetched.length} external linked URLs were recorded as references and were not fetched.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--shell-border)] flex justify-end gap-2 shrink-0">
          <button type="button" onClick={onClose} className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text-secondary)] cursor-pointer">
            Close
          </button>
          {preview && (
            <button type="button" onClick={handleConfirm} className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium cursor-pointer">
              Confirm import
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
