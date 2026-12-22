import React, { useEffect, useMemo, useState } from 'react';
import {
  buildPublishedSnapshot,
  MAX_PAYLOAD_BYTES,
  resolveInitialSelections,
  sanitizeHttpUrl,
} from '../engine/portfolioPublisher';
import type { DesignOsPreferences } from '../types/designOs';
import type { PortfolioSectionFlags, PortfolioSiteSettings, PortfolioSocialLink } from '../types/portfolio';
import type { WorkspaceStoreState } from '../types/phase3';
import type { Project } from '../types/system';
import { AppIcon } from './ui/AppIcon';

type PublishTab = 'overview' | 'profile' | 'content';

interface PublishModalProps {
  open: boolean;
  settings: PortfolioSiteSettings;
  preferences: DesignOsPreferences;
  authPhotoUrl?: string;
  workspace: WorkspaceStoreState;
  designSystems: Project[];
  isPublished: boolean;
  publishedVersion: number;
  publishedAtIso: string | null;
  hasUnpublishedChanges: boolean;
  publishing: boolean;
  unpublishing: boolean;
  onClose: () => void;
  onUpdateSettings: (next: PortfolioSiteSettings) => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onPreviewDraft: () => void;
  onViewLive: () => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const SECTION_META: { key: keyof PortfolioSectionFlags; label: string; icon: string }[] = [
  { key: 'projects', label: 'Projects & Case Studies', icon: 'folder_open' },
  { key: 'aiStudio', label: 'AI Studio', icon: 'auto_awesome' },
  { key: 'designSystems', label: 'Design Systems', icon: 'layers' },
  { key: 'workflows', label: 'Workflows', icon: 'account_tree' },
  { key: 'skills', label: 'Tools & Skills', icon: 'build' },
  { key: 'knowledge', label: 'Knowledge Notes', icon: 'menu_book' },
  { key: 'resources', label: 'Resources', icon: 'bookmarks' },
];

export const PublishModal: React.FC<PublishModalProps> = ({
  open,
  settings,
  preferences,
  authPhotoUrl,
  workspace,
  designSystems,
  isPublished,
  publishedVersion,
  publishedAtIso,
  hasUnpublishedChanges,
  publishing,
  unpublishing,
  onClose,
  onUpdateSettings,
  onPublish,
  onUnpublish,
  onPreviewDraft,
  onViewLive,
  onToast,
}) => {
  const [tab, setTab] = useState<PublishTab>('overview');
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [newSocialLabel, setNewSocialLabel] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    setConfirmUnpublish(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const previewStats = useMemo(
    () =>
      buildPublishedSnapshot({
        settings,
        preferences,
        authPhotoUrl,
        workspace,
        designSystems,
      }),
    [settings, preferences, authPhotoUrl, workspace, designSystems]
  );

  const effectiveSelections = useMemo(() => {
    if (settings.hasCustomizedSelection) {
      return settings;
    }
    return {
      ...settings,
      ...resolveInitialSelections(workspace, designSystems),
    };
  }, [settings, workspace, designSystems]);

  if (!open) return null;

  const publicUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
  const loginUrl = typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login';
  const sizeKb = Math.max(1, Math.round(previewStats.byteSize / 1024));
  const maxKb = Math.round(MAX_PAYLOAD_BYTES / 1024);

  const toggleItem = (
    field:
      | 'selectedProjectIds'
      | 'selectedAppIds'
      | 'selectedSystemIds'
      | 'selectedWorkflowIds'
      | 'selectedSkillIds'
      | 'selectedToolIds'
      | 'selectedKnowledgeIds'
      | 'selectedResourceIds',
    id: string
  ) => {
    const baseList = effectiveSelections[field];
    const nextList = baseList.includes(id)
      ? baseList.filter((x) => x !== id)
      : [...baseList, id];
    onUpdateSettings({
      ...effectiveSelections,
      hasCustomizedSelection: true,
      [field]: nextList,
    });
  };

  const applyPresetSelection = (mode: 'public-only' | 'all-active') => {
    const pick = <T extends { id: string; status: string; visibility: string }>(arr: T[]) =>
      arr
        .filter((i) => i.status !== 'archived' && (mode === 'all-active' || i.visibility === 'public'))
        .map((i) => i.id);

    onUpdateSettings({
      ...settings,
      hasCustomizedSelection: true,
      selectedProjectIds: pick(workspace.projects),
      selectedAppIds: pick(workspace.applications),
      selectedSystemIds: designSystems.filter((p) => !p.archived).map((p) => p.id),
      selectedWorkflowIds: pick(workspace.workflows),
      selectedSkillIds: pick(workspace.skills),
      selectedToolIds: pick(workspace.tools),
      selectedKnowledgeIds: pick(workspace.knowledge),
      selectedResourceIds: pick(workspace.resources),
    });
    onToast(
      'info',
      mode === 'public-only'
        ? 'Selected items marked Public (plus active Design Systems).'
        : 'Selected all non-archived items. Review carefully before publishing.'
    );
  };

  const handleAddSocial = () => {
    const label = newSocialLabel.trim();
    const safeUrl = sanitizeHttpUrl(newSocialUrl);
    if (!label || !safeUrl) {
      onToast('error', 'Enter a label and a valid https:// URL.');
      return;
    }
    const next: PortfolioSocialLink = {
      id: `soc-${Date.now()}`,
      label: label.slice(0, 40),
      url: safeUrl,
    };
    onUpdateSettings({
      ...settings,
      socialLinks: [...settings.socialLinks, next],
    });
    setNewSocialLabel('');
    setNewSocialUrl('');
  };

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value).then(
      () => onToast('success', `Copied ${label}.`),
      () => onToast('error', 'Could not copy to clipboard.')
    );
  };

