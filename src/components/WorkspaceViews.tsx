import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  FileText,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { runAcceptanceTests } from '../engine/acceptanceTests';
import { CURATED_FONTS, normalizeHex, SCALE_STEPS } from '../engine/colorEngine';
import {
  downloadTextFile,
  ExportFormat,
  ExportScope,
  generateExportContent,
} from '../engine/exporters';
import {
  buildFigmaSvgSpecSheet,
  downloadFigmaPluginZip,
} from '../engine/figmaExporter';
import {
  buildAndroidColorsXml,
  buildComposeTheme,
  buildSwiftUITheme,
  downloadCompleteSystemZip,
  downloadMasterDocFile,
} from '../engine/nativeExporters';
import { downloadDesignSystemPdf } from '../engine/pdfExporter';
import { diffManifests } from '../engine/scopeResolver';
import { LogoAndFontsPanel, TrendIntakePanel } from './BrandExtras';
import type {
  BrandConfig,
  CornerStyle,
  DensityMode,
  IconStyle,
  LibraryCategory,
  Project,
  StylePreset,
  ThemeMode,
  TokenBundle,
} from '../types/system';

/* =========================================================================
   1. PROJECT OVERVIEW
   ========================================================================= */
export const ProjectOverviewView: React.FC<{
  project: Project;
  tokens: TokenBundle;
  onEditScope: () => void;
  onNavigate: (view: string) => void;
  onOpenComponent: (id: string) => void;
}> = ({ project, tokens, onEditScope, onNavigate, onOpenComponent }) => {
  const activeVersion = project.versions.find((v) => v.id === project.activeVersionId);
  const categories: LibraryCategory[] = ['Foundations', 'Controls', 'Navigation', 'Feedback & Data'];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--shell-border)]">
        <div>
          <p className="text-xs text-[var(--shell-text-muted)]">
            {project.brief.client || 'Internal'} · Version {activeVersion?.versionNumber ?? '1.0.0'} · Rev {project.revision}
            {project.hasUnsavedDraft ? ' · Draft changes pending' : ''}
          </p>
          <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight mt-1">{project.brief.name}</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1.5 max-w-2xl">
            {project.brief.description || project.brief.productBrief || 'Isolated project design system workspace.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onEditScope}
            className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Edit scope
          </button>
          <button
            type="button"
            onClick={() => onNavigate('export')}
            className="shell-focus h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90"
          >
            Export handoff
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Key metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Target Platforms', value: project.manifest.platforms.map((p) => p[0].toUpperCase() + p.slice(1)).join(' + '), sub: project.manifest.mobileOS ? `OS: ${project.manifest.mobileOS}` : `${project.manifest.webViewports.length} viewports` },
          { label: 'Approved Components', value: String(project.manifest.countsByPlatform.total), sub: `${project.manifest.countsByPlatform.excluded} excluded` },
          { label: 'Shared vs Specific', value: `${project.manifest.countsByPlatform.shared}`, sub: `${project.manifest.countsByPlatform.webOnly} web · ${project.manifest.countsByPlatform.mobileOnly} mobile` },
          { label: 'Resolved Tokens', value: String(project.manifest.resolvedTokenIds.length), sub: `Hash ${project.manifest.deterministicHash}` },
          { label: 'AA Contrast Pass', value: `${tokens.meta.passRate}%`, sub: `${project.brand.themes.length} theme mode(s)` },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)]">
            <p className="text-xs text-[var(--shell-text-muted)]">{stat.label}</p>
            <p className="mt-1.5 text-xl font-semibold font-mono-tabular text-[var(--shell-text)]">{stat.value}</p>
            <p className="mt-0.5 text-[11px] text-[var(--shell-text-muted)] truncate">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Category inventory overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const items = project.manifest.included.filter((i) => i.category === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat} className="p-5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)]">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
                <h2 className="text-sm font-semibold">{cat}</h2>
                <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">{items.length}</span>
              </div>
              <ul className="mt-3 divide-y divide-[var(--shell-border)] text-xs">
                {items.map((item) => (
                  <li key={item.componentId} className="py-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenComponent(item.componentId)}
                      className="shell-focus font-medium text-[var(--shell-text)] hover:underline underline-offset-2 text-left"
                    >
                      {item.name}
                    </button>
                    <span className="text-[11px] text-[var(--shell-text-muted)] shrink-0">
                      {item.platforms.join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   2. THEME EDITOR
   ========================================================================= */
export const ThemeEditorView: React.FC<{
  brand: BrandConfig;
  tokens: TokenBundle;
  onChangeBrand: (next: BrandConfig) => void;
  onCommitVersion: (note: string) => void;
}> = ({ brand, tokens, onChangeBrand, onCommitVersion }) => {
  const [hexInput, setHexInput] = useState(brand.primaryHex);
  const [hexErr, setHexErr] = useState<string | null>(null);
  const [commitNote, setCommitNote] = useState('');
  const [themeTab, setThemeTab] = useState<'tokens' | 'brand-assets' | 'trend-intake'>('tokens');

  const availableFonts = [
    ...(brand.customFonts ?? []).map((f) => ({ name: f.name, custom: true })),
    ...CURATED_FONTS.map((f) => ({ name: f.name, custom: false })),
  ];

  const handlePrimary = (val: string) => {
    setHexInput(val);
    const norm = normalizeHex(val);
    if (!norm) {
      setHexErr('Enter a valid 3- or 6-digit HEX value.');
    } else {
      setHexErr(null);
      onChangeBrand({ ...brand, primaryHex: norm });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Theme editor</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1">
            Updates flow instantly to every component specimen and export inside this project. The platform chrome remains monochrome.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={brand.applyBrandToPreviews}
            onChange={(e) => onChangeBrand({ ...brand, applyBrandToPreviews: e.target.checked })}
            className="w-4 h-4 accent-zinc-900 dark:accent-zinc-100"
          />
          Apply brand to previews
        </label>
      </div>

      {/* Underline tabs */}
      <div role="tablist" className="flex gap-6 border-b border-[var(--shell-border)]">
        {([
          { id: 'tokens', label: 'Tokens & Palette' },
          { id: 'brand-assets', label: `Logo & Fonts${brand.customFonts?.length ? ` (${brand.customFonts.length})` : ''}` },
          { id: 'trend-intake', label: `Trend Intake${brand.savedPresets?.length ? ` (${brand.savedPresets.length})` : ''}` },
        ] as const).map((tab) => {
          const active = themeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setThemeTab(tab.id)}
              className={`shell-focus pb-2.5 text-xs font-medium border-b-2 transition-colors ${
                active
                  ? 'border-[var(--shell-accent)] text-[var(--shell-text)]'
                  : 'border-transparent text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {themeTab === 'brand-assets' && (
        <LogoAndFontsPanel brand={brand} onChangeBrand={onChangeBrand} />
      )}

      {themeTab === 'trend-intake' && (
        <TrendIntakePanel brand={brand} onChangeBrand={onChangeBrand} />
      )}

      {themeTab === 'tokens' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-5">
          <div>
            <label htmlFor="te-primary" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
              Primary brand color
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                aria-label="Primary color picker"
                value={brand.primaryHex}
                onChange={(e) => handlePrimary(e.target.value)}
                className="w-10 h-10 p-0.5 rounded border border-[var(--shell-border-strong)] bg-transparent cursor-pointer"
              />
              <input
                id="te-primary"
                type="text"
                value={hexInput}
                onChange={(e) => handlePrimary(e.target.value)}
                className="shell-focus h-10 w-32 px-3 text-sm font-mono-tabular rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              />
              <span className="text-xs text-[var(--shell-text-muted)]">Step {tokens.meta.lockedPrimaryStep}</span>
            </div>
            {hexErr && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{hexErr}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="te-hfont" className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">Heading font</label>
              <select
                id="te-hfont"
                value={brand.headingFont}
                onChange={(e) => onChangeBrand({ ...brand, headingFont: e.target.value })}
                className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                {availableFonts.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name}{f.custom ? ' (Custom)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="te-bfont" className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">Body font</label>
              <select
                id="te-bfont"
                value={brand.bodyFont}
                onChange={(e) => onChangeBrand({ ...brand, bodyFont: e.target.value })}
                className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                {availableFonts.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name}{f.custom ? ' (Custom)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="te-radius" className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">Corner style</label>
              <select
                id="te-radius"
                value={brand.cornerStyle}
                onChange={(e) => onChangeBrand({ ...brand, cornerStyle: e.target.value as CornerStyle })}
                className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="none">None</option>
                <option value="sharp">Sharp</option>
                <option value="soft">Soft</option>
                <option value="rounded">Rounded</option>
                <option value="full">Full</option>
              </select>
            </div>
            <div>
              <label htmlFor="te-density" className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">Density</label>
              <select
                id="te-density"
                value={brand.density}
                onChange={(e) => onChangeBrand({ ...brand, density: e.target.value as DensityMode })}
                className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="compact">Compact</option>
                <option value="regular">Regular</option>
                <option value="spacious">Spacious</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="te-preset" className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">Style preset</label>
              <select
                id="te-preset"
                value={brand.stylePreset}
                onChange={(e) => onChangeBrand({ ...brand, stylePreset: e.target.value as StylePreset })}
                className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="clean-enterprise">Clean Enterprise</option>
                <option value="material">Material</option>
                <option value="liquid-glass">Liquid Glass</option>
                <option value="minimal">Minimal</option>
                <option value="bold">Bold</option>
              </select>
            </div>
            <div>
              <label htmlFor="te-icon" className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">Icon style</label>
              <select
                id="te-icon"
                value={brand.iconStyle}
                onChange={(e) => onChangeBrand({ ...brand, iconStyle: e.target.value as IconStyle })}
                className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="rounded">Rounded</option>
                <option value="outlined">Outlined</option>
                <option value="sharp">Sharp</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--shell-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={brand.rtl}
              onChange={(e) => onChangeBrand({ ...brand, rtl: e.target.checked })}
              className="w-4 h-4 accent-zinc-900 dark:accent-zinc-100"
            />
            Preview Right-to-Left (RTL) layout direction
          </label>

          <div className="pt-4 border-t border-[var(--shell-border)] flex gap-2">
            <input
              type="text"
              value={commitNote}
              onChange={(e) => setCommitNote(e.target.value)}
              placeholder="Snapshot note (e.g. Updated brand hue)"
              className="shell-focus flex-1 h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
            />
            <button
              type="button"
              onClick={() => {
                onCommitVersion(commitNote.trim() || 'Theme customization snapshot');
                setCommitNote('');
              }}
              className="shell-focus h-9 px-3.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] whitespace-nowrap"
            >
              Save version
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {([
            { name: 'Primary', scale: tokens.primitives.primary, lock: tokens.meta.lockedPrimaryStep },
            { name: 'Secondary (auto +30°)', scale: tokens.primitives.secondary, lock: tokens.meta.lockedSecondaryStep },
            { name: 'Brand-tinted neutral', scale: tokens.primitives.neutral },
          ]).map((row) => (
            <div key={row.name} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5">
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className="font-semibold">{row.name}</span>
                {row.lock && <span className="text-[var(--shell-text-muted)]">Exact HEX locked at {row.lock}</span>}
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
                {SCALE_STEPS.map((st) => (
                  <div key={st}>
                    <div
                      className="h-10 rounded"
                      style={{ backgroundColor: row.scale[st], border: '1px solid rgba(128,128,128,0.18)' }}
                      title={`${st}: ${row.scale[st]}`}
                    />
                    <div className="mt-1 text-[10px] font-mono-tabular text-[var(--shell-text-muted)] leading-tight">
                      <span className="block font-medium text-[var(--shell-text)]">{st}{row.lock === st ? '*' : ''}</span>
                      <span className="block truncate">{row.scale[st]}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  );
};

/* =========================================================================
   3. ACCESSIBILITY REPORT
   ========================================================================= */
export const AccessibilityReportView: React.FC<{ project: Project; tokens: TokenBundle }> = ({
  project,
  tokens,
}) => {
  const [themeTab, setThemeTab] = useState<ThemeMode>('light');
  const checks = tokens.contrastReport[themeTab];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Accessibility report</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1">
            Computed WCAG 2.2 AA contrast verification across semantic token pairs. Pass rate: <strong className="font-mono-tabular">{tokens.meta.passRate}%</strong>.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
          {(['light', 'dark', 'high-contrast'] as ThemeMode[]).map((tm) => (
            <button
              key={tm}
              type="button"
              onClick={() => setThemeTab(tm)}
              className={`shell-focus px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
                themeTab === tm ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
              }`}
            >
              {tm.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)] font-medium">
                <th className="py-3 px-4">Token Pair</th>
                <th className="py-3 px-3">Sample</th>
                <th className="py-3 px-3">Foreground / Background</th>
                <th className="py-3 px-3 text-right">Ratio</th>
                <th className="py-3 px-3 text-right">Target</th>
                <th className="py-3 px-4 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--shell-border)]">
              {checks.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-medium">{c.label}</td>
                  <td className="py-3 px-3">
                    <span
                      className="inline-block px-2.5 py-0.5 rounded font-medium"
                      style={{ backgroundColor: c.backgroundHex, color: c.foregroundHex, border: '1px solid rgba(128,128,128,0.22)' }}
                    >
                      Aa
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono-tabular text-[11px] text-[var(--shell-text-muted)]">
                    {c.foregroundHex} / {c.backgroundHex}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular font-medium">{c.ratio}:1</td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-[var(--shell-text-muted)]">≥ {c.required}:1</td>
                  <td className={`py-3 px-4 text-right font-semibold ${c.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {c.passed ? 'Pass' : 'Fail'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-[var(--shell-text-muted)]">
        Target platform rules applied: {project.manifest.platforms.includes('mobile') ? `minimum touch targets ${project.manifest.mobileOS === 'ios' ? '44pt (iOS)' : '48dp (Android)'}` : 'minimum web target 24px (44px on mobile web viewports)'}. Real screen reader testing remains a manual gate.
      </p>
    </div>
  );
};

/* =========================================================================
   4. VERSIONS & DIFFS
   ========================================================================= */
export const VersionsView: React.FC<{
  project: Project;
  onSaveVersion: (note: string) => void;
  onRestoreVersion: (versionId: string) => void;
}> = ({ project, onSaveVersion, onRestoreVersion }) => {
  const [note, setNote] = useState('');
  const ordered = [...project.versions].reverse();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Versions & snapshots</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1">
            Approved snapshots are immutable. Exports tie to the active version rather than unapproved drafts.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Release note…"
            className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] w-48"
          />
          <button
            type="button"
            onClick={() => {
              onSaveVersion(note.trim() || 'Manual approved snapshot');
              setNote('');
            }}
            className="shell-focus h-9 px-4 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] whitespace-nowrap"
          >
            Save snapshot
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {ordered.map((ver, idx) => {
          const prev = ordered[idx + 1];
          const diff = diffManifests(prev?.manifest, ver.manifest);
          const isActive = ver.id === project.activeVersionId;
          return (
            <div key={ver.id} className="p-5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">
                  v{ver.versionNumber}{' '}
                  <span className="font-normal text-xs text-[var(--shell-text-muted)]">
                    · Rev {ver.revision} · {isActive ? 'Active snapshot' : 'Archived snapshot'} · {new Date(ver.createdAt).toLocaleString()}
                  </span>
                </p>
                <p className="text-xs text-[var(--shell-text-secondary)] mt-1">{ver.note}</p>
                <p className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] mt-1.5">
                  {ver.componentCount} components · {ver.tokenCount} tokens · {ver.passRate}% AA · Hash {ver.manifest.deterministicHash}
                  {prev && ` · Δ +${diff.added.length} / −${diff.removed.length}`}
                </p>
              </div>
              {!isActive && (
                <button
                  type="button"
                  onClick={() => onRestoreVersion(ver.id)}
                  className="shell-focus self-start sm:self-center h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)] whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore as draft
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   5. EXPORT CENTER
   ========================================================================= */
type ExtendedExportFormat = ExportFormat | 'figma-svg' | 'swiftui' | 'compose' | 'android-xml';

export const ExportCenterView: React.FC<{ project: Project }> = ({ project }) => {
  const [format, setFormat] = useState<ExtendedExportFormat>('figma-svg');
  const [scope, setScope] = useState<ExportScope>('project');
  const [category, setCategory] = useState<LibraryCategory>('Foundations');
  const [componentId, setComponentId] = useState<string>(project.manifest.included[0]?.componentId ?? '');
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<'pdf' | 'figma-plugin' | 'system-zip' | null>(null);
  const [svgViewMode, setSvgViewMode] = useState<'visual' | 'source'>('visual');
  const [bundleNotice, setBundleNotice] = useState<string | null>(null);

  const hasMobile = project.manifest.platforms.includes('mobile');
  const safeName = project.brief.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';

  const exportObj = useMemo(() => {
    if (format === 'figma-svg') {
      return { content: buildFigmaSvgSpecSheet(project), filename: `${safeName}.figma-spec-sheet.svg`, mime: 'image/svg+xml' };
    }
    if (format === 'swiftui') {
      return { content: buildSwiftUITheme(project), filename: `${safeName}.Theme.swift`, mime: 'text/plain' };
    }
    if (format === 'compose') {
      return { content: buildComposeTheme(project), filename: `${safeName}.Theme.kt`, mime: 'text/plain' };
    }
    if (format === 'android-xml') {
      return { content: buildAndroidColorsXml(project), filename: `${safeName}.colors.xml`, mime: 'application/xml' };
    }
    return generateExportContent(project, format, scope, category, componentId);
  }, [project, format, scope, category, componentId, safeName]);

  const svgPreviewDataUrl = useMemo(() => {
    if (format !== 'figma-svg') return null;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(exportObj.content)}`;
  }, [format, exportObj.content]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(exportObj.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownloadPdf = () => {
    setBusyAction('pdf');
    setBundleNotice(null);
    try {
      const size = downloadDesignSystemPdf(project);
      setBundleNotice(`Downloaded PDF specification (${(size / 1024).toFixed(1)} KB) with color swatches, scoped inventory, and WCAG AA audit.`);
    } catch (err) {
      setBundleNotice(err instanceof Error ? err.message : 'Failed to generate PDF document.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadFigmaPlugin = async () => {
    setBusyAction('figma-plugin');
    setBundleNotice(null);
    try {
      const { size, filename } = await downloadFigmaPluginZip(project);
      setBundleNotice(`Downloaded ${filename} (${(size / 1024).toFixed(1)} KB). Open Figma Desktop → Plugins → Development → Import plugin from manifest.`);
    } catch (err) {
      setBundleNotice(err instanceof Error ? err.message : 'Failed to package Figma plugin.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadZip = async () => {
    setBusyAction('system-zip');
    setBundleNotice(null);
    try {
      const size = await downloadCompleteSystemZip(project);
      setBundleNotice(`Downloaded complete system ZIP (${(size / 1024).toFixed(1)} KB)${hasMobile ? ' including native mobile files.' : ' (native mobile files omitted for web-only scope).'}`);
    } catch (err) {
      setBundleNotice(err instanceof Error ? err.message : 'Failed to build ZIP bundle.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadJson = () => {
    const out = generateExportContent(project, 'figma-handoff-json', 'project');
    downloadTextFile(out.content, out.filename, out.mime);
    setBundleNotice(`Downloaded ${out.filename} (5-collection uds.figma-handoff.v1 JSON).`);
  };

  const handleDownloadMarkdown = () => {
    const out = generateExportContent(project, 'markdown-report', 'project');
    downloadTextFile(out.content, out.filename, out.mime);
    setBundleNotice(`Downloaded ${out.filename} documentation & accessibility report.`);
  };

  const handleDownloadSvg = () => {
    const svg = buildFigmaSvgSpecSheet(project);
    const filename = `${safeName}.figma-spec-sheet.svg`;
    downloadTextFile(svg, filename, 'image/svg+xml');
    setBundleNotice(`Downloaded ${filename}. Drag this file directly onto any Figma canvas to inspect editable vector layers.`);
  };

  const handleDownloadMasterDoc = async () => {
    try {
      const res = await fetch('/UNIVERSAL_SMART_DESIGN_SYSTEM_MASTER_DOC.md');
      if (!res.ok) throw new Error('Master document not found.');
      const text = await res.text();
      downloadMasterDocFile(text);
    } catch {
      setBundleNotice('Could not download master document.');
    }
  };

  const quickExports = [
    {
      id: 'pdf',
      title: 'PDF Specification',
      ext: '.pdf',
      desc: 'Formatted A4 document with visual color ramps, typography, inventory, and WCAG AA audit.',
      icon: <FileText className="w-4 h-4" />,
      actionLabel: busyAction === 'pdf' ? 'Generating…' : 'Download PDF',
      onClick: handleDownloadPdf,
      busy: busyAction === 'pdf',
      primary: false,
    },
    {
      id: 'json',
      title: 'JSON Token Handoff',
      ext: '.json',
      desc: '5-collection uds.figma-handoff.v1 manifest with Primitive, Semantic, Device & Density tokens.',
      icon: <FileJson className="w-4 h-4" />,
      actionLabel: 'Download JSON',
      onClick: handleDownloadJson,
      busy: false,
      primary: false,
    },
    {
      id: 'md',
      title: 'Markdown Report',
      ext: '.md',
      desc: 'Clean project documentation with component table and contrast verification results.',
      icon: <FileCode2 className="w-4 h-4" />,
      actionLabel: 'Download MD',
      onClick: handleDownloadMarkdown,
      busy: false,
      primary: false,
    },
    {
      id: 'svg',
      title: 'Figma Vector Sheet',
      ext: '.svg',
      desc: 'Drag & drop directly onto any Figma canvas — no plugin needed. Editable swatches & cards.',
      icon: <Layers className="w-4 h-4" />,
      actionLabel: 'Download SVG',
      onClick: handleDownloadSvg,
      busy: false,
      primary: false,
    },
    {
      id: 'figma-plugin',
      title: 'M3-Style Figma Kit Plugin',
      ext: '.zip',
      desc: 'Builds 5 pages in Figma Desktop: Cover, Foundations, bound Variables, Styles & real Variant ComponentSets (Button 30x, Text Field 5x, Switch, Badge, Alert).',
      icon: <Layers className="w-4 h-4" />,
      actionLabel: busyAction === 'figma-plugin' ? 'Packaging…' : 'Download Kit Plugin',
      onClick: handleDownloadFigmaPlugin,
      busy: busyAction === 'figma-plugin',
      primary: true,
    },
    {
      id: 'zip',
      title: 'Complete System ZIP',
      ext: '.zip',
      desc: `Full code handoff: tokens, docs, starter React .tsx files${hasMobile ? ', SwiftUI & Compose' : ''}.`,
      icon: <FileArchive className="w-4 h-4" />,
      actionLabel: busyAction === 'system-zip' ? 'Bundling…' : 'Download ZIP',
      onClick: handleDownloadZip,
      busy: busyAction === 'system-zip',
      primary: false,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Export center</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1">
            Export PDF docs, JSON tokens, Markdown reports, drag-and-drop Figma SVG sheets, an M3-style Figma Kit Plugin, and full code bundles.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadMasterDoc}
          className="shell-focus self-start sm:self-center h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)] whitespace-nowrap"
        >
          <FileText className="w-3.5 h-3.5" />
          Download master doc (.md)
        </button>
      </div>

      {/* Honest Figma .fig explanation */}
      <div className="p-4 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 text-xs text-[var(--shell-text-secondary)] leading-relaxed">
        <strong className="text-[var(--shell-text)]">How to get a genuine native <code className="font-mono-tabular">.fig</code> file:</strong>{' '}
        Figma’s <code className="font-mono-tabular">.fig</code> binary format is closed and proprietary, so no browser app can write a valid <code className="font-mono-tabular">.fig</code> directly without Figma rejecting it. Instead, download{' '}
        <strong className="text-[var(--shell-text)]">M3-Style Figma Kit Plugin (.zip)</strong> → import <code className="font-mono-tabular">manifest.json</code> in Figma Desktop → run it to generate 5 pages of real bound Variables, Styles &amp; Variant ComponentSets → click{' '}
        <strong className="text-[var(--shell-text)]">File → Save local copy…</strong> in Figma to save a 100% genuine <code className="font-mono-tabular">.fig</code> file! Or drag{' '}
        <strong className="text-[var(--shell-text)]">Figma Vector Sheet (.svg)</strong> straight onto any canvas with zero setup.
      </div>

      {/* 1-click Multi-Format Download Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quickExports.map((card) => (
          <div
            key={card.id}
            className="p-5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[var(--shell-text)]">
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  {card.icon}
                  {card.title}
                </span>
                <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">{card.ext}</span>
              </div>
              <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{card.desc}</p>
            </div>
            <button
              type="button"
              disabled={card.busy}
              onClick={card.onClick}
              className={`shell-focus h-9 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-md transition-opacity disabled:opacity-50 ${
                card.primary
                  ? 'bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90'
                  : 'border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)]'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              {card.actionLabel}
            </button>
          </div>
        ))}
      </div>

      {bundleNotice && (
        <p className="text-xs text-emerald-700 dark:text-emerald-400">{bundleNotice}</p>
      )}

      {/* Format Inspector & Live Preview */}
      <div className="pt-2 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor="exp-format" className="block text-xs text-[var(--shell-text-muted)] mb-1">Inspect & preview format</label>
              <select
                id="exp-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ExtendedExportFormat)}
                className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
              >
                <option value="figma-svg">Figma Vector Spec Sheet (.svg)</option>
                <option value="figma-handoff-json">Figma Handoff Manifest (uds.figma-handoff.v1 .json)</option>
                <option value="dtcg-tokens-json">DTCG Design Tokens (.json)</option>
                <option value="markdown-report">Documentation & Accessibility Report (.md)</option>
                <option value="css-variables">CSS Custom Properties (.css)</option>
                <option value="tailwind-config">Tailwind v4 @theme snippet</option>
                <option value="react-theme">React Theme TypeScript (.ts)</option>
                {hasMobile && (
                  <>
                    <option value="swiftui">SwiftUI Theme (Theme.swift)</option>
                    <option value="compose">Jetpack Compose Theme (Theme.kt)</option>
                    <option value="android-xml">Android Color Resources (colors.xml)</option>
                  </>
                )}
              </select>
            </div>

            {format === 'figma-svg' && (
              <div className="inline-flex p-1 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
                {(['visual', 'source'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSvgViewMode(mode)}
                    className={`shell-focus px-3 py-1 text-xs font-medium rounded-md capitalize ${
                      svgViewMode === mode
                        ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                        : 'text-[var(--shell-text-muted)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            )}

            {format === 'figma-handoff-json' && (
              <>
                <div>
                  <label htmlFor="exp-scope" className="block text-xs text-[var(--shell-text-muted)] mb-1">Scope</label>
                  <select
                    id="exp-scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value as ExportScope)}
                    className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
                  >
                    <option value="project">Whole project</option>
                    <option value="group">Category group</option>
                    <option value="component">Single component</option>
                    <option value="variants">Component variants</option>
                  </select>
                </div>
                {scope === 'group' && (
                  <div>
                    <label htmlFor="exp-cat" className="block text-xs text-[var(--shell-text-muted)] mb-1">Category</label>
                    <select
                      id="exp-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as LibraryCategory)}
                      className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
                    >
                      {(['Foundations', 'Controls', 'Navigation', 'Feedback & Data'] as LibraryCategory[]).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}
                {(scope === 'component' || scope === 'variants') && (
                  <div>
                    <label htmlFor="exp-comp" className="block text-xs text-[var(--shell-text-muted)] mb-1">Component</label>
                    <select
                      id="exp-comp"
                      value={componentId}
                      onChange={(e) => setComponentId(e.target.value)}
                      className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
                    >
                      {project.manifest.included.map((c) => (
                        <option key={c.componentId} value={c.componentId}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)]"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(exportObj.content, exportObj.filename, exportObj.mime)}
              className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)]"
            >
              <Download className="w-3.5 h-3.5" />
              Download selected
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--shell-border)] flex items-center justify-between text-xs text-[var(--shell-text-muted)]">
            <span className="font-mono-tabular">{exportObj.filename}</span>
            <span className="font-mono-tabular">{exportObj.content.length.toLocaleString()} bytes</span>
          </div>
          {format === 'figma-svg' && svgViewMode === 'visual' && svgPreviewDataUrl ? (
            <div className="p-4 overflow-auto max-h-[560px] bg-zinc-100 dark:bg-zinc-900">
              <img
                src={svgPreviewDataUrl}
                alt={`${project.brief.name} Figma Vector Spec Sheet preview`}
                className="w-full h-auto rounded-lg border border-black/10 bg-white shadow-sm"
              />
            </div>
          ) : (
            <pre className="p-4 text-xs font-mono-tabular overflow-auto max-h-[520px] leading-relaxed bg-[var(--shell-surface-subtle)]/40">
              <code>{exportObj.content}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   6. SETTINGS & ACCEPTANCE QA RUNNER
   ========================================================================= */
export const SettingsQaView: React.FC<{
  project: Project;
  onEditScope: () => void;
}> = ({ project, onEditScope }) => {
  const [results, setResults] = useState(() => runAcceptanceTests(project));

  const autoChecks = results.filter((r) => r.execution === 'automated');
  const passedAuto = autoChecks.filter((r) => r.status === 'pass').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Scope settings & acceptance tests</h1>
          <p className="text-sm text-[var(--shell-text-secondary)] mt-1">
            Live verification against Section 12 rules. Automated engine checks are separated from manual browser and assistive-tech gates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEditScope}
            className="shell-focus h-9 px-3.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] hover:bg-[var(--shell-surface-subtle)]"
          >
            Modify scope
          </button>
          <button
            type="button"
            onClick={() => setResults(runAcceptanceTests(project))}
            className="shell-focus h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]"
          >
            <Play className="w-3.5 h-3.5" />
            Re-run tests
          </button>
        </div>
      </div>

      <p className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">
        Automated checks passing: {passedAuto} / {autoChecks.length} · Registry v{project.manifest.registryVersion} · Manifest hash {project.manifest.deterministicHash}
      </p>

      <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden divide-y divide-[var(--shell-border)]">
        {results.map((r) => (
          <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              {r.status === 'pass' ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : r.status === 'fail' ? (
                <AlertTriangle className="w-4 h-4 mt-0.5 text-red-600 dark:text-red-400 shrink-0" />
              ) : (
                <span className="w-4 h-4 mt-0.5 rounded-full border border-[var(--shell-border-strong)] shrink-0" />
              )}
              <div>
                <p className="text-xs font-semibold text-[var(--shell-text)]">
                  {r.name}
                  <span className="ml-2 font-normal text-[11px] text-[var(--shell-text-muted)]">
                    · {r.execution === 'automated' ? 'Automated' : 'Manual gate'}
                  </span>
                </p>
                <p className="text-xs text-[var(--shell-text-secondary)] mt-0.5">{r.evidence}</p>
              </div>
            </div>
            <span className="text-xs font-medium capitalize text-[var(--shell-text-muted)] shrink-0">
              {r.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
