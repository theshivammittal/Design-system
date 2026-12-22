import React, { useMemo, useState } from 'react';
import { CURATED_FONTS, generateTokenBundle, normalizeHex, SCALE_STEPS } from '../engine/colorEngine';
import { AppIcon } from './ui/AppIcon';
import { COMPONENT_REGISTRY, FEATURE_CATALOG } from '../engine/registry';
import { diffManifests, resolveScopeManifest } from '../engine/scopeResolver';
import type {
  BrandConfig,
  CornerStyle,
  DensityMode,
  FeatureKey,
  IconStyle,
  MobileOS,
  ProductType,
  ProjectBrief,
  ScopeManifest,
  StylePreset,
  ThemeMode,
  ViewportRange,
} from '../types/system';

interface ProjectWizardProps {
  existingNames: string[];
  initialBrief?: ProjectBrief;
  initialBrand?: BrandConfig;
  previousManifest?: ScopeManifest | null;
  mode?: 'create' | 'edit-scope';
  onCancel: () => void;
  onApproveAndGenerate: (brief: ProjectBrief, brand: BrandConfig, manifest: ScopeManifest) => void;
}

const DEFAULT_BRIEF: ProjectBrief = {
  name: '',
  description: '',
  client: '',
  productBrief: '',
  productType: 'web-app',
  mobileOS: 'android',
  webViewports: ['mobile', 'desktop'],
  features: ['auth', 'forms', 'navigation', 'analytics'],
  unknownFeatures: [],
  manualIncludes: [],
  manualExcludes: [],
};

const DEFAULT_BRAND: BrandConfig = {
  primaryHex: '#2563EB',
  secondaryHex: '',
  secondaryAuto: true,
  neutralTint: 0.012,
  headingFont: 'DM Sans',
  bodyFont: 'DM Sans',
  cornerStyle: 'soft',
  density: 'regular',
  stylePreset: 'clean-enterprise',
  iconStyle: 'rounded',
  iconWeight: 400,
  themes: ['light', 'dark'],
  rtl: false,
  applyBrandToPreviews: true,
};

const PRODUCT_TYPES: { id: ProductType; title: string; summary: string; excludes: string }[] = [
  { id: 'website', title: 'Website', summary: 'Responsive marketing, content, header, footer & cookie prefs', excludes: 'Native app bars, enterprise grids' },
  { id: 'web-app', title: 'Web App / SaaS', summary: 'Sidebar, breadcrumbs, tabs, sortable tables, charts & forms', excludes: 'Native bottom nav, mobile-only FAB' },
  { id: 'mobile-app', title: 'Mobile App', summary: 'Native app bar, bottom nav, sheets, FAB & 44–48px touch controls', excludes: 'Desktop sidebar, data grid, web footer' },
  { id: 'web-mobile', title: 'Web + Mobile', summary: 'Shared semantic tokens with separate web and native adapters', excludes: 'Duplicate primitives & unrelated features' },
  { id: 'custom', title: 'Custom', summary: 'Explicitly approve each component and its dependencies', excludes: 'Everything not explicitly approved' },
];

const STEPS = ['Project brief', 'Platform scope', 'Features', 'Brand & tokens', 'Review scope'];

