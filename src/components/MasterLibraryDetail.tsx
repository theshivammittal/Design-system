import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateTokenBundle, tokenBundleToCssVars } from '../engine/colorEngine';
import { resolveLibraryFamily, type PngBackgroundMode } from '../types/designOs';
import type { BrandConfig, ComponentDefinition, DeviceContext, ThemeMode } from '../types/system';
import { ComponentSpecimen } from './ComponentSpecimen';
import { EXTRA_LIBRARY_IDS, MasterLibraryExtraSpecimen } from './MasterLibraryExtraSpecimens';
import { AppIcon } from './ui/AppIcon';
import { ExportActions } from './ui/ExportActions';

interface MasterLibraryDetailProps {
  def: ComponentDefinition;
  brand: BrandConfig;
  tokens: ReturnType<typeof generateTokenBundle>;
  defaultTheme: ThemeMode;
  pngBackground: PngBackgroundMode;
  isFavorite: boolean;
  stableUrl: string;
  onToggleFavorite: () => void;
  onBack: () => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

type DetailTab = 'playground' | 'variants' | 'specs' | 'code';

export const renderAnySpecimen = (
  def: ComponentDefinition,
  propsState: Record<string, string | boolean>,
  brand: BrandConfig,
  tokens: ReturnType<typeof generateTokenBundle>,
  theme: ThemeMode,
  device: DeviceContext
) => {
  if (EXTRA_LIBRARY_IDS.has(def.id)) {
    return (
      <MasterLibraryExtraSpecimen
        def={def}
        propsState={propsState}
        brand={brand}
        tokens={tokens}
        theme={theme}
        device={device}
      />
    );
  }
  return (
    <ComponentSpecimen
      def={def}
      propsState={propsState}
      brand={brand}
      tokens={tokens}
      theme={theme}
      device={device}
      platform={device === 'mobile' ? 'mobile' : 'web'}
    />
  );
};

interface VariantTile {
  key: string;
  label: string;
  override: Record<string, string | boolean>;
  theme: ThemeMode;
  slug: string;
}

const VariantTileCard: React.FC<{
  tile: VariantTile;
  def: ComponentDefinition;
  baseProps: Record<string, string | boolean>;
  brand: BrandConfig;
  tokens: ReturnType<typeof generateTokenBundle>;
  device: DeviceContext;
  pngBackground: PngBackgroundMode;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ tile, def, baseProps, brand, tokens, device, pngBackground, onToast }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const vars = tokenBundleToCssVars(tokens, brand, tile.theme);
  return (
    <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--shell-text-muted)] truncate">{tile.label}</span>
        <ExportActions
          targetRef={ref}
          componentName={def.name}
          variant={tile.slug}
          theme={tile.theme}
          background={pngBackground}
          onFeedback={onToast}
        />
      </div>
      <div
        ref={ref}
        className="ds-specimen rounded-lg p-5 flex items-center justify-center min-h-[120px] overflow-x-auto"
        style={{
          ...vars,
          backgroundColor: vars['--ds-bg-page'],
          border: `1px solid ${vars['--ds-border-subtle']}`,
          color: vars['--ds-text-primary'],
        }}
      >
        {renderAnySpecimen(def, { ...baseProps, ...tile.override }, brand, tokens, tile.theme, device)}
      </div>
    </div>
  );
};