  const formatPublishedDate = (iso: string | null) => {
    if (!iso) return 'Never';
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const totalSelected =
    previewStats.payload.stats.projects +
    previewStats.payload.stats.apps +
    previewStats.payload.stats.designSystems +
    previewStats.payload.stats.workflows +
    previewStats.payload.stats.skills +
    previewStats.payload.stats.tools +
    previewStats.payload.stats.knowledge +
    previewStats.payload.stats.resources;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Publish Portfolio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--shell-border)] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <AppIcon name="public" size={20} className="text-[var(--shell-text)]" />
              <h2 className="text-base font-semibold text-[var(--shell-text)]">
                Publish Portfolio Website
              </h2>
            </div>
            <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
              Edit freely in Design OS, then publish a clean public snapshot whenever you&apos;re ready.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish panel"
            className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer shrink-0"
          >
            <AppIcon name="close" size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-[var(--shell-border)] flex items-center gap-1 shrink-0 overflow-x-auto no-scrollbar">
          {([
            { id: 'overview', label: 'Overview & Publish', icon: 'rocket_launch' },
            { id: 'profile', label: 'Site Details', icon: 'person' },
            { id: 'content', label: `Sections & Items (${totalSelected})`, icon: 'checklist' },
          ] as { id: PublishTab; label: string; icon: string }[]).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shell-focus h-10 px-3 inline-flex items-center gap-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[var(--shell-accent)] text-[var(--shell-text)]'
                    : 'border-transparent text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                }`}
              >
                <AppIcon name={t.icon} size={16} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'overview' && (
            <>
              {/* Status Card */}
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--shell-text)]">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        !isPublished
                          ? 'bg-neutral-400'
                          : hasUnpublishedChanges
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                    {!isPublished
                      ? 'Not published yet'
                      : hasUnpublishedChanges
                      ? `Live v${publishedVersion} · Unpublished changes ready`
                      : `Live & up to date · v${publishedVersion}`}
                  </div>
                  <p className="text-[11px] text-[var(--shell-text-muted)]">
                    Last published: {formatPublishedDate(publishedAtIso)} · Snapshot size: {sizeKb} KB / {maxKb} KB
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onPreviewDraft}
                    className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <AppIcon name="visibility" size={16} />
                    Preview draft
                  </button>
                  {isPublished && (
                    <button
                      type="button"
                      onClick={onViewLive}
                      className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <AppIcon name="open_in_new" size={16} />
                      View live
                    </button>
                  )}
                </div>
              </div>

              {/* Counts Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Projects', count: previewStats.payload.stats.projects, icon: 'folder_open' },
                  { label: 'AI Studio', count: previewStats.payload.stats.apps, icon: 'auto_awesome' },
                  { label: 'Design Systems', count: previewStats.payload.stats.designSystems, icon: 'layers' },
                  { label: 'Workflows', count: previewStats.payload.stats.workflows, icon: 'account_tree' },
                  { label: 'Skills', count: previewStats.payload.stats.skills, icon: 'psychology' },
                  { label: 'Tools', count: previewStats.payload.stats.tools, icon: 'build' },
                  { label: 'Notes', count: previewStats.payload.stats.knowledge, icon: 'menu_book' },
                  { label: 'Resources', count: previewStats.payload.stats.resources, icon: 'bookmarks' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-[var(--shell-text-muted)] truncate">{stat.label}</p>
                      <p className="text-lg font-semibold font-mono-tabular text-[var(--shell-text)] leading-tight">
                        {stat.count}
                      </p>
                    </div>
                    <AppIcon name={stat.icon} size={16} className="text-[var(--shell-text-muted)] shrink-0" />
                  </div>
                ))}
              </div>

              {previewStats.oversized && (
                <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AppIcon name="error" size={16} className="shrink-0 mt-0.5" />
                  <span>
                    This snapshot is {sizeKb} KB, above the {maxKb} KB limit. Turn off Knowledge notes or uncheck a few items in Sections &amp; Items.
                  </span>
                </div>
              )}

              {totalSelected === 0 && (
                <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AppIcon name="info" size={16} className="shrink-0 mt-0.5" />
                  <span>
                    No portfolio items are selected yet (imported Notion items default to Private). Open <strong>Sections &amp; Items</strong> to choose what visitors see on your live portfolio.
                  </span>
                </div>
              )}

              {/* URLs & Custom Domain Readiness */}
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--shell-text)]">
                  Public URL &amp; Custom Domain Setup
                </p>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--shell-surface-subtle)]/70 border border-[var(--shell-border)]">
                    <div className="min-w-0">
                      <p className="text-[10px] text-[var(--shell-text-muted)]">Public Portfolio View (visitors see this)</p>
                      <p className="font-mono-tabular text-[var(--shell-text)] truncate">{publicUrl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(publicUrl, 'public portfolio URL')}
                      className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] font-medium cursor-pointer shrink-0 inline-flex items-center gap-1"
                    >
                      <AppIcon name="content_copy" size={16} />
                      Copy
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--shell-surface-subtle)]/70 border border-[var(--shell-border)]">
                    <div className="min-w-0">
                      <p className="text-[10px] text-[var(--shell-text-muted)]">Owner Editor Sign-In</p>
                      <p className="font-mono-tabular text-[var(--shell-text)] truncate">{loginUrl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(loginUrl, 'owner login URL')}
                      className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[11px] font-medium cursor-pointer shrink-0 inline-flex items-center gap-1"
                    >
                      <AppIcon name="content_copy" size={16} />
                      Copy
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--shell-text-muted)] leading-relaxed">
                  When you attach a custom domain to this deployed app, visitors land directly on your published portfolio at the root domain—no login needed. To edit later, click <strong>Owner Login</strong> in the footer (or visit <code>/login</code>), make changes, and hit <strong>Publish</strong>.
                </p>
              </div>

              {/* Unpublish option */}
              {isPublished && (
                <div className="pt-2 border-t border-[var(--shell-border)] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-[var(--shell-text-muted)]">
                    Need to temporarily hide your public site? Your workspace data stays untouched.
                  </p>
                  {confirmUnpublish ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmUnpublish(false)}
                        className="shell-focus h-8 px-3 rounded-md border border-[var(--shell-border)] text-xs text-[var(--shell-text-secondary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={unpublishing}
                        onClick={() => {
                          setConfirmUnpublish(false);
                          onUnpublish();
                        }}
                        className="shell-focus h-8 px-3 rounded-md bg-red-600 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                      >
                        {unpublishing ? 'Unpublishing…' : 'Confirm unpublish'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmUnpublish(true)}
                      className="shell-focus h-8 px-3 rounded-md border border-red-300 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      Unpublish site
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="pub-name" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                    Display name
                  </label>
                  <input
                    id="pub-name"
                    type="text"
                    maxLength={100}
                    value={settings.displayName}
                    onChange={(e) => onUpdateSettings({ ...settings, displayName: e.target.value })}
                    className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                </div>
                <div>
                  <label htmlFor="pub-role" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                    Role / Title
                  </label>
                  <input
                    id="pub-role"
                    type="text"
                    maxLength={120}
                    value={settings.role}
                    onChange={(e) => onUpdateSettings({ ...settings, role: e.target.value })}
                    className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pub-headline" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                  Hero headline
                </label>
                <input
                  id="pub-headline"
                  type="text"
                  maxLength={200}
                  value={settings.headline}
                  onChange={(e) => onUpdateSettings({ ...settings, headline: e.target.value })}
                  className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                />
              </div>

              <div>
                <label htmlFor="pub-bio" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                  Short bio
                </label>
                <textarea
                  id="pub-bio"
                  rows={3}
                  maxLength={1200}
                  value={settings.bio}
                  onChange={(e) => onUpdateSettings({ ...settings, bio: e.target.value })}
                  className="shell-focus w-full px-3 py-2 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="pub-location" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                    Location
                  </label>
                  <input
                    id="pub-location"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Bengaluru, India"
                    value={settings.location}
                    onChange={(e) => onUpdateSettings({ ...settings, location: e.target.value })}
                    className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                </div>
                <div>
                  <label htmlFor="pub-avail" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                    Availability
                  </label>
                  <input
                    id="pub-avail"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Open to roles"
                    value={settings.availability}
                    onChange={(e) => onUpdateSettings({ ...settings, availability: e.target.value })}
                    className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                </div>
                <div>
                  <label htmlFor="pub-email" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1">
                    Public contact email
                  </label>
                  <input
                    id="pub-email"
                    type="email"
                    maxLength={160}
                    placeholder="you@domain.com"
                    value={settings.contactEmail}
                    onChange={(e) => onUpdateSettings({ ...settings, contactEmail: e.target.value })}
                    className="shell-focus w-full h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                </div>
              </div>

              {/* Social Links */}
              <div className="pt-3 border-t border-[var(--shell-border)] space-y-2.5">
                <p className="text-xs font-semibold text-[var(--shell-text)]">Social &amp; External Links</p>
                {settings.socialLinks.length > 0 && (
                  <div className="space-y-1.5">
                    {settings.socialLinks.map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-[var(--shell-text)]">{link.label}</span>
                          <span className="text-[var(--shell-text-muted)] ml-2 truncate">{link.url}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              socialLinks: settings.socialLinks.filter((x) => x.id !== link.id),
                            })
                          }
                          aria-label={`Remove ${link.label}`}
                          className="shell-focus text-[var(--shell-text-muted)] hover:text-red-600 cursor-pointer shrink-0"
                        >
                          <AppIcon name="delete" size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Label (e.g. LinkedIn)"
                    value={newSocialLabel}
                    onChange={(e) => setNewSocialLabel(e.target.value)}
                    className="sm:col-span-4 shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={newSocialUrl}
                    onChange={(e) => setNewSocialUrl(e.target.value)}
                    className="sm:col-span-6 shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSocial}
                    className="sm:col-span-2 shell-focus h-9 px-3 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)] text-xs font-medium text-[var(--shell-text)] hover:opacity-90 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'content' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--shell-border)]">
                <p className="text-xs text-[var(--shell-text-secondary)]">
                  Pick exactly which sections and items appear publicly. Items marked <strong>Private</strong> stay hidden unless you explicitly check them.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => applyPresetSelection('public-only')}
                    className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] text-[11px] font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
                  >
                    Public only
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetSelection('all-active')}
                    className="shell-focus h-7 px-2.5 rounded border border-[var(--shell-border)] text-[11px] font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] cursor-pointer"
                  >
                    Select all active
                  </button>
                </div>
              </div>

              {/* Section Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SECTION_META.map((sec) => (
                  <label
                    key={sec.key}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 text-xs cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-[var(--shell-text)]">
                      <AppIcon name={sec.icon} size={16} className="text-[var(--shell-text-muted)]" />
                      {sec.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.sections[sec.key]}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          sections: { ...settings.sections, [sec.key]: e.target.checked },
                        })
                      }
                      className="w-4 h-4 accent-neutral-900 dark:accent-neutral-100"
                    />
                  </label>
                ))}
              </div>

              {/* Per-item pickers */}
              {(
                [
                  {
                    sectionKey: 'projects' as const,
                    label: 'Projects & Case Studies',
                    field: 'selectedProjectIds' as const,
                    items: workspace.projects
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                  {
                    sectionKey: 'aiStudio' as const,
                    label: 'AI Studio',
                    field: 'selectedAppIds' as const,
                    items: workspace.applications
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                  {
                    sectionKey: 'designSystems' as const,
                    label: 'Design Systems',
                    field: 'selectedSystemIds' as const,
                    items: designSystems
                      .filter((p) => !p.archived)
                      .map((p) => ({ id: p.id, title: p.brief.name, meta: p.brief.productType })),
                  },
                  {
                    sectionKey: 'workflows' as const,
                    label: 'Workflows',
                    field: 'selectedWorkflowIds' as const,
                    items: workspace.workflows
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                  {
                    sectionKey: 'skills' as const,
                    label: 'Skills',
                    field: 'selectedSkillIds' as const,
                    items: workspace.skills
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                  {
                    sectionKey: 'skills' as const,
                    label: 'Tools',
                    field: 'selectedToolIds' as const,
                    items: workspace.tools
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                  {
                    sectionKey: 'knowledge' as const,
                    label: 'Knowledge Notes',
                    field: 'selectedKnowledgeIds' as const,
                    items: workspace.knowledge
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                  {
                    sectionKey: 'resources' as const,
                    label: 'Resources',
                    field: 'selectedResourceIds' as const,
                    items: workspace.resources
                      .filter((i) => i.status !== 'archived')
                      .map((i) => ({ id: i.id, title: i.title, meta: i.visibility })),
                  },
                ]
              )
                .filter((group) => settings.sections[group.sectionKey] && group.items.length > 0)
                .map((group) => (
                  <div key={group.label} className="space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--shell-text)]">{group.label}</p>
                    <div className="rounded-lg border border-[var(--shell-border)] divide-y divide-[var(--shell-border)] max-h-48 overflow-y-auto">
                      {group.items.map((item) => {
                        const checked = effectiveSelections[group.field].includes(item.id);
                        return (
                          <label
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[var(--shell-surface-subtle)]/50 cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleItem(group.field, item.id)}
                                className="w-3.5 h-3.5 accent-neutral-900 dark:accent-neutral-100 shrink-0"
                              />
                              <span className="text-[var(--shell-text)] truncate">{item.title}</span>
                            </span>
                            <span className="text-[10px] text-[var(--shell-text-muted)] capitalize shrink-0">
                              {item.meta}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-[var(--shell-text-muted)]">
            Publishing replaces the live snapshot immediately for all visitors.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="shell-focus h-9 px-3.5 rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={publishing || previewStats.oversized}
              onClick={onPublish}
              className="shell-focus h-9 px-4 rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {publishing ? (
                <>
                  <AppIcon name="progress_activity" size={16} className="animate-spin" />
                  Publishing…
                </>
              ) : (
                <>
                  <AppIcon name="public" size={16} />
                  {isPublished ? 'Publish changes' : 'Publish Live'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
