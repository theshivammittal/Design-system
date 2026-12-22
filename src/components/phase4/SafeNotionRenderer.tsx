import React, { useMemo, useRef, useState } from 'react';
import { isSafeExternalUrl } from '../../engine/workspaceStore';
import type { KnowledgeBridgeEntity, WorkspaceAttachment } from '../../types/phase3';
import { AppIcon } from '../ui/AppIcon';
import { ExportActions } from '../ui/ExportActions';

/* =========================================================================
   Static Architecture Diagram Renderer (NEVER executes source HTML/scripts)
   ========================================================================= */
export const StaticArchitectureDiagram: React.FC<{
  attachment: WorkspaceAttachment;
  resolvedTheme: 'light' | 'dark';
  pngBackground: 'surface' | 'transparent';
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ attachment, resolvedTheme, pngBackground, onToast }) => {
  const diagramRef = useRef<HTMLDivElement | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  return (
    <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--shell-text)]">
            {attachment.architectureTitle || attachment.name}
          </p>
          <p className="text-[11px] text-[var(--shell-text-muted)]">
            Static diagram rendered safely from HTML source (scripts never executed)
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRaw((v) => !v)}
            className="shell-focus h-8 px-2.5 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
          >
            {showRaw ? 'View diagram' : 'View HTML source'}
          </button>
          <ExportActions
            targetRef={diagramRef}
            componentName="universal-design-system-architecture"
            theme={resolvedTheme}
            background={pngBackground}
            onFeedback={onToast}
          />
        </div>
      </div>

      {showRaw ? (
        <pre className="p-4 text-[11px] font-mono-tabular overflow-x-auto bg-[var(--shell-surface-subtle)]/40 text-[var(--shell-text-secondary)] whitespace-pre-wrap break-all">
          {attachment.rawText || 'Source text unavailable.'}
        </pre>
      ) : (
        <div ref={diagramRef} className="p-5 bg-[var(--shell-surface)]">
          <div className="max-w-xl mx-auto space-y-2">
            {(attachment.architectureNodes ?? []).map((node, idx, arr) => (
              <React.Fragment key={`${node.num}-${node.title}`}>
                <div
                  className={`rounded-xl p-4 text-center ${
                    node.isEnd
                      ? 'border-2 border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface)]'
                      : 'border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/60'
                  }`}
                >
                  <p className="text-[13px] font-semibold text-[var(--shell-text)]">
                    {node.num && (
                      <span className="font-mono-tabular text-[var(--shell-text-muted)] mr-2">
                        {node.num}
                      </span>
                    )}
                    {node.title}
                  </p>
                  {node.detail && (
                    <p className="text-[11px] text-[var(--shell-text-secondary)] mt-1">
                      {node.detail}
                    </p>
                  )}
                </div>
                {idx < arr.length - 1 && (
                  <div className="flex justify-center text-[var(--shell-text-muted)]" aria-hidden="true">
                    <AppIcon name="arrow_downward" size={16} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

/* =========================================================================
   Interactive Playbook UX Pattern Demos (clearly labelled demos)
   ========================================================================= */
export const PlaybookPatternDemos: React.FC<{
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ onToast }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoQuery, setDemoQuery] = useState('');
  const [items, setItems] = useState(['Design Tokens', 'Component States', 'Keyboard Focus', 'Responsive Grids']);

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    setItems(next);
    onToast('info', `Moved “${next[target]}” to position ${target + 1}.`);
  };

  const filteredItems = items.filter((i) => i.toLowerCase().includes(demoQuery.trim().toLowerCase()));

  return (
    <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--shell-border)]">
        <div>
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">
            Interactive UX Pattern Demos
          </h2>
          <p className="text-[11px] text-[var(--shell-text-muted)]">
            Interactive demo — illustrative UX Playbook examples (not production user records).
          </p>
        </div>
        <span className="px-2 py-0.5 rounded text-[10px] font-medium border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text-secondary)]">
          Interactive demo
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* Confirmation Dialog demo */}
        <div className="p-4 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/30 space-y-2.5">
          <p className="font-semibold text-[var(--shell-text)]">01. Destructive Confirmation</p>
          <p className="text-[11px] text-[var(--shell-text-secondary)]">
            Uses specific action labels instead of generic Yes/No and supports Escape dismissal.
          </p>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="shell-focus h-8 px-3 rounded-md border border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10 font-medium cursor-pointer"
          >
            Preview delete confirmation
          </button>
          {dialogOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Demo confirmation dialog"
              className="mt-2 p-3 rounded-lg border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] space-y-2"
            >
              <p className="font-semibold text-[var(--shell-text)]">Delete sample item?</p>
              <p className="text-[11px] text-[var(--shell-text-secondary)]">
                This removes only the temporary demo record.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDialogOpen(false)} className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] text-[var(--shell-text-secondary)] cursor-pointer">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDialogOpen(false);
                    onToast('success', 'Demo confirmation verified — no real data deleted.');
                  }}
                  className="shell-focus h-7 px-2.5 rounded bg-red-600 text-white font-medium cursor-pointer"
                >
                  Delete sample
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Skeleton Loading demo */}
        <div className="p-4 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-[var(--shell-text)]">02. Skeleton Loader</p>
            <button
              type="button"
              onClick={() => setLoadingDemo((v) => !v)}
              className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] cursor-pointer"
            >
              {loadingDemo ? 'Show content' : 'Simulate loading'}
            </button>
          </div>
          {loadingDemo ? (
            <div className="space-y-2" aria-busy="true" aria-label="Loading preview">
              <div className="h-3.5 w-2/3 rounded bg-[var(--shell-border)] animate-pulse" />
              <div className="h-3 w-full rounded bg-[var(--shell-border)]/70 animate-pulse" />
              <div className="h-3 w-4/5 rounded bg-[var(--shell-border)]/70 animate-pulse" />
            </div>
          ) : (
            <div className="space-y-1 text-[11px] text-[var(--shell-text-secondary)]">
              <p className="font-medium text-[var(--shell-text)]">Content matches placeholder geometry</p>
              <p>Respects prefers-reduced-motion automatically via global CSS.</p>
            </div>
          )}
        </div>

        {/* Filter & Empty No-Results demo */}
        <div className="p-4 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/30 space-y-2.5">
          <p className="font-semibold text-[var(--shell-text)]">05 & 08. Search, Empty & Reset</p>
          <input
            type="search"
            value={demoQuery}
            onChange={(e) => setDemoQuery(e.target.value)}
            placeholder="Try typing zzz…"
            aria-label="Demo search filter"
            className="shell-focus w-full h-8 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
          />
          {filteredItems.length === 0 ? (
            <div className="p-2.5 rounded border border-dashed border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--shell-text-muted)]">No matching demo items.</span>
              <button type="button" onClick={() => setDemoQuery('')} className="shell-focus font-medium underline cursor-pointer">
                Reset filter
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {filteredItems.map((it) => (
                <span key={it} className="px-2 py-0.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px]">
                  {it}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Keyboard-accessible Reorder demo */}
        <div className="p-4 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/30 space-y-2.5">
          <p className="font-semibold text-[var(--shell-text)]">16. Accessible Reorder (WCAG 2.5.7)</p>
          <ul className="space-y-1.5">
            {items.map((it, idx) => (
              <li key={it} className="px-2.5 py-1.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px]">
                  <AppIcon name="drag_indicator" size={16} className="text-[var(--shell-text-muted)]" />
                  {it}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${it} up`}
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    className="shell-focus w-6 h-6 rounded border border-[var(--shell-border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <AppIcon name="expand_less" size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${it} down`}
                    disabled={idx === items.length - 1}
                    onClick={() => move(idx, 1)}
                    className="shell-focus w-6 h-6 rounded border border-[var(--shell-border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <AppIcon name="expand_more" size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

/* =========================================================================
   Safe Notion Markdown Renderer (ZERO dangerouslySetInnerHTML)
   ========================================================================= */
function renderInlineTokens(
  text: string,
  keyPrefix: string,
  onOpenKnowledge?: (pageId: string) => void
): React.ReactNode[] {
  // Replace Notion inline HTML entities/tags safely into React nodes
  const cleaned = text.replace(/<br\s*\/?>/gi, '\n');
  const pattern =
    /(<mention\s+url="[^"]+">[\s\S]*?<\/mention>|<b>[\s\S]*?<\/b>|<i>[\s\S]*?<\/i>|<code>[\s\S]*?<\/code>|<span[^>]*>[\s\S]*?<\/span>|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/gi;

  const parts = cleaned.split(pattern);
  const nodes: React.ReactNode[] = [];

  parts.forEach((part, idx) => {
    if (!part) return;
    const key = `${keyPrefix}-${idx}`;

    const mentionMatch = part.match(/^<mention\s+url="([^"]+)">([\s\S]*?)<\/mention>$/i);
    if (mentionMatch) {
      const url = mentionMatch[1].trim();
      const label = mentionMatch[2].replace(/<[^>]+>/g, '').trim();
      const notionId = url.match(/([0-9a-f]{32})/i)?.[1]?.toLowerCase();
      if (notionId && onOpenKnowledge) {
        nodes.push(
          <button
            key={key}
            type="button"
            onClick={() => onOpenKnowledge(`notion:${notionId}`)}
            className="shell-focus inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[var(--shell-text)] hover:underline cursor-pointer text-[11px] font-medium"
          >
            <AppIcon name="link" size={16} />
            {label || url}
          </button>
        );
      } else if (isSafeExternalUrl(url)) {
        nodes.push(
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--shell-text)] underline underline-offset-2"
          >
            {label || url}
          </a>
        );
      } else {
        nodes.push(<span key={key}>{label}</span>);
      }
      return;
    }

    const boldMatch = part.match(/^<b>([\s\S]*?)<\/b>$/i);
    if (boldMatch) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--shell-text)]">
          {renderInlineTokens(boldMatch[1], key, onOpenKnowledge)}
        </strong>
      );
      return;
    }

    const italicMatch = part.match(/^<i>([\s\S]*?)<\/i>$/i);
    if (italicMatch) {
      nodes.push(
        <em key={key} className="italic">
          {renderInlineTokens(italicMatch[1], key, onOpenKnowledge)}
        </em>
      );
      return;
    }

    const codeMatch = part.match(/^<code>([\s\S]*?)<\/code>$/i);
    if (codeMatch) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] font-mono-tabular text-[11px] text-[var(--shell-text)]"
        >
          {codeMatch[1]}
        </code>
      );
      return;
    }

    const spanMatch = part.match(/^<span[^>]*color="([^"]+)"[^>]*>([\s\S]*?)<\/span>$/i);
    if (spanMatch) {
      const color = spanMatch[1].toLowerCase();
      const toneClass =
        color === 'green'
          ? 'text-emerald-700 dark:text-emerald-300 font-medium'
          : color === 'red'
          ? 'text-red-700 dark:text-red-300 font-medium'
          : 'text-[var(--shell-text)]';
      nodes.push(
        <span key={key} className={toneClass}>
          {renderInlineTokens(spanMatch[2], key, onOpenKnowledge)}
        </span>
      );
      return;
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1].replace(/<[^>]+>/g, '');
      const url = linkMatch[2].trim();
      if (isSafeExternalUrl(url)) {
        nodes.push(
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--shell-text)] underline underline-offset-2 hover:opacity-80 break-all"
          >
            {label}
          </a>
        );
        return;
      }
      nodes.push(<span key={key}>{label}</span>);
      return;
    }

    // Handle line breaks cleanly
    const lines = part.replace(/\\\|/g, '|').split('\n');
    lines.forEach((line, lIdx) => {
      if (lIdx > 0) nodes.push(<br key={`${key}-br-${lIdx}`} />);
      if (line) nodes.push(<React.Fragment key={`${key}-t-${lIdx}`}>{line}</React.Fragment>);
    });
  });

  return nodes;
}