export const ProjectWizard: React.FC<ProjectWizardProps> = ({
  existingNames,
  initialBrief,
  initialBrand,
  previousManifest,
  mode = 'create',
  onCancel,
  onApproveAndGenerate,
}) => {
  const [step, setStep] = useState(mode === 'edit-scope' ? 4 : 0);
  const [brief, setBrief] = useState<ProjectBrief>(initialBrief ?? DEFAULT_BRIEF);
  const [brand, setBrand] = useState<BrandConfig>(initialBrand ?? DEFAULT_BRAND);
  const [customFeatureInput, setCustomFeatureInput] = useState('');
  const [hexInput, setHexInput] = useState((initialBrand ?? DEFAULT_BRAND).primaryHex);
  const [hexError, setHexError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [scopeTab, setScopeTab] = useState<'included' | 'excluded' | 'conflicts'>('included');

  const manifest = useMemo(() => resolveScopeManifest(brief), [brief]);
  const tokens = useMemo(() => generateTokenBundle(brand), [brand]);
  const diff = useMemo(() => diffManifests(previousManifest, manifest), [previousManifest, manifest]);

  const blockingConflicts = manifest.conflicts.filter((c) => c.severity === 'error');
  const needsWeb = brief.productType === 'website' || brief.productType === 'web-app' || brief.productType === 'web-mobile' || brief.productType === 'custom';
  const needsMobile = brief.productType === 'mobile-app' || brief.productType === 'web-mobile' || brief.productType === 'custom';

  const validateStep = (targetStep: number): boolean => {
    if (step === 0 && targetStep > 0) {
      const trimmed = brief.name.trim();
      if (!trimmed) {
        setNameError('Project name is required.');
        return false;
      }
      const isDuplicate =
        mode === 'create' && existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase());
      if (isDuplicate) {
        setNameError('A project with this name already exists. Pick a distinct name to avoid confusion.');
        return false;
      }
      setNameError(null);
    }
    if (step === 3 && targetStep > 3 && hexError) {
      return false;
    }
    return true;
  };

  const goTo = (next: number) => {
    if (next < step || validateStep(next)) {
      setStep(next);
    }
  };

  const toggleFeature = (key: FeatureKey) => {
    setBrief((prev) => ({
      ...prev,
      features: prev.features.includes(key)
        ? prev.features.filter((f) => f !== key)
        : [...prev.features, key],
    }));
  };

  const addUnknownFeature = () => {
    const val = customFeatureInput.trim();
    if (!val) return;
    if (!brief.unknownFeatures.includes(val)) {
      setBrief((prev) => ({ ...prev, unknownFeatures: [...prev.unknownFeatures, val] }));
    }
    setCustomFeatureInput('');
  };

  const handlePrimaryHexChange = (val: string) => {
    setHexInput(val);
    const norm = normalizeHex(val);
    if (!norm) {
      setHexError('Enter a valid 3- or 6-digit HEX color (e.g. #2563EB).');
    } else {
      setHexError(null);
      setBrand((prev) => ({ ...prev, primaryHex: norm }));
    }
  };

  const toggleViewport = (vp: ViewportRange) => {
    setBrief((prev) => {
      const next = prev.webViewports.includes(vp)
        ? prev.webViewports.filter((v) => v !== vp)
        : [...prev.webViewports, vp];
      return { ...prev, webViewports: next.length ? next : ['desktop'] };
    });
  };

  const includeComponent = (id: string) => {
    setBrief((prev) => ({
      ...prev,
      manualIncludes: prev.manualIncludes.includes(id) ? prev.manualIncludes : [...prev.manualIncludes, id],
      manualExcludes: prev.manualExcludes.filter((e) => e !== id),
    }));
  };

  const excludeComponent = (id: string) => {
    setBrief((prev) => ({
      ...prev,
      manualIncludes: prev.manualIncludes.filter((i) => i !== id),
      manualExcludes: prev.manualExcludes.includes(id) ? prev.manualExcludes : [...prev.manualExcludes, id],
    }));
  };

  const resetComponentOverride = (id: string) => {
    setBrief((prev) => ({
      ...prev,
      manualIncludes: prev.manualIncludes.filter((i) => i !== id),
      manualExcludes: prev.manualExcludes.filter((e) => e !== id),
    }));
  };

  const toggleTheme = (theme: ThemeMode) => {
    setBrand((prev) => {
      const has = prev.themes.includes(theme);
      const next = has ? prev.themes.filter((t) => t !== theme) : [...prev.themes, theme];
      return { ...prev, themes: next.length ? next : ['light'] };
    });
  };

  return (
    <div className="space-y-6 min-w-0 w-full max-w-full">
      {/* Compact inline wizard header inside Design OS shell */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--shell-border)] min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back to Create Design System"
            className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer shrink-0"
          >
            <AppIcon name="arrow_back" size={16} />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-[var(--shell-text)] truncate">
              {mode === 'create' ? 'New design system' : `Edit scope — ${brief.name}`}
            </h1>
            <p className="text-xs text-[var(--shell-text-muted)] font-mono-tabular">
              Step {step + 1} of {STEPS.length} · {STEPS[step]}
            </p>
          </div>
        </div>

        <ol className="flex items-center gap-4 overflow-x-auto no-scrollbar text-xs min-w-0 max-w-full pb-1">
          {STEPS.map((label, idx) => (
            <li key={label} className="shrink-0">
              <button
                type="button"
                onClick={() => goTo(idx)}
                className={`shell-focus whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer ${
                  idx === step
                    ? 'font-semibold text-[var(--shell-text)] border-[var(--shell-accent)]'
                    : idx < step
                    ? 'text-[var(--shell-text-secondary)] border-transparent hover:text-[var(--shell-text)]'
                    : 'text-[var(--shell-text-muted)] border-transparent'
                }`}
              >
                {idx + 1}. {label}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="w-full max-w-[1040px] mx-auto min-w-0">
        {/* Step 0: Project details */}
        {step === 0 && (
          <section className="bg-[var(--shell-surface)] border border-[var(--shell-border)] rounded-xl p-5 sm:p-6 md:p-8 min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">Project brief</h1>
            <p className="mt-1 text-sm text-[var(--shell-text-secondary)]">
              Name your project and capture context. Each generated design system is completely isolated from other projects.
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="proj-name" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                  Project name <span className="text-red-500">*</span>
                </label>
                <input
                  id="proj-name"
                  type="text"
                  value={brief.name}
                  onChange={(e) => {
                    setBrief({ ...brief, name: e.target.value });
                    if (nameError) setNameError(null);
                  }}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? 'proj-name-err' : undefined}
                  placeholder="e.g. Finova Mobile Banking"
                  className="shell-focus w-full h-10 px-3 text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                />
                {nameError && (
                  <p id="proj-name-err" role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                    {nameError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="proj-client" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                  Client / Organization
                </label>
                <input
                  id="proj-client"
                  type="text"
                  value={brief.client}
                  onChange={(e) => setBrief({ ...brief, client: e.target.value })}
                  placeholder="e.g. Finova Corp"
                  className="shell-focus w-full h-10 px-3 text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="proj-desc" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                  Short summary
                </label>
                <input
                  id="proj-desc"
                  type="text"
                  value={brief.description}
                  onChange={(e) => setBrief({ ...brief, description: e.target.value })}
                  placeholder="One-line summary shown in the projects dashboard"
                  className="shell-focus w-full h-10 px-3 text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="proj-brief" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                  Product brief & goals
                </label>
                <textarea
                  id="proj-brief"
                  rows={4}
                  value={brief.productBrief}
                  onChange={(e) => setBrief({ ...brief, productBrief: e.target.value })}
                  placeholder="Describe target users, key workflows, and any accessibility or platform constraints…"
                  className="shell-focus w-full p-3 text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                />
              </div>
            </div>
          </section>
        )}

        {/* Step 1: Product Type & Platform Scope */}
        {step === 1 && (
          <section className="bg-[var(--shell-surface)] border border-[var(--shell-border)] rounded-xl p-6 md:p-8">
            <h1 className="text-xl font-semibold tracking-tight">Product type & platform scope</h1>
            <p className="mt-1 text-sm text-[var(--shell-text-secondary)]">
              Device size and platform are separate axes. Responsive web on a phone is not a native mobile app.
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {PRODUCT_TYPES.map((pt) => {
                const selected = brief.productType === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setBrief({ ...brief, productType: pt.id })}
                    className={`shell-focus text-left p-4 rounded-lg border transition-colors ${
                      selected
                        ? 'border-[var(--shell-text)] bg-[var(--shell-surface-subtle)]'
                        : 'border-[var(--shell-border)] hover:border-[var(--shell-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[var(--shell-text)]">{pt.title}</span>
                      {selected && <AppIcon name="check" size={16} className="text-[var(--shell-text)]" />}
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--shell-text-secondary)] leading-relaxed">{pt.summary}</p>
                    <p className="mt-2 pt-2 border-t border-[var(--shell-border)] text-[11px] text-[var(--shell-text-muted)]">
                      Excludes: {pt.excludes}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 pt-6 border-t border-[var(--shell-border)] grid grid-cols-1 md:grid-cols-2 gap-6">
              {needsMobile && (
                <div>
                  <h2 className="text-xs font-semibold text-[var(--shell-text)] mb-2">Mobile OS target</h2>
                  <div className="inline-flex p-1 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
                    {([
                      { id: 'ios', label: 'iOS' },
                      { id: 'android', label: 'Android' },
                      { id: 'cross-platform', label: 'Cross-platform' },
                    ] as { id: MobileOS; label: string }[]).map((os) => (
                      <button
                        key={os.id}
                        type="button"
                        onClick={() => setBrief({ ...brief, mobileOS: os.id })}
                        className={`shell-focus px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          brief.mobileOS === os.id
                            ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                            : 'text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                        }`}
                      >
                        {os.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-[var(--shell-text-muted)]">
                    {brief.mobileOS === 'ios'
                      ? 'Applies 44pt minimum touch targets and iOS Tab Bar / Sheet patterns.'
                      : brief.mobileOS === 'android'
                      ? 'Applies 48dp minimum touch targets and Material Navigation Bar / Bottom Sheet patterns.'
                      : 'Generates shared semantic tokens with both iOS and Android sizing adapters.'}
                  </p>
                </div>
              )}

              {needsWeb && (
                <div>
                  <h2 className="text-xs font-semibold text-[var(--shell-text)] mb-2">Web responsive viewports</h2>
                  <div className="flex flex-wrap gap-2">
                    {([
                      { id: 'mobile', label: 'Mobile web (360px)' },
                      { id: 'tablet', label: 'Tablet (768px · optional)' },
                      { id: 'desktop', label: 'Desktop (1440px)' },
                    ] as { id: ViewportRange; label: string }[]).map((vp) => {
                      const active = brief.webViewports.includes(vp.id);
                      return (
                        <button
                          key={vp.id}
                          type="button"
                          onClick={() => toggleViewport(vp.id)}
                          aria-pressed={active}
                          className={`shell-focus px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                            active
                              ? 'border-[var(--shell-text)] bg-[var(--shell-text)] text-[var(--shell-accent-fg)]'
                              : 'border-[var(--shell-border-strong)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                          }`}
                        >
                          {vp.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-[var(--shell-text-muted)]">
                    Tablet is optional and never added automatically.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Step 2: Features & Unknown feature intake */}
        {step === 2 && (
          <section className="bg-[var(--shell-surface)] border border-[var(--shell-border)] rounded-xl p-6 md:p-8">
            <h1 className="text-xl font-semibold tracking-tight">Domain & features</h1>
            <p className="mt-1 text-sm text-[var(--shell-text-secondary)]">
              Select the product capabilities needed. Only matching eligible components and their transitive dependencies will be proposed.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FEATURE_CATALOG.map((feat) => {
                const active = brief.features.includes(feat.key);
                return (
                  <button
                    key={feat.key}
                    type="button"
                    onClick={() => toggleFeature(feat.key)}
                    aria-pressed={active}
                    className={`shell-focus text-left p-3.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-[var(--shell-text)] bg-[var(--shell-surface-subtle)]'
                        : 'border-[var(--shell-border)] hover:border-[var(--shell-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--shell-text)]">{feat.label}</span>
                      {active && <AppIcon name="check" size={16} className="text-[var(--shell-text)] shrink-0" />}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--shell-text-muted)] leading-relaxed">
                      {feat.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Unknown feature check */}
            <div className="mt-6 pt-6 border-t border-[var(--shell-border)]">
              <label htmlFor="unknown-feat" className="block text-xs font-semibold text-[var(--shell-text)] mb-1">
                Additional custom or unmapped features
              </label>
              <p className="text-xs text-[var(--shell-text-muted)] mb-3">
                Unknown capabilities are surfaced for review in Scope Review rather than hallucinated as finished components.
              </p>
              <div className="flex gap-2 max-w-md">
                <input
                  id="unknown-feat"
                  type="text"
                  value={customFeatureInput}
                  onChange={(e) => setCustomFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addUnknownFeature();
                    }
                  }}
                  placeholder="e.g. biometrics, spatial-ar"
                  className="shell-focus flex-1 h-9 px-3 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                />
                <button
                  type="button"
                  onClick={addUnknownFeature}
                  className="shell-focus h-9 px-3 inline-flex items-center gap-1 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
                >
                  <AppIcon name="add" size={16} />
                  Add
                </button>
              </div>
              {brief.unknownFeatures.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {brief.unknownFeatures.map((uf) => (
                    <span
                      key={uf}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
                    >
                      {uf}
                      <button
                        type="button"
                        aria-label={`Remove ${uf}`}
                        onClick={() =>
                          setBrief((prev) => ({
                            ...prev,
                            unknownFeatures: prev.unknownFeatures.filter((x) => x !== uf),
                          }))
                        }
                      >
                        <AppIcon name="close" size={16} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Step 3: Brand setup + live OKLCH preview */}
        {step === 3 && (
          <section className="bg-[var(--shell-surface)] border border-[var(--shell-border)] rounded-xl p-6 md:p-8">
            <h1 className="text-xl font-semibold tracking-tight">Brand & OKLCH token engine</h1>
            <p className="mt-1 text-sm text-[var(--shell-text-secondary)]">
              Brand styling affects generated tokens and component previews only. The platform shell remains neutral monochrome.
            </p>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <label htmlFor="primary-hex" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                    Primary brand HEX
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="color"
                      aria-label="Pick primary brand color"
                      value={brand.primaryHex}
                      onChange={(e) => handlePrimaryHexChange(e.target.value)}
                      className="w-10 h-10 p-0.5 rounded border border-[var(--shell-border-strong)] bg-transparent cursor-pointer"
                    />
                    <input
                      id="primary-hex"
                      type="text"
                      value={hexInput}
                      onChange={(e) => handlePrimaryHexChange(e.target.value)}
                      aria-invalid={Boolean(hexError)}
                      className="shell-focus h-10 w-36 px-3 font-mono-tabular text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    />
                    <span className="text-xs text-[var(--shell-text-muted)]">
                      Locked at step {tokens.meta.lockedPrimaryStep}
                    </span>
                  </div>
                  {hexError && <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">{hexError}</p>}
                  {tokens.meta.primaryWarning && (
                    <p className="mt-2 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-1.5">
                      <AppIcon name="info" size={16} className="shrink-0 mt-0.5" />
                      <span>{tokens.meta.primaryWarning}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="wiz-heading-font" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                      Heading font
                    </label>
                    <select
                      id="wiz-heading-font"
                      value={brand.headingFont}
                      onChange={(e) => setBrand({ ...brand, headingFont: e.target.value })}
                      className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    >
                      {CURATED_FONTS.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="wiz-body-font" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                      Body font
                    </label>
                    <select
                      id="wiz-body-font"
                      value={brand.bodyFont}
                      onChange={(e) => setBrand({ ...brand, bodyFont: e.target.value })}
                      className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    >
                      {CURATED_FONTS.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="wiz-corner" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                      Corner style
                    </label>
                    <select
                      id="wiz-corner"
                      value={brand.cornerStyle}
                      onChange={(e) => setBrand({ ...brand, cornerStyle: e.target.value as CornerStyle })}
                      className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    >
                      <option value="none">None (0px)</option>
                      <option value="sharp">Sharp</option>
                      <option value="soft">Soft (default)</option>
                      <option value="rounded">Rounded</option>
                      <option value="full">Full</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="wiz-density" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                      Density
                    </label>
                    <select
                      id="wiz-density"
                      value={brand.density}
                      onChange={(e) => setBrand({ ...brand, density: e.target.value as DensityMode })}
                      className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    >
                      <option value="compact">Compact (36px)</option>
                      <option value="regular">Regular (40px)</option>
                      <option value="spacious">Spacious (48px)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="wiz-style" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                      Visual style preset
                    </label>
                    <select
                      id="wiz-style"
                      value={brand.stylePreset}
                      onChange={(e) => setBrand({ ...brand, stylePreset: e.target.value as StylePreset })}
                      className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    >
                      <option value="clean-enterprise">Clean Enterprise</option>
                      <option value="material">Material</option>
                      <option value="liquid-glass">Liquid Glass</option>
                      <option value="minimal">Minimal</option>
                      <option value="bold">Bold</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="wiz-icon" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                      Icon style
                    </label>
                    <select
                      id="wiz-icon"
                      value={brand.iconStyle}
                      onChange={(e) => setBrand({ ...brand, iconStyle: e.target.value as IconStyle })}
                      className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                    >
                      <option value="rounded">Rounded</option>
                      <option value="outlined">Outlined</option>
                      <option value="sharp">Sharp</option>
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-2">Required themes</span>
                  <div className="flex flex-wrap gap-2">
                    {(['light', 'dark', 'high-contrast'] as ThemeMode[]).map((t) => {
                      const active = brand.themes.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleTheme(t)}
                          aria-pressed={active}
                          className={`shell-focus px-3 py-1.5 text-xs font-medium rounded-md border capitalize ${
                            active
                              ? 'border-[var(--shell-text)] bg-[var(--shell-text)] text-[var(--shell-accent-fg)]'
                              : 'border-[var(--shell-border-strong)] text-[var(--shell-text-secondary)]'
                          }`}
                        >
                          {t.replace('-', ' ')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right live OKLCH preview */}
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[var(--shell-text)]">Generated primary OKLCH ramp</span>
                    <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">
                      Color pair checks: {tokens.meta.passRate}%
                    </span>
                  </div>
                  <div className="overflow-x-auto no-scrollbar rounded-lg border border-[var(--shell-border)]">
                    <div className="grid grid-cols-11 min-w-[480px]">
                      {SCALE_STEPS.map((s) => (
                        <div key={s} title={`${s}: ${tokens.primitives.primary[s]}`}>
                          <div className="h-12" style={{ backgroundColor: tokens.primitives.primary[s] }} />
                          <div className="py-1 text-center text-[10px] font-mono-tabular bg-[var(--shell-surface)] text-[var(--shell-text-muted)]">
                            {s}
                            {s === tokens.meta.lockedPrimaryStep ? '*' : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live contrast paired specimen */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['light', 'dark'] as const).map((tm) => {
                    const sem = tokens.semantic[tm];
                    return (
                      <div
                        key={tm}
                        className="p-4 rounded-lg border"
                        style={{
                          backgroundColor: sem['color/bg/surface'],
                          borderColor: sem['color/border/subtle'],
                          color: sem['color/text/primary'],
                          fontFamily: brand.bodyFont,
                        }}
                      >
                        <p className="text-[11px] capitalize opacity-70 mb-2">{tm} preview</p>
                        <p className="text-sm font-semibold" style={{ fontFamily: brand.headingFont }}>
                          {brief.name || 'Product title'}
                        </p>
                        <p className="text-xs mt-1" style={{ color: sem['color/text/secondary'] }}>
                          Secondary readable text
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <span
                            className="inline-block px-3 py-1.5 text-xs font-medium rounded-md"
                            style={{
                              backgroundColor: sem['color/action/primary'],
                              color: sem['color/action/primary/text'],
                            }}
                          >
                            Primary
                          </span>
                          <span className="text-xs underline" style={{ color: sem['color/link'] }}>
                            Link
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Step 4: Deterministic Scope Review */}
        {step === 4 && (
          <section className="space-y-5">
            <div className="bg-[var(--shell-surface)] border border-[var(--shell-border)] rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight">Scope review & manifest validation</h1>
                  <p className="mt-1 text-sm text-[var(--shell-text-secondary)]">
                    No generation occurs until you approve this inventory. Excluding a mandatory dependency surfaces an explicit conflict.
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">
                  Registry v{manifest.registryVersion} · {manifest.deterministicHash}
                </span>
              </div>

              {/* Counts strip */}
              <div className="mt-5 pt-5 border-t border-[var(--shell-border)] grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 text-xs">
                <div>
                  <p className="text-[var(--shell-text-muted)]">Included</p>
                  <p className="text-lg font-semibold font-mono-tabular mt-0.5">{manifest.countsByPlatform.total}</p>
                </div>
                <div>
                  <p className="text-[var(--shell-text-muted)]">Excluded</p>
                  <p className="text-lg font-semibold font-mono-tabular mt-0.5">{manifest.countsByPlatform.excluded}</p>
                </div>
                <div>
                  <p className="text-[var(--shell-text-muted)]">Shared</p>
                  <p className="text-lg font-semibold font-mono-tabular mt-0.5">{manifest.countsByPlatform.shared}</p>
                </div>
                <div>
                  <p className="text-[var(--shell-text-muted)]">Web only</p>
                  <p className="text-lg font-semibold font-mono-tabular mt-0.5">{manifest.countsByPlatform.webOnly}</p>
                </div>
                <div>
                  <p className="text-[var(--shell-text-muted)]">Mobile only</p>
                  <p className="text-lg font-semibold font-mono-tabular mt-0.5">{manifest.countsByPlatform.mobileOnly}</p>
                </div>
                <div>
                  <p className="text-[var(--shell-text-muted)]">Tokens</p>
                  <p className="text-lg font-semibold font-mono-tabular mt-0.5">{manifest.resolvedTokenIds.length}</p>
                </div>
              </div>

              {previousManifest && (diff.added.length > 0 || diff.removed.length > 0) && (
                <div className="mt-4 p-3 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs text-[var(--shell-text-secondary)]">
                  Scope delta vs active version:{' '}
                  <strong className="text-[var(--shell-text)]">+{diff.added.length} added</strong>
                  {diff.added.length > 0 ? ` (${diff.added.map((a) => a.name).join(', ')})` : ''} ·{' '}
                  <strong className="text-[var(--shell-text)]">−{diff.removed.length} removed</strong>
                  {diff.removed.length > 0 ? ` (${diff.removed.map((r) => r.name).join(', ')})` : ''}
                </div>
              )}
            </div>

            {/* Scope tabs */}
            <div className="flex items-center gap-6 border-b border-[var(--shell-border)] text-xs font-medium overflow-x-auto no-scrollbar max-w-full">
              {([
                { id: 'included', label: `Included (${manifest.included.length})` },
                { id: 'excluded', label: `Excluded (${manifest.excluded.length})` },
                { id: 'conflicts', label: `Conflicts & Review (${manifest.conflicts.length})` },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setScopeTab(t.id)}
                  className={`shell-focus pb-3 border-b-2 transition-colors whitespace-nowrap ${
                    scopeTab === t.id
                      ? 'border-[var(--shell-text)] text-[var(--shell-text)]'
                      : 'border-transparent text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {scopeTab === 'conflicts' && (
              <div className="space-y-3">
                {manifest.conflicts.length === 0 ? (
                  <div className="p-8 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] text-center text-sm text-[var(--shell-text-secondary)]">
                    No conflicts or unmapped features. Ready to generate.
                  </div>
                ) : (
                  manifest.conflicts.map((conflict) => (
                    <div
                      key={conflict.id}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        conflict.severity === 'error'
                          ? 'border-red-500/40 bg-red-500/5'
                          : 'border-amber-500/40 bg-amber-500/5'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <AppIcon
                          name="warning"
                          size={16}
                          className={`mt-0.5 shrink-0 ${
                            conflict.severity === 'error' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--shell-text)]">{conflict.title}</p>
                          <p className="text-xs text-[var(--shell-text-secondary)] mt-0.5">{conflict.detail}</p>
                          <p className="text-[11px] text-[var(--shell-text-muted)] mt-1">{conflict.suggestedAction}</p>
                        </div>
                      </div>
                      {conflict.actionType === 'include-dependency' && conflict.componentId && (
                        <button
                          type="button"
                          onClick={() => includeComponent(conflict.componentId!)}
                          className="shell-focus self-start sm:self-center h-8 px-3 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] whitespace-nowrap"
                        >
                          Restore dependency
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {scopeTab === 'included' && (
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px] text-xs">
                    <thead>
                      <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)] font-medium">
                        <th className="py-3 px-4">Component</th>
                        <th className="py-3 px-3">Category</th>
                        <th className="py-3 px-3">Platforms</th>
                        <th className="py-3 px-3">Reason for inclusion</th>
                        <th className="py-3 px-4 text-right">Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--shell-border)]">
                      {manifest.included.map((item) => (
                        <tr key={item.componentId}>
                          <td className="py-3 px-4 font-medium text-[var(--shell-text)]">
                            {item.name}
                            {item.requiredBy.length > 0 && (
                              <span className="block text-[11px] font-normal text-[var(--shell-text-muted)]">
                                Required by: {item.requiredBy.join(', ')}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-[var(--shell-text-secondary)]">{item.category}</td>
                          <td className="py-3 px-3 text-[var(--shell-text-secondary)]">{item.platforms.join(', ')}</td>
                          <td className="py-3 px-3 text-[var(--shell-text-muted)]">
                            {item.reasons.map((r) => r.detail).join(' · ')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => excludeComponent(item.componentId)}
                              className="shell-focus px-2.5 py-1 rounded border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-red-600 dark:hover:text-red-400 hover:border-red-400/50 transition-colors"
                            >
                              Exclude
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {scopeTab === 'excluded' && (
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                    <thead>
                      <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)] font-medium">
                        <th className="py-3 px-4">Component</th>
                        <th className="py-3 px-3">Category</th>
                        <th className="py-3 px-3">Exclusion reason</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--shell-border)]">
                      {manifest.excluded.map((item) => {
                        const def = COMPONENT_REGISTRY.find((c) => c.id === item.componentId);
                        const isManual = brief.manualExcludes.includes(item.componentId);
                        return (
                          <tr key={item.componentId}>
                            <td className="py-3 px-4 font-medium text-[var(--shell-text)]">{item.name}</td>
                            <td className="py-3 px-3 text-[var(--shell-text-secondary)]">{item.category}</td>
                            <td className="py-3 px-3 text-[var(--shell-text-muted)]">{item.reason}</td>
                            <td className="py-3 px-4 text-right">
                              {isManual ? (
                                <button
                                  type="button"
                                  onClick={() => resetComponentOverride(item.componentId)}
                                  className="shell-focus px-2.5 py-1 rounded border border-[var(--shell-border)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
                                >
                                  Restore
                                </button>
                              ) : def && def.supportedPlatforms.some((p) => manifest.platforms.includes(p)) ? (
                                <button
                                  type="button"
                                  onClick={() => includeComponent(item.componentId)}
                                  className="shell-focus px-2.5 py-1 rounded border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]"
                                >
                                  Include
                                </button>
                              ) : (
                                <span className="text-[11px] text-[var(--shell-text-muted)]">Platform locked</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Footer step controls */}
        <div className="mt-8 pt-6 border-t border-[var(--shell-border)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => (step === 0 ? onCancel() : goTo(step - 1))}
            className="shell-focus h-10 px-4 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
          >
            <AppIcon name="arrow_back" size={16} />
            {step === 0 ? 'Cancel' : 'Back'}
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => goTo(step + 1)}
              className="shell-focus h-10 px-5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90"
            >
              Continue to {STEPS[step + 1]}
              <AppIcon name="arrow_forward" size={16} />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-3 min-w-0">
              {blockingConflicts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScopeTab('conflicts')}
                  className="text-xs font-medium text-red-600 dark:text-red-400 underline underline-offset-2"
                >
                  Resolve {blockingConflicts.length} blocking conflict(s)
                </button>
              )}
              <button
                type="button"
                disabled={blockingConflicts.length > 0 || manifest.included.length === 0}
                onClick={() => onApproveAndGenerate(brief, brand, manifest)}
                className="shell-focus h-10 px-5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Approve scope & generate system
                <AppIcon name="arrow_forward" size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
