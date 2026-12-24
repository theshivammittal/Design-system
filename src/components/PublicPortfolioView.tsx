import React, { useEffect, useState } from 'react';
import { sanitizeHttpUrl } from '../engine/portfolioPublisher';
import { getAccentPreset } from '../types/designOs';
import type {
  PublishedAppItem,
  PublishedKnowledgeItem,
  PublishedPortfolioRecord,
  PublishedProjectItem,
} from '../types/portfolio';
import { SafeNotionRenderer } from './phase4/SafeNotionRenderer';
import { AppIcon } from './ui/AppIcon';

interface PublicPortfolioViewProps {
  record: PublishedPortfolioRecord | null;
  loading?: boolean;
  resolvedTheme: 'light' | 'dark';
  isOwnerPreview?: boolean;
  isDraftPreview?: boolean;
  isSignedIn?: boolean;
  hasUnpublishedChanges?: boolean;
  publishing?: boolean;
  onToggleTheme: () => void;
  onOwnerLogin: () => void;
  onBackToStudio?: () => void;
  onPublishNow?: () => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const PublicPortfolioView: React.FC<PublicPortfolioViewProps> = ({
  record,
  loading = false,
  resolvedTheme,
  isOwnerPreview = false,
  isDraftPreview = false,
  isSignedIn = false,
  hasUnpublishedChanges = false,
  publishing = false,
  onToggleTheme,
  onOwnerLogin,
  onBackToStudio,
  onPublishNow,
  onToast,
}) => {
  const [activeProject, setActiveProject] = useState<PublishedProjectItem | null>(null);
  const [activeApp, setActiveApp] = useState<PublishedAppItem | null>(null);
  const [activeNote, setActiveNote] = useState<PublishedKnowledgeItem | null>(null);

  useEffect(() => {
    if (!activeProject && !activeApp && !activeNote) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveProject(null);
        setActiveApp(null);
        setActiveNote(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeProject, activeApp, activeNote]);

  // Apply published accent preset while viewing live portfolio
  const accent = getAccentPreset(record?.accent ?? 'neutral');
  const accentBg = resolvedTheme === 'dark' ? accent.darkBg : accent.lightBg;
  const accentFg = resolvedTheme === 'dark' ? accent.darkFg : accent.lightFg;

  const ownerInitials = (record?.payload.profile.displayName || 'D')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'D';

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--shell-bg)] text-[var(--shell-text-secondary)]">
        <AppIcon name="progress_activity" size={24} className="animate-spin text-[var(--shell-text)]" />
        <p className="text-xs font-medium">Loading portfolio…</p>
      </div>
    );
  }

  // Empty unpublished state shown to visitors before the owner publishes
  if (!record) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--shell-bg)] text-[var(--shell-text)]">
        <header className="h-16 px-6 md:px-10 border-b border-[var(--shell-border)] bg-[var(--shell-surface)]/90 backdrop-blur-sm flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-semibold inline-flex items-center justify-center">
              D
            </span>
            <span className="text-sm font-semibold tracking-tight">Portfolio</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="shell-focus h-8 w-8 rounded-md border border-[var(--shell-border)] inline-flex items-center justify-center text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
            >
              <AppIcon name={resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'} size={16} />
            </button>
            <button
              type="button"
              onClick={onOwnerLogin}
              className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <AppIcon name={isSignedIn ? 'edit' : 'login'} size={16} />
              {isSignedIn ? 'Open Studio' : 'Owner Login'}
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center space-y-5 py-12">
            <span className="mx-auto w-12 h-12 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] inline-flex items-center justify-center text-[var(--shell-text-muted)]">
              <AppIcon name="public" size={24} />
            </span>
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Portfolio coming soon
              </h1>
              <p className="text-sm text-[var(--shell-text-secondary)] leading-relaxed">
                This site is currently being curated. Once published from the portfolio workspace, selected case studies, design systems, and experiments will appear here automatically.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onOwnerLogin}
                className="shell-focus h-10 px-5 rounded-lg bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-2 hover:opacity-90 cursor-pointer"
              >
                <AppIcon name={isSignedIn ? 'edit' : 'login'} size={16} />
                {isSignedIn ? 'Open Studio to Publish' : 'Owner Login'}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const { payload } = record;
  const { profile } = payload;
  const hasProjects = payload.sections.projects && payload.projects.length > 0;
  const hasApps = payload.sections.aiStudio && payload.apps.length > 0;
  const hasSystems = payload.sections.designSystems && payload.designSystems.length > 0;
  const hasWorkflows = payload.sections.workflows && payload.workflows.length > 0;
  const hasSkills =
    payload.sections.skills && (payload.skills.length > 0 || payload.tools.length > 0);
  const hasKnowledge = payload.sections.knowledge && payload.knowledge.length > 0;
  const hasResources = payload.sections.resources && payload.resources.length > 0;

  const navLinks = [
    hasProjects ? { href: '#work', label: 'Work' } : null,
    hasApps ? { href: '#ai-studio', label: 'AI Studio' } : null,
    hasSystems ? { href: '#systems', label: 'Systems' } : null,
    hasWorkflows ? { href: '#process', label: 'Process' } : null,
    hasSkills ? { href: '#skills', label: 'Skills' } : null,
    hasKnowledge ? { href: '#notes', label: 'Notes' } : null,
    hasResources ? { href: '#resources', label: 'Resources' } : null,
  ].filter((x): x is { href: string; label: string } => Boolean(x));

  const safeAvatar =
    profile.avatarUrl &&
    (profile.avatarUrl.startsWith('https://') ||
      /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(profile.avatarUrl))
      ? profile.avatarUrl
      : undefined;

  const handleCopyEmail = () => {
    if (!profile.contactEmail) return;
    navigator.clipboard?.writeText(profile.contactEmail).then(
      () => onToast('success', 'Copied email address.'),
      () => onToast('error', 'Could not copy email.')
    );
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-[var(--shell-bg)] text-[var(--shell-text)]"
      style={
        {
          '--shell-accent': accentBg,
          '--shell-accent-fg': accentFg,
        } as React.CSSProperties
      }
    >
      {/* Optional Owner Preview Top Strip */}
      {isOwnerPreview && (
        <div className="sticky top-0 z-50 px-4 md:px-8 py-2 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 flex flex-wrap items-center justify-between gap-3 text-xs border-b border-white/10 dark:border-black/10">
          <div className="flex items-center gap-2 min-w-0">
            <AppIcon name={isDraftPreview ? 'visibility' : 'public'} size={16} className="shrink-0" />
            <span className="font-medium truncate">
              {isDraftPreview
                ? 'Draft Preview · Not live until you publish'
                : `Viewing Live Portfolio (v${record.version})`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onPublishNow && (isDraftPreview || hasUnpublishedChanges) && (
              <button
                type="button"
                disabled={publishing}
                onClick={onPublishNow}
                className="h-7 px-3 rounded-md bg-white text-neutral-900 dark:bg-neutral-900 dark:text-white font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-60"
              >
                <AppIcon name={publishing ? 'progress_activity' : 'public'} size={16} className={publishing ? 'animate-spin' : ''} />
                {publishing ? 'Publishing…' : 'Publish Live'}
              </button>
            )}
            {onBackToStudio && (
              <button
                type="button"
                onClick={onBackToStudio}
                className="h-7 px-3 rounded-md border border-white/25 dark:border-black/25 hover:bg-white/10 dark:hover:bg-black/10 font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <AppIcon name="arrow_back" size={16} />
                Back to Studio
              </button>
            )}
          </div>
        </div>
      )}

      {/* Minimal sticky public navbar */}
      <header
        className={`sticky z-40 border-b border-[var(--shell-border)] bg-[var(--shell-bg)]/90 backdrop-blur-md ${
          isOwnerPreview ? 'top-[44px]' : 'top-0'
        }`}
      >
        <div className="max-w-5xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 min-w-0 shell-focus rounded-md">
            {safeAvatar ? (
              <img
                src={safeAvatar}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border border-[var(--shell-border)] shrink-0"
              />
            ) : (
              <span className="w-7 h-7 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-semibold inline-flex items-center justify-center shrink-0">
                {ownerInitials}
              </span>
            )}
            <span className="text-sm font-semibold tracking-tight text-[var(--shell-text)] truncate">
              {profile.displayName}
            </span>
          </a>

          <nav aria-label="Portfolio sections" className="hidden md:flex items-center gap-6">
            {navLinks.slice(0, 6).map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} theme`}
              className="shell-focus h-8 w-8 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center justify-center cursor-pointer"
            >
              <AppIcon name={resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'} size={16} />
            </button>
            {!isOwnerPreview && (
              <button
                type="button"
                onClick={onOwnerLogin}
                className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <AppIcon name={isSignedIn ? 'edit' : 'login'} size={16} />
                {isSignedIn ? 'Edit' : 'Login'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="max-w-5xl mx-auto px-6 md:px-10 pt-16 pb-16 md:pt-24 md:pb-24 border-b border-[var(--shell-border)]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-8 space-y-6">
              {(profile.availability || profile.location) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--shell-text-muted)]">
                  {profile.availability && (
                    <span className="inline-flex items-center gap-2 font-medium text-[var(--shell-text-secondary)]">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                      {profile.availability}
                    </span>
                  )}
                  {profile.location && (
                    <span className="inline-flex items-center gap-1">
                      <AppIcon name="location_on" size={16} />
                      {profile.location}
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wide uppercase text-[var(--shell-text-muted)]">
                  {profile.role}
                </p>
                <h1 className="text-3xl sm:text-4xl md:text-[44px] font-semibold tracking-tight leading-[1.12] text-[var(--shell-text)]">
                  {profile.headline || profile.displayName}
                </h1>
              </div>

              {profile.bio && (
                <p className="text-sm sm:text-base text-[var(--shell-text-secondary)] leading-relaxed max-w-2xl">
                  {profile.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {navLinks[0] && (
                  <a
                    href={navLinks[0].href}
                    className="shell-focus h-10 px-5 rounded-lg bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
                  >
                    Explore selected work
                    <AppIcon name="arrow_downward" size={16} />
                  </a>
                )}
                {profile.contactEmail && (
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="shell-focus h-10 px-4 rounded-lg border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <AppIcon name="mail" size={16} />
                    {profile.contactEmail}
                  </button>
                )}
                {profile.socialLinks.map((link) => {
                  const href = sanitizeHttpUrl(link.url);
                  if (!href) return null;
                  return (
                    <a
                      key={link.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shell-focus h-10 px-3.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center gap-1"
                    >
                      {link.label}
                      <AppIcon name="north_east" size={16} />
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-4 flex md:justify-end">
              <div className="w-full max-w-[260px] rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  {safeAvatar ? (
                    <img
                      src={safeAvatar}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-full object-cover border border-[var(--shell-border)] shrink-0"
                    />
                  ) : (
                    <span className="w-14 h-14 rounded-full bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-base font-semibold inline-flex items-center justify-center shrink-0">
                      {ownerInitials}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--shell-text)] truncate">
                      {profile.displayName}
                    </p>
                    <p className="text-[11px] text-[var(--shell-text-muted)] leading-snug line-clamp-2">
                      {profile.role}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[var(--shell-border)] text-left">
                  <div>
                    <p className="text-lg font-semibold font-mono-tabular text-[var(--shell-text)]">
                      {payload.stats.projects + payload.stats.apps}
                    </p>
                    <p className="text-[10px] text-[var(--shell-text-muted)]">Selected works</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold font-mono-tabular text-[var(--shell-text)]">
                      {payload.stats.designSystems}
                    </p>
                    <p className="text-[10px] text-[var(--shell-text-muted)]">Design systems</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Selected Work / Projects */}
        {hasProjects && (
          <section id="work" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-10 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                Selected Work
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Case studies &amp; product projects
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {payload.projects.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setActiveProject(proj)}
                  className="shell-focus group text-left rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] hover:border-[var(--shell-border-strong)] p-6 transition-colors flex flex-col justify-between gap-5 cursor-pointer"
                >
                  <div className="space-y-3">
                    {proj.coverImageUrl && (
                      <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] mb-2">
                        <img
                          src={proj.coverImageUrl}
                          alt={proj.coverImageAlt || proj.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--shell-text-muted)]">
                      <span>{proj.category || (proj.projectKind === 'case-study' ? 'Case Study' : 'Concept')}</span>
                      <span>{proj.workDate || proj.platforms.join(' · ')}</span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--shell-text)] group-hover:underline underline-offset-4">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-3">
                      {proj.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[var(--shell-border)] flex items-center justify-between gap-3 text-xs">
                    <span className="text-[var(--shell-text-muted)] truncate">
                      {proj.role || proj.clientAlias || 'Read case study'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--shell-text)] shrink-0">
                      Read
                      <AppIcon name="arrow_forward" size={16} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* AI Studio */}
        {hasApps && (
          <section id="ai-studio" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-10 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                AI Studio
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Interactive tools, prototypes &amp; experiments
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {payload.apps.map((app) => (
                <div
                  key={app.id}
                  className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--shell-text-muted)] capitalize">
                      <span>{app.applicationType}</span>
                      <span>{app.developmentStatus.replace(/-/g, ' ')}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[var(--shell-text)]">{app.title}</h3>
                    <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                      {app.summary}
                    </p>
                    {app.technologies.length > 0 && (
                      <p className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular pt-1">
                        {app.technologies.slice(0, 5).join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--shell-border)]">
                    <button
                      type="button"
                      onClick={() => setActiveApp(app)}
                      className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Details
                    </button>
                    {sanitizeHttpUrl(app.liveUrl) && (
                      <a
                        href={sanitizeHttpUrl(app.liveUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shell-focus h-8 px-3 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-1"
                      >
                        Live demo
                        <AppIcon name="north_east" size={16} />
                      </a>
                    )}
                    {sanitizeHttpUrl(app.repoUrl) && (
                      <a
                        href={sanitizeHttpUrl(app.repoUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] inline-flex items-center gap-1"
                      >
                        Source
                        <AppIcon name="north_east" size={16} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Design Systems */}
        {hasSystems && (
          <section id="systems" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-10 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                Design Systems
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Multi-platform token &amp; component architectures
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {payload.designSystems.map((sys) => (
                <div
                  key={sys.id}
                  className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span
                        className="h-6 flex-1 rounded-md border border-black/10"
                        style={{ backgroundColor: sys.primaryColor }}
                      />
                      <span
                        className="h-6 w-12 rounded-md border border-black/10"
                        style={{ backgroundColor: sys.secondaryColor }}
                      />
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--shell-text-muted)]">
                        {sys.platforms.join(' + ')} · v{sys.versionNumber}
                      </p>
                      <h3 className="text-base font-semibold text-[var(--shell-text)] mt-0.5">
                        {sys.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed line-clamp-3">
                      {sys.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--shell-border)] grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <p className="font-mono-tabular font-semibold text-[var(--shell-text)]">
                        {sys.componentCount}
                      </p>
                      <p className="text-[var(--shell-text-muted)]">Components</p>
                    </div>
                    <div>
                      <p className="font-mono-tabular font-semibold text-[var(--shell-text)]">
                        {sys.tokenCount}
                      </p>
                      <p className="text-[var(--shell-text-muted)]">Tokens</p>
                    </div>
                    <p className="col-span-2 text-[10px] text-[var(--shell-text-muted)] truncate pt-1">
                      {sys.headingFont} / {sys.bodyFont}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Workflows / Process */}
        {hasWorkflows && (
          <section id="process" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-10 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                Process
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Repeatable workflows
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {payload.workflows.map((wf) => (
                <div
                  key={wf.id}
                  className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4"
                >
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-[var(--shell-text-muted)]">{wf.category}</p>
                    <h3 className="text-base font-semibold text-[var(--shell-text)]">{wf.title}</h3>
                    <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                      {wf.summary || wf.goal}
                    </p>
                  </div>
                  {wf.steps.length > 0 && (
                    <ol className="space-y-2 pt-3 border-t border-[var(--shell-border)]">
                      {wf.steps.slice(0, 6).map((step, idx) => (
                        <li key={step.id} className="flex items-start gap-2.5 text-xs">
                          <span className="font-mono-tabular text-[11px] text-[var(--shell-text-muted)] w-5 shrink-0 pt-0.5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="min-w-0">
                            <span className="font-medium text-[var(--shell-text)]">{step.label}</span>
                            {step.description && (
                              <span className="text-[var(--shell-text-muted)]"> — {step.description}</span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Skills & Tools */}
        {hasSkills && (
          <section id="skills" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-10 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                Capabilities
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Skills &amp; tools
              </h2>
            </div>

            <div className="space-y-8">
              {payload.skills.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {payload.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2"
                    >
                      <p className="text-[11px] text-[var(--shell-text-muted)]">{skill.category}</p>
                      <h3 className="text-sm font-semibold text-[var(--shell-text)]">{skill.title}</h3>
                      <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                        {skill.portfolioSummary || skill.summary}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {payload.tools.length > 0 && (
                <div className="pt-4 border-t border-[var(--shell-border)]">
                  <p className="text-xs font-semibold text-[var(--shell-text)] mb-3">Toolchain</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {payload.tools.map((tool) => (
                      <div
                        key={tool.id}
                        className="rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] px-3.5 py-2.5"
                      >
                        <p className="text-xs font-medium text-[var(--shell-text)] truncate">{tool.title}</p>
                        <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                          {tool.provider || tool.category}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Knowledge Notes */}
        {hasKnowledge && (
          <section id="notes" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-10 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                Writing &amp; Notes
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Design guidelines &amp; reflections
              </h2>
            </div>

            <div className="divide-y divide-[var(--shell-border)] border border-[var(--shell-border)] rounded-2xl bg-[var(--shell-surface)] overflow-hidden">
              {payload.knowledge.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setActiveNote(note)}
                  className="shell-focus w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[var(--shell-surface-subtle)]/50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--shell-text)] truncate">{note.title}</p>
                    <p className="text-xs text-[var(--shell-text-muted)] truncate mt-0.5">
                      {note.category} · {note.summary}
                    </p>
                  </div>
                  <AppIcon name="arrow_forward" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Resources */}
        {hasResources && (
          <section id="resources" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[var(--shell-border)] scroll-mt-20">
            <div className="mb-8 space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--shell-text-muted)]">
                Curated Links
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
                Resources
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {payload.resources.map((res) => {
                const href = sanitizeHttpUrl(res.url);
                if (!href) return null;
                return (
                  <a
                    key={res.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shell-focus rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] hover:border-[var(--shell-border-strong)] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--shell-text)] truncate">{res.title}</p>
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate mt-0.5">
                        {res.category || res.resourceType}
                      </p>
                    </div>
                    <AppIcon name="north_east" size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto px-6 md:px-10 py-10 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--shell-text-muted)]">
        <div className="space-y-1">
          <p className="font-medium text-[var(--shell-text)]">{profile.displayName}</p>
          <p>
            Updated {formatDate(record.publishedAtIso)} · v{record.version}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {profile.socialLinks.map((link) => {
            const href = sanitizeHttpUrl(link.url);
            if (!href) return null;
            return (
              <a
                key={link.id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--shell-text)] transition-colors"
              >
                {link.label}
              </a>
            );
          })}
          {profile.contactEmail && (
            <button
              type="button"
              onClick={handleCopyEmail}
              className="hover:text-[var(--shell-text)] transition-colors cursor-pointer"
            >
              Contact
            </button>
          )}
          <button
            type="button"
            onClick={isOwnerPreview ? onBackToStudio : onOwnerLogin}
            className="shell-focus inline-flex items-center gap-1 hover:text-[var(--shell-text)] transition-colors cursor-pointer"
          >
            <AppIcon name={isOwnerPreview || isSignedIn ? 'edit' : 'lock'} size={16} />
            {isOwnerPreview ? 'Back to Studio' : isSignedIn ? 'Open Studio' : 'Owner Login'}
          </button>
        </div>
      </footer>

      {/* Case Study Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProject(null);
          }}
        >
          <article className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--shell-border)] flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--shell-text-muted)]">
                  {activeProject.category} {activeProject.workDate ? `· ${activeProject.workDate}` : ''}
                </p>
                <h2 className="text-lg font-semibold text-[var(--shell-text)] mt-0.5">
                  {activeProject.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close case study"
                className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer shrink-0"
              >
                <AppIcon name="close" size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
              {activeProject.coverImageUrl && (
                <img
                  src={activeProject.coverImageUrl}
                  alt={activeProject.coverImageAlt || activeProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full rounded-xl border border-[var(--shell-border)] object-cover max-h-80"
                />
              )}

              <p className="text-[var(--shell-text-secondary)] leading-relaxed">{activeProject.summary}</p>

              {(activeProject.role || activeProject.clientAlias || activeProject.platforms.length > 0) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[var(--shell-surface-subtle)]/60 border border-[var(--shell-border)] text-xs">
                  {activeProject.role && (
                    <div>
                      <p className="text-[var(--shell-text-muted)]">Role</p>
                      <p className="font-medium text-[var(--shell-text)] mt-0.5">{activeProject.role}</p>
                    </div>
                  )}
                  {activeProject.clientAlias && (
                    <div>
                      <p className="text-[var(--shell-text-muted)]">Context</p>
                      <p className="font-medium text-[var(--shell-text)] mt-0.5">{activeProject.clientAlias}</p>
                    </div>
                  )}
                  {activeProject.platforms.length > 0 && (
                    <div>
                      <p className="text-[var(--shell-text-muted)]">Platforms</p>
                      <p className="font-medium text-[var(--shell-text)] mt-0.5">
                        {activeProject.platforms.join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeProject.problem && (
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--shell-text)]">Problem</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed whitespace-pre-line">
                    {activeProject.problem}
                  </p>
                </section>
              )}

              {activeProject.goals.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--shell-text)]">Goals</h3>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--shell-text-secondary)]">
                    {activeProject.goals.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </section>
              )}

              {activeProject.decisions.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--shell-text)]">Key decisions</h3>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--shell-text-secondary)]">
                    {activeProject.decisions.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </section>
              )}

              {activeProject.solutionSummary && (
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--shell-text)]">Solution</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed whitespace-pre-line">
                    {activeProject.solutionSummary}
                  </p>
                </section>
              )}

              {activeProject.outcomes && (
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--shell-text)]">Outcomes</h3>
                  <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed whitespace-pre-line">
                    {activeProject.outcomes}
                  </p>
                </section>
              )}

              {activeProject.learnings.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[var(--shell-text)]">Learnings</h3>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--shell-text-secondary)]">
                    {activeProject.learnings.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </section>
              )}

              {activeProject.links.length > 0 && (
                <div className="pt-3 border-t border-[var(--shell-border)] flex flex-wrap gap-2">
                  {activeProject.links.map((l) => {
                    const href = sanitizeHttpUrl(l.url);
                    if (!href) return null;
                    return (
                      <a
                        key={href}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border-strong)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1"
                      >
                        {l.label}
                        <AppIcon name="north_east" size={16} />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </article>
        </div>
      )}

      {/* AI Studio App Detail Modal */}
      {activeApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={activeApp.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveApp(null);
          }}
        >
          <article className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--shell-border)] flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] text-[var(--shell-text-muted)] capitalize">
                  {activeApp.applicationType} · {activeApp.developmentStatus.replace(/-/g, ' ')}
                </p>
                <h2 className="text-lg font-semibold text-[var(--shell-text)] mt-0.5">
                  {activeApp.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveApp(null)}
                aria-label="Close app details"
                className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="close" size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <p className="text-sm text-[var(--shell-text-secondary)] leading-relaxed">
                {activeApp.description || activeApp.summary}
              </p>
              {activeApp.capabilities.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)]">Capabilities</h3>
                  <ul className="list-disc pl-5 space-y-1 text-[var(--shell-text-secondary)]">
                    {activeApp.capabilities.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              {activeApp.technologies.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--shell-text)]">Stack</h3>
                  <p className="font-mono-tabular text-[var(--shell-text-secondary)]">
                    {activeApp.technologies.join(' · ')}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--shell-border)]">
                {sanitizeHttpUrl(activeApp.liveUrl) && (
                  <a
                    href={sanitizeHttpUrl(activeApp.liveUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shell-focus h-8 px-3.5 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] font-medium inline-flex items-center gap-1"
                  >
                    Open live app
                    <AppIcon name="north_east" size={16} />
                  </a>
                )}
                {sanitizeHttpUrl(activeApp.repoUrl) && (
                  <a
                    href={sanitizeHttpUrl(activeApp.repoUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shell-focus h-8 px-3.5 rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] font-medium inline-flex items-center gap-1"
                  >
                    View source
                    <AppIcon name="north_east" size={16} />
                  </a>
                )}
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Knowledge Note Reader Modal */}
      {activeNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={activeNote.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveNote(null);
          }}
        >
          <article className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--shell-border)] flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] text-[var(--shell-text-muted)]">{activeNote.category}</p>
                <h2 className="text-lg font-semibold text-[var(--shell-text)] mt-0.5">
                  {activeNote.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveNote(null)}
                aria-label="Close note"
                className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="close" size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {activeNote.bodyMarkdown ? (
                <SafeNotionRenderer
                  markdown={activeNote.bodyMarkdown}
                  attachments={[]}
                  allKnowledge={[]}
                  resolvedTheme={resolvedTheme}
                  pngBackground="surface"
                  onOpenKnowledge={() => {}}
                  onToast={onToast}
                />
              ) : (
                <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                  {activeNote.summary}
                </p>
              )}
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
