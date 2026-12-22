import React, { useRef, useState } from 'react';
import { extractPaletteFromImage } from '../engine/brandUtils';
import type { IntakeSourceType, LibraryIntakeDraft } from '../engine/libraryIntake';
import { LIBRARY_FAMILIES, type LibraryFamily } from '../types/designOs';
import { AppIcon } from './ui/AppIcon';

interface LibraryIntakeModalProps {
  open: boolean;
  onClose: () => void;
  onSaveDraft: (draft: LibraryIntakeDraft) => void;
}

export const LibraryIntakeModal: React.FC<LibraryIntakeModalProps> = ({
  open,
  onClose,
  onSaveDraft,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [sourceType, setSourceType] = useState<IntakeSourceType>('screenshot');
  const [title, setTitle] = useState('');
  const [family, setFamily] = useState<LibraryFamily>('Cards');
  const [platforms, setPlatforms] = useState<('web' | 'mobile')[]>(['web']);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [specPrompt, setSpecPrompt] = useState('');
  const [screenshotPreviewUrl, setScreenshotPreviewUrl] = useState<string | undefined>(undefined);
  const [extractedSwatches, setExtractedSwatches] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const togglePlatform = (p: 'web' | 'mobile') => {
    setPlatforms((prev) => {
      const next = prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p];
      return next.length ? next : [p];
    });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Upload a PNG, JPG, or WEBP reference screenshot.');
      return;
    }
    try {
      const res = await extractPaletteFromImage(file);
      setScreenshotPreviewUrl(res.imageDataUrl);
      setExtractedSwatches(res.swatches.map((s) => s.hex));
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 40));
      }
    } catch {
      setError('Could not read reference screenshot.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Provide a concise component or pattern title.');
      return;
    }
    onSaveDraft({
      id: `intake-${Date.now()}`,
      sourceType,
      title: title.trim(),
      family,
      platforms,
      referenceUrl: referenceUrl.trim() || undefined,
      notes: notes.trim(),
      specPrompt: specPrompt.trim() || undefined,
      screenshotPreviewUrl,
      extractedSwatches: extractedSwatches.length ? extractedSwatches : undefined,
      status: 'draft',
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setReferenceUrl('');
    setNotes('');
    setSpecPrompt('');
    setScreenshotPreviewUrl(undefined);
    setExtractedSwatches([]);
    setError(null);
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
        aria-label="Add design reference"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--shell-text)]">Add Design</h3>
            <p className="text-[11px] text-[var(--shell-text-muted)]">
              Save a design reference from a screenshot, link, or specification for future library updates.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="shell-focus w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="close" size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs max-h-[78vh] overflow-y-auto">
          <div className="inline-flex w-full p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
            {([
              { id: 'screenshot', label: 'Screenshot', icon: 'add_photo_alternate' },
              { id: 'reference-link', label: 'Reference Link', icon: 'link' },
              { id: 'ai-assisted', label: 'AI Spec', icon: 'auto_awesome' },
            ] as { id: IntakeSourceType; label: string; icon: string }[]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceType(opt.id)}
                className={`shell-focus flex-1 py-1.5 rounded-md inline-flex items-center justify-center gap-1.5 font-medium cursor-pointer ${
                  sourceType === opt.id
                    ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                    : 'text-[var(--shell-text-muted)]'
                }`}
              >
                <AppIcon name={opt.icon} size={16} />
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="intake-title" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Title *
              </label>
              <input
                id="intake-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Multi-step Billing Card"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
            <div>
              <label htmlFor="intake-family" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Family
              </label>
              <select
                id="intake-family"
                value={family}
                onChange={(e) => setFamily(e.target.value as LibraryFamily)}
                className="shell-focus w-full h-9 px-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              >
                {LIBRARY_FAMILIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[var(--shell-text-secondary)] font-medium mr-1">Platforms:</span>
            {(['web', 'mobile'] as const).map((p) => {
              const active = platforms.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`shell-focus h-7 px-2.5 rounded-md border capitalize font-medium cursor-pointer ${
                    active
                      ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                      : 'border-[var(--shell-border)] text-[var(--shell-text-secondary)]'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          {sourceType === 'screenshot' && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="shell-focus w-full p-5 rounded-lg border border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)]/40 hover:bg-[var(--shell-surface-subtle)] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                {screenshotPreviewUrl ? (
                  <img src={screenshotPreviewUrl} alt="Reference preview" className="max-h-28 rounded object-contain" />
                ) : (
                  <>
                    <AppIcon name="upload" size={20} className="text-[var(--shell-text-muted)]" />
                    <span className="font-medium text-[var(--shell-text)]">Upload reference screenshot</span>
                    <span className="text-[11px] text-[var(--shell-text-muted)]">Processed locally · extracts palette swatches</span>
                  </>
                )}
              </button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFile} />
              {extractedSwatches.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[var(--shell-text-muted)]">Sampled:</span>
                  {extractedSwatches.map((hex) => (
                    <span key={hex} className="w-5 h-5 rounded border border-black/15" style={{ backgroundColor: hex }} title={hex} />
                  ))}
                </div>
              )}
            </div>
          )}

          {sourceType === 'reference-link' && (
            <div>
              <label htmlFor="intake-url" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Reference URL (Figma, GitHub, live product)
              </label>
              <input
                id="intake-url"
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://…"
                className="shell-focus w-full h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
              />
            </div>
          )}

          {sourceType === 'ai-assisted' && (
            <div>
              <label htmlFor="intake-spec" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
                Component specification prompt
              </label>
              <textarea
                id="intake-spec"
                rows={3}
                value={specPrompt}
                onChange={(e) => setSpecPrompt(e.target.value)}
                placeholder="Describe states, anatomy, props, keyboard rules, and target use case for future AI-assisted drafting…"
                className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] resize-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="intake-notes" className="block font-medium text-[var(--shell-text-secondary)] mb-1">
              Usage notes
            </label>
            <textarea
              id="intake-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Why this component belongs in the Master Library…"
              className="shell-focus w-full p-2.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] resize-none"
            />
          </div>

          {error && <p className="text-red-600 dark:text-red-400">{error}</p>}

          <div className="pt-2 flex justify-end gap-2 border-t border-[var(--shell-border)]">
            <button
              type="button"
              onClick={onClose}
              className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium cursor-pointer"
            >
              Save Design
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