export const MasterLibraryDetail: React.FC<MasterLibraryDetailProps> = ({
  def,
  brand,
  tokens,
  defaultTheme,
  pngBackground,
  isFavorite,
  stableUrl,
  onToggleFavorite,
  onBack,
  onToast,
}) => {
  const [tab, setTab] = useState<DetailTab>('playground');
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>(defaultTheme);
  const [device, setDevice] = useState<DeviceContext>('desktop');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const buildDefaults = useMemo(() => {
    const init: Record<string, string | boolean> = {};
    def.properties.forEach((p) => {
      init[p.key] = p.defaultValue;
    });
    return init;
  }, [def.properties]);

  const [propsState, setPropsState] = useState<Record<string, string | boolean>>(buildDefaults);

  useEffect(() => {
    setPropsState(buildDefaults);
  }, [def.id, buildDefaults]);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);

  const specimenVars = tokenBundleToCssVars(tokens, brand, previewTheme);
  const maxW = def.deviceIndependent || device === 'desktop' ? '100%' : device === 'tablet' ? '768px' : '390px';
  const family = resolveLibraryFamily(def);

  // Build meaningful variants/states matrix
  const variantTiles: VariantTile[] = useMemo(() => {
    const tiles: VariantTile[] = [];
    const primarySelect = def.properties.find((p) => p.type === 'select' && p.options && p.options.length > 1);
    if (primarySelect && primarySelect.options) {
      primarySelect.options.slice(0, 6).forEach((opt) => {
        tiles.push({
          key: `opt-${opt.value}`,
          label: `${primarySelect.label}: ${opt.label}`,
          override: { [primarySelect.key]: opt.value },
          theme: previewTheme,
          slug: opt.value,
        });
      });
    } else {
      // Honest state & theme mode gallery when no select variants exist
      tiles.push(
        {
          key: 'mode-light',
          label: 'Light mode (default)',
          override: {},
          theme: 'light',
          slug: 'light',
        },
        {
          key: 'mode-dark',
          label: 'Dark mode',
          override: {},
          theme: 'dark',
          slug: 'dark',
        },
        {
          key: 'mode-hc',
          label: 'High contrast',
          override: {},
          theme: 'high-contrast',
          slug: 'high-contrast',
        }
      );
    }
    return tiles;
  }, [def.properties, previewTheme]);

  const handleCopyLink = () => {
    const fullUrl = `${window.location.origin}${stableUrl}`;
    navigator.clipboard?.writeText(fullUrl).then(
      () => onToast('success', 'Copied stable component link'),
      () => onToast('error', 'Clipboard unavailable.')
    );
  };

  return (
    <div className="space-y-5">
      {/* Single crisp detail header (breadcrumbs already provide section context) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--shell-border)]">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to library"
            title="Back to library"
            className="shell-focus h-8 w-8 mt-0.5 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer shrink-0"
          >
            <AppIcon name="arrow_back" size={16} />
          </button>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--shell-text)] truncate">{def.name}</h1>
              <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[var(--shell-text-secondary)]">
                {family}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--shell-text-secondary)] max-w-2xl leading-relaxed">{def.summary}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pl-0 pl-11">
          <button
            type="button"
            onClick={handleCopyLink}
            className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="link" size={16} />
            Copy link
          </button>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="star" size={16} filled={isFavorite} />
            {isFavorite ? 'Favorited' : 'Favorite'}
          </button>
        </div>
      </div>

      {/* Workbench tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Component detail sections"
          className="inline-flex p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs overflow-x-auto max-w-full"
        >
          {([
            { id: 'playground', label: 'Playground' },
            { id: 'variants', label: `Variants & States (${variantTiles.length})` },
            { id: 'specs', label: 'Specifications' },
            { id: 'code', label: 'Code' },
          ] as { id: DetailTab; label: string }[]).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`shell-focus px-3 py-1.5 rounded-md font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                    : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
          {def.supportedPlatforms.join(' + ')} · {def.states.length} states
        </span>
      </div>

      {/* PLAYGROUND + CONTEXTUAL SIDE PROPERTIES PANEL */}
      {tab === 'playground' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div
            className={`${
              def.properties.length > 0 ? 'xl:col-span-8' : 'xl:col-span-12'
            } rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden min-w-0`}
          >
            <div className="px-4 py-2.5 border-b border-[var(--shell-border)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {!def.deviceIndependent && (
                  <div className="inline-flex p-0.5 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
                    {(['desktop', 'tablet', 'mobile'] as DeviceContext[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        aria-label={`${d} preview`}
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
                  {(['light', 'dark', 'high-contrast'] as ThemeMode[]).map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      onClick={() => setPreviewTheme(tm)}
                      className={`shell-focus px-2 py-1 rounded font-medium capitalize cursor-pointer ${
                        previewTheme === tm ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
                      }`}
                    >
                      {tm === 'high-contrast' ? 'HC' : tm}
                    </button>
                  ))}
                </div>
              </div>

              <ExportActions
                targetRef={previewRef}
                componentName={def.name}
                variant={String(propsState.variant ?? propsState.mode ?? 'default')}
                state={String(propsState.state ?? 'default')}
                theme={previewTheme}
                background={pngBackground}
                onFeedback={onToast}
              />
            </div>

            <div className="preview-canvas-grid p-5 md:p-8 flex justify-center bg-[var(--shell-surface-subtle)] min-h-[290px] items-center overflow-x-auto">
              <div
                ref={previewRef}
                className="ds-specimen w-full rounded-xl p-5 md:p-6 flex items-center justify-center transition-all"
                style={{
                  ...specimenVars,
                  maxWidth: maxW,
                  backgroundColor: specimenVars['--ds-bg-page'],
                  border: `1px solid ${specimenVars['--ds-border-subtle']}`,
                  color: specimenVars['--ds-text-primary'],
                }}
              >
                {renderAnySpecimen(def, propsState, brand, tokens, previewTheme, device)}
              </div>
            </div>
          </div>

          {def.properties.length > 0 && (
            <aside
              aria-label="Component properties"
              className="xl:col-span-4 xl:sticky xl:top-20 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden min-w-0"
            >
              <div className="px-4 py-3 border-b border-[var(--shell-border)] flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[var(--shell-text)]">Properties</h2>
                <button
                  type="button"
                  onClick={() => setPropsState(buildDefaults)}
                  className="shell-focus inline-flex items-center gap-1 text-[11px] font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer"
                >
                  <AppIcon name="refresh" size={16} />
                  Reset
                </button>
              </div>

              <div className="p-4 space-y-3.5">
                {def.properties.map((prop) => {
                  const val = propsState[prop.key] ?? prop.defaultValue;
                  if (prop.type === 'boolean') {
                    return (
                      <label
                        key={prop.key}
                        className="flex items-center justify-between gap-3 text-xs cursor-pointer px-3 py-2 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40 hover:border-[var(--shell-border-strong)] transition-colors"
                      >
                        <span className="text-[var(--shell-text-secondary)] font-medium">{prop.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) => setPropsState((p) => ({ ...p, [prop.key]: e.target.checked }))}
                          className="w-4 h-4 accent-neutral-900 dark:accent-neutral-100"
                        />
                      </label>
                    );
                  }
                  if (prop.type === 'select' && prop.options) {
                    return (
                      <div key={prop.key}>
                        <label htmlFor={`ml-${prop.key}`} className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">
                          {prop.label}
                        </label>
                        <select
                          id={`ml-${prop.key}`}
                          value={String(val)}
                          onChange={(e) => setPropsState((p) => ({ ...p, [prop.key]: e.target.value }))}
                          className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                        >
                          {prop.options.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                  return (
                    <div key={prop.key}>
                      <label htmlFor={`ml-${prop.key}`} className="block text-[11px] font-medium text-[var(--shell-text-muted)] mb-1">
                        {prop.label}
                      </label>
                      <input
                        id={`ml-${prop.key}`}
                        type="text"
                        value={String(val)}
                        onChange={(e) => setPropsState((p) => ({ ...p, [prop.key]: e.target.value }))}
                        className="shell-focus w-full h-9 px-2.5 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="px-4 py-3 border-t border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/30 space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--shell-text-muted)]">Platforms</span>
                  <span className="font-mono-tabular text-[var(--shell-text)]">{def.supportedPlatforms.join(' + ')}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--shell-text-muted)]">States</span>
                  <span className="font-mono-tabular text-[var(--shell-text)] text-right truncate">{def.states.join(', ')}</span>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* VARIANTS & STATES */}
      {tab === 'variants' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--shell-text-secondary)]">
              Individual PNG exports on each card or capture the entire gallery as one grouped PNG sheet.
            </p>
            <ExportActions
              targetRef={groupRef}
              componentName={`${def.name}-variants`}
              theme={previewTheme}
              background={pngBackground}
              mode="group-button"
              onFeedback={onToast}
            />
          </div>

          <div
            ref={groupRef}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-1 rounded-xl"
          >
            {variantTiles.map((tile) => (
              <VariantTileCard
                key={tile.key}
                tile={tile}
                def={def}
                baseProps={propsState}
                brand={brand}
                tokens={tokens}
                device={device}
                pngBackground={pngBackground}
                onToast={onToast}
              />
            ))}
          </div>
        </div>
      )}

      {/* SPECIFICATIONS */}
      {tab === 'specs' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
              <h3 className="font-semibold text-[var(--shell-text)]">Anatomy</h3>
              <ul className="space-y-1.5 list-disc pl-4 text-[var(--shell-text-secondary)]">
                {def.anatomy.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
              <h3 className="font-semibold text-[var(--shell-text)]">Keyboard & Accessibility</h3>
              <ul className="space-y-1.5 list-disc pl-4 text-[var(--shell-text-secondary)]">
                {def.keyboardBehavior.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
              <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">Do</h3>
              <ul className="space-y-1.5 list-disc pl-4 text-[var(--shell-text-secondary)]">
                {def.usageDo.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2">
              <h3 className="font-semibold text-red-700 dark:text-red-400">Don’t</h3>
              <ul className="space-y-1.5 list-disc pl-4 text-[var(--shell-text-secondary)]">
                {def.usageDont.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
          </div>

          <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <h3 className="font-semibold text-[var(--shell-text)] mb-2">Platform Adapters</h3>
              <div className="space-y-1.5 text-[var(--shell-text-secondary)]">
                <p><strong className="text-[var(--shell-text)]">Web:</strong> {def.adapters.web}</p>
                <p><strong className="text-[var(--shell-text)]">iOS:</strong> {def.adapters.ios}</p>
                <p><strong className="text-[var(--shell-text)]">Android:</strong> {def.adapters.android}</p>
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-[var(--shell-text)] mb-2">Bound Tokens</h3>
              <div className="flex flex-wrap gap-1.5 font-mono-tabular text-[11px]">
                {def.tokenRefs.map((tok) => (
                  <span key={tok} className="px-2 py-0.5 rounded bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[var(--shell-text-secondary)]">
                    {tok}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* CODE */}
      {tab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            { key: 'react', label: 'React / TSX', code: def.codeTemplate.react },
            { key: 'html', label: 'HTML / CSS', code: def.codeTemplate.html },
          ].map((block) => (
            <section
              key={block.key}
              className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-[var(--shell-border)] flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--shell-text)]">{block.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(block.code);
                    setCopiedCode(block.key);
                    onToast('success', `Copied ${block.label} snippet`);
                    setTimeout(() => setCopiedCode(null), 1500);
                  }}
                  className="shell-focus inline-flex items-center gap-1 text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer"
                >
                  <AppIcon name={copiedCode === block.key ? 'check' : 'content_copy'} size={16} />
                  {copiedCode === block.key ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-4 text-xs font-mono-tabular overflow-x-auto leading-relaxed bg-[var(--shell-surface-subtle)]/40 text-[var(--shell-text)]">
                <code>{block.code}</code>
              </pre>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
