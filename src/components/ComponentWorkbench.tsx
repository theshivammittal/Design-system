import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tokenBundleToCssVars } from '../engine/colorEngine';
import { downloadTextFile, generateExportContent } from '../engine/exporters';
import { getRegistryById } from '../engine/registry';
import type { PngBackgroundMode } from '../types/designOs';
import type {
  BrandConfig,
  ComponentDefinition,
  DeviceContext,
  Platform,
  Project,
  QualityChecklistItem,
  ThemeMode,
  TokenBundle,
} from '../types/system';
import { ComponentSpecimen } from './ComponentSpecimen';
import { AppIcon } from './ui/AppIcon';
import { ExportActions } from './ui/ExportActions';

interface ComponentWorkbenchProps {
  project: Project;
  tokens: TokenBundle;
  siblingIds: string[];
  activeComponentId: string;
  pngBackground?: PngBackgroundMode;
  onSelectComponent: (id: string) => void;
  onUpdateQuality: (componentId: string, items: QualityChecklistItem[]) => void;
  onToast?: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const DEFAULT_QA_ITEMS: QualityChecklistItem[] = [
  { id: 'qa-tokens', label: 'All colors & spacing bind to semantic tokens (zero hard-coded HEX)', checked: false },
  { id: 'qa-contrast', label: 'Passes WCAG 2.2 AA contrast in both light and dark modes', checked: false },
  { id: 'qa-keyboard', label: 'Operable by keyboard with visible focus-visible ring', checked: false },
  { id: 'qa-states', label: 'Loading, error, empty, disabled, and read-only states verified', checked: false },
  { id: 'qa-responsive', label: 'No horizontal overflow across active platform viewports', checked: false },
  { id: 'qa-motion', label: 'Respects prefers-reduced-motion preference', checked: false },
];

type WorkbenchTab = 'overview' | 'playground' | 'variants' | 'tokens' | 'code' | 'quality';

interface VariantCardItem {
  key: string;
  label: string;
  propsOverride: Record<string, string | boolean>;
  themeOverride: ThemeMode;
  stateSlug: string;
  variantSlug: string;
}

const VariantPreviewCard: React.FC<{
  item: VariantCardItem;
  def: ComponentDefinition;
  propsState: Record<string, string | boolean>;
  brand: BrandConfig;
  tokens: TokenBundle;
  device: DeviceContext;
  platform: Platform;
  pngBackground: PngBackgroundMode;
  onToast?: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ item, def, propsState, brand, tokens, device, platform, pngBackground, onToast }) => {
  const captureRef = useRef<HTMLDivElement | null>(null);
  const vars = brand.applyBrandToPreviews
    ? tokenBundleToCssVars(tokens, brand, item.themeOverride)
    : tokenBundleToCssVars(tokens, { ...brand, primaryHex: '#18181B' }, item.themeOverride);

  return (
    <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-[var(--shell-text-muted)] truncate">
          {item.label}
        </div>
        <ExportActions
          targetRef={captureRef}
          componentName={def.name}
          variant={item.variantSlug}
          state={item.stateSlug}
          theme={item.themeOverride}
          background={pngBackground}
          onFeedback={onToast}
        />
      </div>

      <div
        ref={captureRef}
        className="ds-specimen rounded-lg p-6 flex items-center justify-center min-h-[120px] overflow-x-auto"
        style={{
          ...vars,
          backgroundColor: vars['--ds-bg-page'],
          border: `1px solid ${vars['--ds-border-subtle']}`,
          color: vars['--ds-text-primary'],
        }}
        dir={brand.rtl ? 'rtl' : 'ltr'}
      >
        <ComponentSpecimen
          def={def}
          propsState={{ ...propsState, ...item.propsOverride }}
          brand={brand}
          tokens={tokens}
          theme={item.themeOverride}
          device={device}
          platform={platform}
        />
      </div>
    </div>
  );
};