export interface RenderedSectionHeading {
  id: string;
  level: number;
  text: string;
}

export function extractMarkdownHeadings(markdown: string): RenderedSectionHeading[] {
  const headings: RenderedSectionHeading[] = [];
  const lines = markdown.split('\n');
  let inCode = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      const rawText = m[2].replace(/<[^>]+>/g, '').trim();
      headings.push({
        id: `sec-${rawText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
        level: m[1].length,
        text: rawText,
      });
    }
  }
  return headings;
}

export const SafeNotionRenderer: React.FC<{
  markdown: string;
  attachments: WorkspaceAttachment[];
  allKnowledge: KnowledgeBridgeEntity[];
  resolvedTheme: 'light' | 'dark';
  pngBackground: 'surface' | 'transparent';
  highlightQuery?: string;
  onOpenKnowledge: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  markdown,
  attachments,
  allKnowledge,
  resolvedTheme,
  pngBackground,
  highlightQuery,
  onOpenKnowledge,
  onToast,
}) => {
  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(
      () => onToast('success', `Copied ${label}.`),
      () => onToast('error', 'Clipboard unavailable.')
    );
  };

  const handleOpenBySourcePageId = (sourcePageId: string) => {
    const found = allKnowledge.find((k) => k.sourcePageId === sourcePageId);
    if (found) {
      onOpenKnowledge(found.id);
    } else {
      onToast('info', 'That Notion target was outside the imported collection.');
    }
  };

  const blocks = useMemo(() => {
    const lines = markdown.split('\n');
    const elements: React.ReactNode[] = [];
    let i = 0;

    const matchesSearch = (txt: string) => {
      const q = (highlightQuery ?? '').trim().toLowerCase();
      return q.length > 0 && txt.toLowerCase().includes(q);
    };

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed || trimmed === '<p />' || trimmed.startsWith('<table-of-contents')) {
        i++;
        continue;
      }

      // Skip standalone closing/opening wrapper tags like <p> or </p>
      if (trimmed === '<p>' || trimmed === '</p>') {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(trimmed)) {
        elements.push(<hr key={`hr-${i}`} className="border-[var(--shell-border)] my-4" />);
        i++;
        continue;
      }

      // Fenced code block
      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // consume closing fence
        const code = codeLines.join('\n');
        elements.push(
          <div
            key={`code-${i}`}
            className="rounded-xl border border-[var(--shell-border)] overflow-hidden bg-[var(--shell-surface-subtle)]/50"
          >
            <div className="px-3.5 py-2 border-b border-[var(--shell-border)] flex items-center justify-between text-[11px]">
              <span className="font-mono-tabular text-[var(--shell-text-muted)]">
                {lang || 'code'}
              </span>
              <button
                type="button"
                onClick={() => copyText(code, 'code snippet')}
                className="shell-focus h-7 px-2 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                <AppIcon name="content_copy" size={16} />
                Copy
              </button>
            </div>
            <pre className="p-3.5 text-xs font-mono-tabular overflow-x-auto text-[var(--shell-text)]">
              <code>{code}</code>
            </pre>
          </div>
        );
        continue;
      }

      // <callout>...</callout>
      if (trimmed.startsWith('<callout')) {
        const bodyLines: string[] = [];
        if (trimmed.includes('</callout>')) {
          const single = trimmed.replace(/^<callout[^>]*>/i, '').replace(/<\/callout>$/i, '');
          bodyLines.push(single);
          i++;
        } else {
          i++;
          while (i < lines.length && !lines[i].trim().startsWith('</callout>')) {
            bodyLines.push(lines[i]);
            i++;
          }
          i++;
        }
        const tone = trimmed.includes('yellow')
          ? 'border-amber-500/30 bg-amber-500/10'
          : trimmed.includes('blue')
          ? 'border-blue-500/30 bg-blue-500/10'
          : 'border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/60';
        elements.push(
          <div key={`call-${i}`} className={`p-3.5 rounded-lg border text-xs leading-relaxed ${tone}`}>
            {renderInlineTokens(bodyLines.join('\n'), `call-${i}`, handleOpenBySourcePageId)}
          </div>
        );
        continue;
      }

      // <toggle>Title</toggle>
      if (trimmed.startsWith('<toggle')) {
        const innerLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('</toggle>')) {
          innerLines.push(lines[i]);
          i++;
        }
        i++;
        elements.push(
          <p key={`tog-${i}`} className="text-xs font-semibold text-[var(--shell-text)] pt-2">
            {renderInlineTokens(innerLines.join(' '), `tog-${i}`, handleOpenBySourcePageId)}
          </p>
        );
        continue;
      }

      // <page url="...">Child Title</page>
      if (trimmed.startsWith('<page ')) {
        const fullBlock = [trimmed];
        while (i < lines.length && !lines[i].includes('</page>')) {
          i++;
          if (i < lines.length) fullBlock.push(lines[i].trim());
        }
        i++;
        const joined = fullBlock.join(' ');
        const urlMatch = joined.match(/url="([^"]+)"/i);
        const titleMatch = joined.match(/>([\s\S]*?)<\/page>/i);
        const childLabel = (titleMatch?.[1] ?? 'Linked page').replace(/<[^>]+>/g, '').trim();
        const pid = urlMatch?.[1]?.match(/([0-9a-f]{32})/i)?.[1]?.toLowerCase();
        const found = pid ? allKnowledge.find((k) => k.sourcePageId === `notion:${pid}`) : undefined;
        elements.push(
          <button
            key={`pg-${i}`}
            type="button"
            onClick={() => (found ? onOpenKnowledge(found.id) : onToast('info', 'Child page not found.'))}
            className="shell-focus w-full px-3.5 py-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 hover:border-[var(--shell-border-strong)] flex items-center justify-between gap-2 text-left text-xs cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-medium text-[var(--shell-text)] min-w-0">
              <AppIcon name="description" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
              <span className="truncate">{childLabel}</span>
            </span>
            <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
          </button>
        );
        continue;
      }

      // <image source="..." />
      if (trimmed.startsWith('<image ')) {
        const srcMatch = trimmed.match(/source="([^"]+)"/i);
        const ref = srcMatch?.[1] ?? '';
        const att = attachments.find((a) => a.sourceRef === ref || (ref.includes(a.name) && a.dataUrl));
        i++;
        if (att?.dataUrl) {
          elements.push(
            <figure
              key={`img-${i}`}
              className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 p-4 inline-block max-w-full"
            >
              <img
                src={att.dataUrl}
                alt={`Private source attachment: ${att.name}`}
                className="max-w-full h-auto rounded border border-[var(--shell-border)] bg-white"
              />
              <figcaption className="mt-2 text-[11px] text-[var(--shell-text-muted)]">
                Attachment: {att.name} (private source)
              </figcaption>
            </figure>
          );
        } else {
          elements.push(
            <div
              key={`img-miss-${i}`}
              className="p-3 rounded-lg border border-dashed border-[var(--shell-border-strong)] text-xs text-[var(--shell-text-muted)]"
            >
              Image attachment referenced ({ref}) — import bundle to view.
            </div>
          );
        }
        continue;
      }

      // <embed source="..." /> -> Static Architecture Diagram (NEVER execute arbitrary HTML)
      if (trimmed.startsWith('<embed ')) {
        const srcMatch = trimmed.match(/source="([^"]+)"/i);
        const ref = srcMatch?.[1] ?? '';
        const att = attachments.find((a) => a.sourceRef === ref || (ref.includes(a.name) && a.architectureNodes));
        i++;
        if (att) {
          elements.push(
            <StaticArchitectureDiagram
              key={`emb-${i}`}
              attachment={att}
              resolvedTheme={resolvedTheme}
              pngBackground={pngBackground}
              onToast={onToast}
            />
          );
        } else {
          elements.push(
            <div
              key={`emb-miss-${i}`}
              className="p-3 rounded-lg border border-dashed border-[var(--shell-border-strong)] text-xs text-[var(--shell-text-muted)]"
            >
              Embedded diagram referenced ({ref}) — rendered statically once imported.
            </div>
          );
        }
        continue;
      }

      // Headings (#, ##, ###)
      const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const raw = hMatch[2].replace(/<[^>]+>/g, '').trim();
        const id = `sec-${raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
        const cls =
          level === 1
            ? 'text-base font-semibold text-[var(--shell-text)] pt-4 border-t border-[var(--shell-border)] first:border-t-0 first:pt-0'
            : level === 2
            ? 'text-sm font-semibold text-[var(--shell-text)] pt-3'
            : 'text-xs font-semibold text-[var(--shell-text)] pt-2';
        elements.push(
          <div
            key={`h-${i}`}
            id={id}
            className={`group flex items-center justify-between gap-2 scroll-mt-20 ${
              matchesSearch(raw) ? 'bg-amber-500/15 px-2 py-0.5 rounded' : ''
            }`}
          >
            <h3 className={cls}>{renderInlineTokens(hMatch[2], `h-${i}`, handleOpenBySourcePageId)}</h3>
            <button
              type="button"
              onClick={() => copyText(raw, 'section title')}
              title="Copy section title"
              aria-label={`Copy section title ${raw}`}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 shell-focus h-6 w-6 rounded inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer shrink-0"
            >
              <AppIcon name="content_copy" size={16} />
            </button>
          </div>
        );
        i++;
        continue;
      }

      // Blockquote (> ...)
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        const qText = quoteLines.join('\n');
        elements.push(
          <div
            key={`bq-${i}`}
            className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 p-4 space-y-2"
          >
            <blockquote className="border-l-2 border-[var(--shell-accent)] pl-3 text-xs leading-relaxed text-[var(--shell-text)]">
              {renderInlineTokens(qText, `bq-${i}`, handleOpenBySourcePageId)}
            </blockquote>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => copyText(qText.replace(/<[^>]+>/g, ''), 'quoted brief')}
                className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                <AppIcon name="content_copy" size={16} />
                Copy text
              </button>
            </div>
          </div>
        );
        continue;
      }

      // Markdown table
      if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i].trim());
          i++;
        }
        const parseRow = (row: string) =>
          row
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((cell) => cell.trim());
        const headers = parseRow(tableLines[0]);
        const bodyRows = tableLines
          .slice(2)
          .filter((r) => !/^\|[\s-:|]+\|$/.test(r))
          .map(parseRow);

        elements.push(
          <div
            key={`tbl-${i}`}
            className="rounded-xl border border-[var(--shell-border)] overflow-x-auto bg-[var(--shell-surface)]"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--shell-surface-subtle)] border-b border-[var(--shell-border)]">
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-3.5 py-2.5 font-semibold text-[var(--shell-text)] whitespace-nowrap">
                      {renderInlineTokens(h, `th-${i}-${hIdx}`, handleOpenBySourcePageId)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--shell-border)]">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-[var(--shell-surface-subtle)]/30">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2.5 text-[var(--shell-text-secondary)] align-top">
                        {renderInlineTokens(cell, `td-${i}-${rIdx}-${cIdx}`, handleOpenBySourcePageId)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Unordered / checklist list
      if (/^[-*]\s+/.test(trimmed)) {
        const listItems: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          listItems.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        elements.push(
          <ul key={`ul-${i}`} className="space-y-1.5 pl-4 list-disc text-xs text-[var(--shell-text-secondary)] leading-relaxed">
            {listItems.map((it, lIdx) => {
              const isCheck = it.startsWith('[ ] ');
              const clean = isCheck ? it.slice(4) : it;
              return (
                <li
                  key={lIdx}
                  className={`${isCheck ? 'list-none -ml-4 flex items-start gap-2' : ''} ${
                    matchesSearch(clean) ? 'bg-amber-500/15 px-1.5 py-0.5 rounded' : ''
                  }`}
                >
                  {isCheck && <AppIcon name="check_box_outline_blank" size={16} className="text-[var(--shell-text-muted)] shrink-0 mt-0.5" />}
                  <span>{renderInlineTokens(clean, `li-${i}-${lIdx}`, handleOpenBySourcePageId)}</span>
                </li>
              );
            })}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        elements.push(
          <ol key={`ol-${i}`} className="space-y-1.5 pl-5 list-decimal text-xs text-[var(--shell-text-secondary)] leading-relaxed">
            {listItems.map((it, lIdx) => (
              <li
                key={lIdx}
                className={matchesSearch(it) ? 'bg-amber-500/15 px-1.5 py-0.5 rounded' : ''}
              >
                {renderInlineTokens(it, `oli-${i}-${lIdx}`, handleOpenBySourcePageId)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Paragraph
      elements.push(
        <p
          key={`p-${i}`}
          className={`text-xs leading-relaxed text-[var(--shell-text-secondary)] ${
            matchesSearch(trimmed) ? 'bg-amber-500/15 px-2 py-1 rounded' : ''
          }`}
        >
          {renderInlineTokens(trimmed, `p-${i}`, handleOpenBySourcePageId)}
        </p>
      );
      i++;
    }

    return elements;
  }, [markdown, attachments, allKnowledge, resolvedTheme, pngBackground, highlightQuery]);

  return <div className="space-y-3">{blocks}</div>;
};
