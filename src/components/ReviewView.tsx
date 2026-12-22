import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  RotateCcw,
} from 'lucide-react';
import { tokenBundleToCssVars } from '../engine/colorEngine';
import type { Project, ReviewComment, TokenBundle } from '../types/system';

type ReviewStatus = NonNullable<Project['reviewStatus']>;

const STATUS_OPTIONS: { value: ReviewStatus; label: string; hint: string }[] = [
  { value: 'in-review', label: 'In review', hint: 'Open for stakeholder notes' },
  { value: 'changes-requested', label: 'Changes requested', hint: 'Revisions required before release' },
  { value: 'approved', label: 'Approved', hint: 'Signed off for handoff' },
];

export const ReviewView: React.FC<{
  project: Project;
  tokens: TokenBundle;
  onUpdateStatus: (status: ReviewStatus) => void;
  onAddComment: (comment: Omit<ReviewComment, 'id' | 'createdAt' | 'resolved'>) => void;
  onToggleResolve: (commentId: string) => void;
}> = ({ project, tokens, onUpdateStatus, onAddComment, onToggleResolve }) => {
  const status: ReviewStatus = project.reviewStatus ?? 'in-review';
  const comments = project.reviewComments ?? [];

  const [author, setAuthor] = useState('Aarav Mehta');
  const [role, setRole] = useState<ReviewComment['role']>('Stakeholder');
  const [target, setTarget] = useState(project.manifest.included[0]?.name ?? 'General');
  const [message, setMessage] = useState('');
  const [filterOpenOnly, setFilterOpenOnly] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const visibleComments = useMemo(
    () => (filterOpenOnly ? comments.filter((c) => !c.resolved) : comments),
    [comments, filterOpenOnly]
  );

  const openCount = comments.filter((c) => !c.resolved).length;
  const resolvedCount = comments.length - openCount;

  const specimenVars = useMemo(
    () => tokenBundleToCssVars(tokens, project.brand, 'light') as React.CSSProperties,
    [tokens, project.brand]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    onAddComment({
      author: author.trim() || 'Reviewer',
      role,
      target,
      message: message.trim(),
    });
    setMessage('');
  };

  const handleCopySummary = () => {
    const lines = [
      `Design System Review — ${project.brief.name}`,
      `Status: ${STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status}`,
      `Open notes: ${openCount} · Resolved: ${resolvedCount}`,
      `Hash: ${project.manifest.deterministicHash}`,
      '',
      ...comments.map(
        (c) => `[${c.resolved ? 'Resolved' : 'Open'}] ${c.target} — ${c.author} (${c.role}): ${c.message}`
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Client review & approval</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1">
            Stakeholder preview scoped to approved components, inline review threads, and explicit release sign-off.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopySummary}
          className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)] shrink-0"
        >
          {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedSummary ? 'Copied summary' : 'Copy summary'}
        </button>
      </div>

      {/* Sign-off status bar */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--shell-text-muted)]">
            Approval status · {openCount} open · {resolvedCount} resolved
          </p>
          <p className="text-sm font-semibold mt-0.5">
            {STATUS_OPTIONS.find((s) => s.value === status)?.label} —{' '}
            <span className="font-normal text-[var(--shell-text-secondary)]">
              {STATUS_OPTIONS.find((s) => s.value === status)?.hint}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const active = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateStatus(opt.value)}
                className={`shell-focus h-9 px-3.5 text-xs font-medium rounded-md transition-colors ${
                  active
                    ? 'bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                    : 'border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Brand Stakeholder Preview */}
        <section className="lg:col-span-5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Stakeholder live preview</h2>
            <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
              {project.brand.primaryHex} · {project.brand.cornerStyle}
            </span>
          </div>

          <div
            className="ds-specimen rounded-lg p-5 space-y-4"
            style={{
              ...specimenVars,
              backgroundColor: 'var(--ds-bg-page)',
              color: 'var(--ds-text-primary)',
              border: '1px solid var(--ds-border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              {project.brand.logoDataUrl ? (
                <img
                  src={project.brand.logoDataUrl}
                  alt={project.brief.name}
                  className="h-7 object-contain"
                />
              ) : (
                <span className="ds-heading text-sm font-semibold">{project.brief.name}</span>
              )}
              <span className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>
                {project.manifest.platforms.join(' + ')}
              </span>
            </div>

            <div
              className="p-4 space-y-3"
              style={{
                backgroundColor: 'var(--ds-bg-surface)',
                border: '1px solid var(--ds-border-subtle)',
                borderRadius: 'var(--ds-radius-lg)',
              }}
            >
              <div>
                <h3 className="ds-heading text-sm font-semibold">Release approval preview</h3>
                <p className="text-xs mt-1" style={{ color: 'var(--ds-text-secondary)' }}>
                  Sample button, input, and status feedback rendered with your active brand tokens.
                </p>
              </div>
              <input
                type="text"
                readOnly
                defaultValue="team@clientbrand.com"
                aria-label="Preview email field"
                className="w-full h-9 px-3 text-xs"
                style={{
                  borderRadius: 'var(--ds-radius-md)',
                  border: '1px solid var(--ds-border-control)',
                  backgroundColor: 'var(--ds-bg-surface)',
                  color: 'var(--ds-text-primary)',
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 h-9 text-xs font-medium cursor-pointer"
                  style={{
                    borderRadius: 'var(--ds-radius-btn)',
                    backgroundColor: 'var(--ds-action-primary)',
                    color: 'var(--ds-action-fg)',
                  }}
                >
                  Approve tokens
                </button>
                <button
                  type="button"
                  className="h-9 px-3 text-xs font-medium cursor-pointer"
                  style={{
                    borderRadius: 'var(--ds-radius-btn)',
                    border: '1px solid var(--ds-border-control)',
                    color: 'var(--ds-text-primary)',
                  }}
                >
                  Inspect
                </button>
              </div>
            </div>

            <div
              className="p-3 text-xs flex items-center gap-2"
              style={{
                borderRadius: 'var(--ds-radius-md)',
                backgroundColor: tokens.semantic.light['color/status/success/bg'],
                color: tokens.semantic.light['color/status/success/text'],
                border: `1px solid ${tokens.semantic.light['color/status/success/border']}`,
              }}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>WCAG 2.2 AA contrast pass rate: {tokens.meta.passRate}%</span>
            </div>
          </div>
        </section>

        {/* Inline Review Comments */}
        <section className="lg:col-span-7 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[var(--shell-text-muted)]" />
              Review notes ({comments.length})
            </h2>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--shell-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={filterOpenOnly}
                onChange={(e) => setFilterOpenOnly(e.target.checked)}
                className="w-3.5 h-3.5 accent-zinc-900 dark:accent-zinc-100"
              />
              Open only
            </label>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/35">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Your name"
                aria-label="Reviewer name"
                className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as ReviewComment['role'])}
                aria-label="Reviewer role"
                className="shell-focus h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="Stakeholder">Stakeholder</option>
                <option value="Owner">Owner</option>
                <option value="Developer">Developer</option>
              </select>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                aria-label="Target component"
                className="shell-focus h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="General">General system</option>
                <option value="Theme & Color">Theme & Color</option>
                {project.manifest.included.map((item) => (
                  <option key={item.componentId} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Leave feedback on contrast, component states, spacing, or export readiness…"
              className="shell-focus w-full p-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] resize-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!message.trim()}
                className="shell-focus h-8 px-4 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] disabled:opacity-40"
              >
                Post note
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {visibleComments.length === 0 ? (
              <p className="text-xs text-[var(--shell-text-muted)] py-4 text-center">
                {comments.length === 0
                  ? 'No review notes yet. Add a comment above to start the approval thread.'
                  : 'All open review notes are resolved.'}
              </p>
            ) : (
              visibleComments.map((c) => (
                <article
                  key={c.id}
                  className={`p-4 rounded-lg border border-[var(--shell-border)] flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                    c.resolved ? 'opacity-65' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold">
                      {c.author}{' '}
                      <span className="font-normal text-[var(--shell-text-muted)]">
                        · {c.role} · {c.target} · {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{c.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleResolve(c.id)}
                    className="shell-focus self-start h-7 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium rounded border border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)] shrink-0"
                  >
                    {c.resolved ? <RotateCcw className="w-3 h-3" /> : <Check className="w-3 h-3" />}
                    {c.resolved ? 'Reopen' : 'Resolve'}
                  </button>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