export const ComponentWorkbench: React.FC<ComponentWorkbenchProps> = ({
  project,
  tokens,
  siblingIds,
  activeComponentId,
  pngBackground = 'surface',
  onSelectComponent,
  onUpdateQuality,
  onToast,
}) => {
  const def = getRegistryById(activeComponentId);
  const resolvedEntry = project.manifest.included.find((i) => i.componentId === activeComponentId);

  const [tab, setTab] = useState<WorkbenchTab>('playground');
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>(
    project.brand.themes.includes('light') ? 'light' : project.brand.themes[0] ?? 'light'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const playgroundCaptureRef = useRef<HTMLDivElement | null>(null);
  const variantsGroupRef = useRef<HTMLDivElement | null>(null);

  const isMobileOnly = project.manifest.platforms.length === 1 && project.manifest.platforms[0] === 'mobile';
  const isDual = project.manifest.platforms.length === 2;

  const allowedDevices: DeviceContext[] = useMemo(() => {
    if (isMobileOnly) return ['mobile'];
    const list: DeviceContext[] = [];
    if (project.manifest.webViewports.includes('mobile')) list.push('mobile');
    if (project.manifest.webViewports.includes('tablet')) list.push('tablet');
    if (project.manifest.webViewports.includes('desktop') || list.length === 0) list.push('desktop');
    return list;
  }, [isMobileOnly, project.manifest.webViewports]);

  const [device, setDevice] = useState<DeviceContext>(allowedDevices[allowedDevices.length - 1] ?? 'desktop');
  const [adapterPlatform, setAdapterPlatform] = useState<Platform>(
    def?.supportedPlatforms.includes('web') && project.manifest.platforms.includes('web') ? 'web' : 'mobile'
  );

  const buildDefaults = (componentDef = def) => {
    const out: Record<string, string | boolean> = {};
    componentDef?.properties.forEach((p) => {
      out[p.key] = p.defaultValue;
    });
    return out;
  };

  const [propsState, setPropsState] = useState<Record<string, string | boolean>>(() => buildDefaults());

  useEffect(() => {
    setPropsState(buildDefaults(def));
    setAdapterPlatform(
      def?.supportedPlatforms.includes('web') && project.manifest.platforms.includes('web') ? 'web' : 'mobile'
    );
    if (!allowedDevices.includes(device)) {
      setDevice(allowedDevices[0] ?? 'mobile');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeComponentId]);

  if (!def || !resolvedEntry) {
    return (
      <div className="p-8 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] text-sm text-[var(--shell-text-secondary)]">
        Component is not included in this project’s approved scope.
      </div>
    );
  }

  const visibleProps = def.properties.filter((p) => {
    if (p.when) {
      const curr = propsState[p.when.key];
      if (p.when.equals !== undefined && curr !== p.when.equals) return false;
      if (p.when.notEquals !== undefined && curr === p.when.notEquals) return false;
    }
    return true;
  });

  const showDeviceSwitcher =
    !def.deviceIndependent &&
    (tab === 'playground' || tab === 'variants') &&
    allowedDevices.length > 1;

  const showPlatformSwitcher =
    isDual && def.supportedPlatforms.length === 2 && (tab === 'playground' || tab === 'variants');

  const showInspector = tab === 'playground' && visibleProps.length > 0;

  const specimenVars = project.brand.applyBrandToPreviews
    ? tokenBundleToCssVars(tokens, project.brand, previewTheme)
    : tokenBundleToCssVars(tokens, { ...project.brand, primaryHex: '#18181B' }, previewTheme);

  const canvasMaxWidth =
    def.deviceIndependent || device === 'desktop' ? '100%' : device === 'tablet' ? '768px' : '390px';

  const qaItems = project.qualityReviews[def.id] ?? DEFAULT_QA_ITEMS;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopiedKey(key);
        onToast?.('success', `Copied ${key.toUpperCase()} snippet`);
        setTimeout(() => setCopiedKey(null), 1500);
      },
      () => onToast?.('error', 'Clipboard write failed.')
    );
  };

  const exportComponentJson = () => {
    const out = generateExportContent(project, 'figma-handoff-json', 'component', def.category, def.id);
    downloadTextFile(out.content, out.filename, out.mime);
    onToast?.('success', `Exported ${out.filename}`);
  };

  // Build rich Variants OR State & Mode Gallery so no component ever shows an empty Variants page
  const variantProp = def.properties.find((p) => p.type === 'select' && p.options && p.options.length > 1);
  const variantCards: VariantCardItem[] = useMemo(() => {
    if (variantProp?.options) {
      return variantProp.options.map((opt) => ({
        key: `${variantProp.key}-${opt.value}`,
        label: `${variantProp.label}: ${opt.label}`,
        propsOverride: { [variantProp.key]: opt.value },
        themeOverride: previewTheme,
        variantSlug: opt.value,
        stateSlug: String(propsState.state ?? 'default'),
      }));
    }

    const cards: VariantCardItem[] = [];

    // Boolean property combinations (e.g., disabled, error, readonly, external, collapsed, removable, filled)
    const boolProps = def.properties.filter((p) => p.type === 'boolean');
    if (boolProps.length > 0) {
      cards.push({
        key: 'state-default',
        label: `Default (${previewTheme})`,
        propsOverride: {},
        themeOverride: previewTheme,
        variantSlug: 'default',
        stateSlug: 'default',
      });
      boolProps.forEach((bp) => {
        const flipped = !bp.defaultValue;
        cards.push({
          key: `bool-${bp.key}-${String(flipped)}`,
          label: `${bp.label}: ${flipped ? 'On' : 'Off'}`,
          propsOverride: { [bp.key]: flipped },
          themeOverride: previewTheme,
          variantSlug: bp.key,
          stateSlug: flipped ? 'on' : 'off',
        });
      });
    }

    // Theme mode comparison (Light vs Dark) when no enum axis exists
    const themeModes: ThemeMode[] = project.brand.themes.length > 1 ? project.brand.themes.slice(0, 2) : ['light', 'dark'];
    if (cards.length < 2) {
      themeModes.forEach((tm) => {
        cards.push({
          key: `theme-${tm}`,
          label: `Theme: ${tm === 'high-contrast' ? 'High Contrast' : tm[0].toUpperCase() + tm.slice(1)}`,
          propsOverride: {},
          themeOverride: tm,
          variantSlug: 'default',
          stateSlug: tm,
        });
      });
    }

    return cards;
  }, [variantProp, def.properties, previewTheme, propsState.state, project.brand.themes]);

  const activePlatform: Platform = isMobileOnly ? 'mobile' : adapterPlatform;

  return (
    <div className="space-y-5">
      {/* Header + Sibling Group Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">
            {def.name}
          </h2>
          <p className="mt-1 text-sm text-[var(--shell-text-secondary)] max-w-2xl">
            {def.summary}
          </p>
          <p className="mt-1.5 text-xs text-[var(--shell-text-muted)]">
            {resolvedEntry.platforms.join(' + ')} · {resolvedEntry.reasons.map((r) => r.detail).join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={exportComponentJson}
          className="shell-focus self-start h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <AppIcon name="download" size={16} />
          Component JSON
        </button>
      </div>

      {siblingIds.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {siblingIds.map((sid) => {
            const sdef = getRegistryById(sid);
            if (!sdef) return null;
            const active = sid === activeComponentId;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => onSelectComponent(sid)}
                className={`shell-focus px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                    : 'border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
                }`}
              >
                {sdef.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Workbench Underline Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--shell-border)]">
        <div role="tablist" aria-label="Component sections" className="flex items-center gap-5 overflow-x-auto no-scrollbar text-[13px] font-medium">
          {([
            { id: 'overview', label: 'Overview' },
            { id: 'playground', label: 'Playground' },
            { id: 'variants', label: variantProp ? 'Variants' : 'States & Modes' },
            { id: 'tokens', label: 'Tokens' },
            { id: 'code', label: 'Code' },
            { id: 'quality', label: 'Quality Review' },
          ] as { id: WorkbenchTab; label: string }[]).map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shell-focus pb-2.5 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[var(--shell-accent)] text-[var(--shell-text)]'
                  : 'border-transparent text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Contextual Canvas Controls */}
        {(tab === 'playground' || tab === 'variants') && (
          <div className="flex items-center gap-2 pb-2">
            {showPlatformSwitcher && (
              <div className="inline-flex p-0.5 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[11px]">
                {(['web', 'mobile'] as Platform[]).map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => setAdapterPlatform(pl)}
                    className={`shell-focus px-2.5 py-1 rounded capitalize font-medium cursor-pointer ${
                      adapterPlatform === pl ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
                    }`}
                  >
                    {pl}
                  </button>
                ))}
              </div>
            )}

            {showDeviceSwitcher && (
              <div className="inline-flex p-0.5 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
                {allowedDevices.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-label={`Preview ${d} mode`}
                    title={`${d[0].toUpperCase() + d.slice(1)} preview`}
                    onClick={() => setDevice(d)}
                    className={`shell-focus p-1.5 rounded cursor-pointer ${
                      device === d ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
                    }`}
                  >
                    <AppIcon name={d === 'desktop' ? 'monitor' : d === 'tablet' ? 'tablet' : 'smartphone'} size={16} />
                  </button>
                ))}
              </div>
            )}

            <div className="inline-flex p-0.5 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[11px]">
              {project.brand.themes.map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => setPreviewTheme(tm)}
                  className={`shell-focus px-2 py-1 rounded capitalize font-medium cursor-pointer ${
                    previewTheme === tm ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
                  }`}
                >
                  {tm === 'high-contrast' ? 'HC' : tm}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tab: Playground (with shared top-right PNG export excluded from captured preview) */}
      {tab === 'playground' && (
        <div className={`grid grid-cols-1 ${showInspector ? 'xl:grid-cols-12' : ''} gap-5 items-start`}>
          <div className={showInspector ? 'xl:col-span-8 min-w-0' : 'w-full min-w-0'}>
            <div className="relative rounded-xl border border-[var(--shell-border)] preview-canvas-grid overflow-hidden flex justify-center p-6 md:p-10 min-h-[300px] items-center bg-[var(--shell-surface-subtle)]">
              {/* Top-right ExportActions — excluded from exported PNG */}
              <div className="absolute top-3 right-3 z-10">
                <ExportActions
                  targetRef={playgroundCaptureRef}
                  componentName={def.name}
                  variant={String(propsState.variant ?? propsState.mode ?? 'default')}
                  state={String(propsState.state ?? 'default')}
                  theme={previewTheme}
                  background={pngBackground}
                  onFeedback={onToast}
                />
              </div>

              <div
                ref={playgroundCaptureRef}
                className="ds-specimen w-full rounded-xl p-6 md:p-8 flex items-center justify-center transition-all overflow-x-auto"
                style={{
                  ...specimenVars,
                  maxWidth: canvasMaxWidth,
                  backgroundColor: specimenVars['--ds-bg-page'],
                  border: `1px solid ${specimenVars['--ds-border-subtle']}`,
                  color: specimenVars['--ds-text-primary'],
                }}
                dir={project.brand.rtl ? 'rtl' : 'ltr'}
              >
                <ComponentSpecimen
                  def={def}
                  propsState={propsState}
                  brand={project.brand}
                  tokens={tokens}
                  theme={previewTheme}
                  device={device}
                  platform={activePlatform}
                />
              </div>
            </div>
          </div>

          {showInspector && (
            <aside className="xl:col-span-4 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
                <h3 className="text-xs font-semibold text-[var(--shell-text)]">Properties</h3>
                <button
                  type="button"
                  onClick={() => setPropsState(buildDefaults(def))}
                  className="shell-focus inline-flex items-center gap-1 text-[11px] font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer"
                >
                  <AppIcon name="refresh" size={16} />
                  Reset
                </button>
              </div>

              <div className="space-y-4">
                {visibleProps.map((prop) => {
                  const val = propsState[prop.key] ?? prop.defaultValue;
                  if (prop.type === 'boolean') {
                    return (
                      <label key={prop.key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                        <span className="text-[var(--shell-text-secondary)]">{prop.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) => setPropsState((prev) => ({ ...prev, [prop.key]: e.target.checked }))}
                          className="w-4 h-4 accent-neutral-900 dark:accent-neutral-100"
                        />
                      </label>
                    );
                  }
                  if (prop.type === 'select' && prop.options) {
                    return (
                      <div key={prop.key}>
                        <label htmlFor={`prop-${prop.key}`} className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">
                          {prop.label}
                        </label>
                        <select
                          id={`prop-${prop.key}`}
                          value={String(val)}
                          onChange={(e) => setPropsState((prev) => ({ ...prev, [prop.key]: e.target.value }))}
                          className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                        >
                          {prop.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                  return (
                    <div key={prop.key}>
                      <label htmlFor={`prop-${prop.key}`} className="block text-xs text-[var(--shell-text-secondary)] mb-1.5">
                        {prop.label}
                      </label>
                      <input
                        id={`prop-${prop.key}`}
                        type="text"
                        value={String(val)}
                        onChange={(e) => setPropsState((prev) => ({ ...prev, [prop.key]: e.target.value }))}
                        className="shell-focus w-full h-9 px-2.5 text-xs rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)]"
                      />
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Tab: Variants / State Gallery (never empty!) with individual + group PNG export */}
      {tab === 'variants' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--shell-text-muted)]">
              {variantProp
                ? `Showing ${variantCards.length} variants across “${variantProp.label}”.`
                : `State & theme gallery (${variantCards.length} previews). Supported states: ${def.states.join(', ')}.`}
            </p>
            <ExportActions
              targetRef={variantsGroupRef}
              componentName={def.name}
              variant={variantProp ? 'all-variants' : 'states'}
              theme={previewTheme}
              background={pngBackground}
              mode="group-button"
              onFeedback={onToast}
            />
          </div>

          <div ref={variantsGroupRef} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {variantCards.map((item) => (
              <VariantPreviewCard
                key={item.key}
                item={item}
                def={def}
                propsState={propsState}
                brand={project.brand}
                tokens={tokens}
                device={device}
                platform={activePlatform}
                pngBackground={pngBackground}
                onToast={onToast}
              />
            ))}
          </div>
        </div>
      )}

      {/* Tab: Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
            <h3 className="text-sm font-semibold">Anatomy</h3>
            <ul className="space-y-2 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
              {def.anatomy.map((a) => <li key={a}>{a}</li>)}
            </ul>
            <div className="pt-3 border-t border-[var(--shell-border)]">
              <h4 className="text-xs font-semibold mb-2">Platform Adapters</h4>
              <ul className="space-y-1 text-xs text-[var(--shell-text-secondary)]">
                {resolvedEntry.adapters.map((ad) => <li key={ad}>{ad}</li>)}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-2">Do</h3>
              <ul className="space-y-1.5 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
                {def.usageDo.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
            <div className="pt-3 border-t border-[var(--shell-border)]">
              <h3 className="text-sm font-semibold mb-2">Avoid</h3>
              <ul className="space-y-1.5 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
                {def.usageDont.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
            <div className="pt-3 border-t border-[var(--shell-border)]">
              <h3 className="text-sm font-semibold mb-2">Keyboard & Assistive Tech</h3>
              <ul className="space-y-1.5 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
                {def.keyboardBehavior.map((k) => <li key={k}>{k}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Tokens */}
      {tab === 'tokens' && (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)]">
                  <th className="py-3 px-4 font-medium">Semantic Token</th>
                  <th className="py-3 px-4 font-medium">Light</th>
                  <th className="py-3 px-4 font-medium">Dark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--shell-border)] font-mono-tabular">
                {def.tokenRefs.map((ref) => {
                  const lightVal = tokens.semantic.light[ref as keyof typeof tokens.semantic.light] ?? '—';
                  const darkVal = tokens.semantic.dark[ref as keyof typeof tokens.semantic.dark] ?? '—';
                  return (
                    <tr key={ref}>
                      <td className="py-3 px-4 font-medium text-[var(--shell-text)]">{ref}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-3.5 h-3.5 rounded border border-black/15" style={{ backgroundColor: lightVal }} />
                          {lightVal}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-3.5 h-3.5 rounded border border-white/15" style={{ backgroundColor: darkVal }} />
                          {darkVal}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Code */}
      {tab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {([
            { key: 'html', title: 'HTML Reference', snippet: def.codeTemplate.html },
            { key: 'react', title: 'React + Token Variables', snippet: def.codeTemplate.react },
          ]).map((block) => (
            <div key={block.key} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[var(--shell-border)] flex items-center justify-between">
                <span className="text-xs font-medium">{block.title}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(block.key, block.snippet)}
                  className="shell-focus inline-flex items-center gap-1 text-xs text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer"
                >
                  <AppIcon name={copiedKey === block.key ? 'check' : 'content_copy'} size={16} />
                  {copiedKey === block.key ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-4 text-xs font-mono-tabular overflow-x-auto leading-relaxed bg-[var(--shell-surface-subtle)]/50">
                <code>{block.snippet}</code>
              </pre>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Quality Review */}
      {tab === 'quality' && (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Manual Quality Review Checklist</h3>
              <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
                Stored locally per project component. Automated contrast checks alone do not certify full accessibility.
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] shrink-0">
              {qaItems.filter((i) => i.checked).length}/{qaItems.length} verified
            </span>
          </div>
          <div className="divide-y divide-[var(--shell-border)] border border-[var(--shell-border)] rounded-lg">
            {qaItems.map((item) => (
              <label key={item.id} className="flex items-center gap-3 px-4 py-3 text-xs cursor-pointer hover:bg-[var(--shell-surface-subtle)]/60">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => {
                    const next = qaItems.map((it) =>
                      it.id === item.id ? { ...it, checked: e.target.checked } : it
                    );
                    onUpdateQuality(def.id, next);
                  }}
                  className="w-4 h-4 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className={item.checked ? 'line-through text-[var(--shell-text-muted)]' : 'text-[var(--shell-text)]'}>
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
