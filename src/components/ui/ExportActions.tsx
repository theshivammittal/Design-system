import React, { useState } from 'react';
import {
  buildPngFilename,
  copyElementPngToClipboard,
  downloadElementPng,
  type PngBackgroundMode,
} from '../../engine/pngExporterCompat';
import { AppIcon } from './AppIcon';

export interface ExportActionsProps {
  targetRef: React.RefObject<HTMLElement | null>;
  componentName: string;
  variant?: string;
  state?: string;
  theme?: string;
  background?: PngBackgroundMode;
  padding?: number;
  className?: string;
  onFeedback?: (type: 'success' | 'error', message: string) => void;
  /** Render compact icon-only controls (default per spec) or labeled group export button */
  mode?: 'icon-pair' | 'group-button';
}

export const ExportActions: React.FC<ExportActionsProps> = ({
  targetRef,
  componentName,
  variant,
  state,
  theme,
  background = 'surface',
  padding = 16,
  className = '',
  onFeedback,
  mode = 'icon-pair',
}) => {
  const [busy, setBusy] = useState<'copy' | 'download' | null>(null);
  const [copied, setCopied] = useState(false);

  const filename = buildPngFilename({ component: componentName, variant, state, theme });

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (busy) return;
    setBusy('copy');
    const res = await copyElementPngToClipboard(targetRef.current, filename, {
      scale: 2,
      background,
      padding,
    });
    setBusy(null);
    if (res.ok) {
      setCopied(true);
      onFeedback?.('success', `Copied ${filename} (2x PNG)`);
      setTimeout(() => setCopied(false), 1800);
    } else {
      onFeedback?.('error', res.error ?? 'Copy failed. Try Download PNG.');
    }
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (busy) return;
    setBusy('download');
    const res = await downloadElementPng(targetRef.current, filename, {
      scale: 2,
      background,
      padding,
    });
    setBusy(null);
    if (res.ok) {
      onFeedback?.('success', `Downloaded ${filename}`);
    } else {
      onFeedback?.('error', res.error ?? 'Download failed.');
    }
  };

  if (mode === 'group-button') {
    return (
      <div
        data-export-ignore="true"
        className={`inline-flex items-center gap-1.5 ${className}`}
      >
        <button
          type="button"
          onClick={handleCopy}
          disabled={busy !== null}
          title="Copy group as 2× PNG"
          aria-label={`Copy ${componentName} group as PNG`}
          className="shell-focus h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          <AppIcon name={copied ? 'check' : busy === 'copy' ? 'progress_activity' : 'content_copy'} size={16} className={busy === 'copy' ? 'animate-spin' : ''} />
          {copied ? 'Copied' : 'Copy group PNG'}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={busy !== null}
          title="Download group as 2× PNG"
          aria-label={`Download ${componentName} group as PNG`}
          className="shell-focus h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          <AppIcon name={busy === 'download' ? 'progress_activity' : 'download'} size={16} className={busy === 'download' ? 'animate-spin' : ''} />
          Group PNG
        </button>
      </div>
    );
  }

  return (
    <div
      data-export-ignore="true"
      className={`inline-flex items-center gap-1 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)]/95 p-0.5 shadow-sm backdrop-blur-sm ${className}`}
    >
      <button
        type="button"
        onClick={handleCopy}
        disabled={busy !== null}
        title={copied ? 'Copied PNG' : 'Copy as PNG'}
        aria-label={`Copy ${componentName} as PNG`}
        className="shell-focus w-7 h-7 inline-flex items-center justify-center rounded text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] disabled:opacity-50 transition-colors"
      >
        <AppIcon
          name={copied ? 'check' : busy === 'copy' ? 'progress_activity' : 'content_copy'}
          size={16}
          className={busy === 'copy' ? 'animate-spin' : ''}
        />
      </button>
      <button
        type="button"
        onClick={handleDownload}
        disabled={busy !== null}
        title="Download PNG"
        aria-label={`Download ${componentName} as PNG`}
        className="shell-focus w-7 h-7 inline-flex items-center justify-center rounded text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] disabled:opacity-50 transition-colors"
      >
        <AppIcon
          name={busy === 'download' ? 'progress_activity' : 'download'}
          size={16}
          className={busy === 'download' ? 'animate-spin' : ''}
        />
      </button>
    </div>
  );
};
