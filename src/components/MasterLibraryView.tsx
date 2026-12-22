import React, { useMemo, useRef, useState } from 'react';
import { generateTokenBundle, tokenBundleToCssVars } from '../engine/colorEngine';
import { loadIntakeDrafts, saveIntakeDrafts, type LibraryIntakeDraft } from '../engine/libraryIntake';
import { getMasterLibraryItemById, MASTER_LIBRARY_CATALOG } from '../engine/masterLibraryExtras';
import { buildLibraryPath } from '../engine/router';
import {
  getAccentPreset,
  LIBRARY_FAMILIES,
  resolveLibraryFamily,
  type AccentPresetId,
  type LibraryFamily,
  type MasterLibraryTab,
  type PngBackgroundMode,
} from '../types/designOs';
import type { BrandConfig, ComponentDefinition } from '../types/system';
import { LibraryIntakeModal } from './LibraryIntakeModal';
import { MasterFoundationsView } from './MasterFoundationsView';
import { MasterIconsView } from './MasterIconsView';
import { MasterLibraryDetail, renderAnySpecimen } from './MasterLibraryDetail';
import { MasterTokensStylesView } from './MasterTokensStylesView';
import { AppIcon } from './ui/AppIcon';
import { ExportActions } from './ui/ExportActions';
import {
  countActiveFilters,
  FilterDrawer,
  FilterSummaryChips,
  FilterTrigger,
  type LibraryFilterState,
} from './ui/FilterPanel';
import { EmptyState, ModuleNav, SearchField } from './ui/Primitives';

interface MasterLibraryViewProps {
  activeTab: MasterLibraryTab;
  activeComponentId: string | null;
  favorites: string[];
  accentId: AccentPresetId;
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  onChangeTab: (tab: MasterLibraryTab) => void;
  onSelectComponent: (id: string | null) => void;
  onToggleFavorite: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const LIBRARY_NAV: { id: MasterLibraryTab; label: string }[] = [
  { id: 'foundations', label: 'Foundations' },
  { id: 'components', label: 'Components' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'tokens', label: 'Tokens' },
  { id: 'styles', label: 'Styles' },
  { id: 'icons', label: 'Icons' },
  { id: 'guidelines', label: 'Guidelines' },
  { id: 'favorites', label: 'Favorites' },
];

const FOUNDATION_IDS = new Set([
  'foundation-color',
  'foundation-typography',
  'foundation-spacing',
  'foundation-motion',
  'foundation-iconography',
  'foundation-accessibility',
  'foundation-elevation',
  'foundation-brand-assets',
  'foundation-safe-areas',
]);

const DEFAULT_FILTERS: LibraryFilterState = {
  platform: 'all',
  family: 'all',
  favoritesOnly: false,
  hasVariantsOnly: false,
  baselineOnly: false,
};

function buildDefaultProps(def: ComponentDefinition): Record<string, string | boolean> {
  const init: Record<string, string | boolean> = {};
  def.properties.forEach((p) => {
    init[p.key] = p.defaultValue;
  });
  return init;
}

function getPreviewGeometry(def: ComponentDefinition): { width: string; scale: number } {
  const id = def.id;
  if (id.startsWith('pat-')) {
    return { width: '500px', scale: 0.56 };
  }
  if (
    id === 'data-table' ||
    id === 'lib-split-pane' ||
    id === 'lib-section-header' ||
    id === 'lib-filter-bar' ||
    id === 'nav-header' ||
    id === 'nav-footer' ||
    id === 'nav-command-palette' ||
    id === 'ctrl-transfer' ||
    id === 'ctrl-rich-text' ||
    id === 'nav-carousel'
  ) {
    return { width: '520px', scale: 0.56 };
  }
  if (
    id === 'nav-sidebar' ||
    id === 'nav-drawer' ||
    id === 'nav-dialog' ||
    id === 'nav-sheet' ||
    id === 'nav-bottom-nav' ||
    id === 'nav-appbar' ||
    id === 'nav-tabs' ||
    id === 'nav-breadcrumb' ||
    id === 'nav-stepper' ||
    id === 'nav-pagination' ||
    id === 'lib-activity-feed' ||
    id === 'lib-media-card' ||
    id === 'lib-desc-list' ||
    id === 'lib-confirm-popover' ||
    id === 'data-timeline' ||
    id === 'data-tree' ||
    id === 'data-list' ||
    id === 'fb-empty' ||
    id === 'fb-states' ||
    id === 'fb-alert' ||
    id === 'fb-banner' ||
    id === 'fb-toast' ||
    id === 'fb-snackbar' ||
    id === 'ctrl-date-picker' ||
    id === 'ctrl-upload' ||
    id === 'ctrl-accordion' ||
    id === 'data-chart' ||
    id === 'lib-comparison-bars'
  ) {
    return { width: '400px', scale: 0.72 };
  }
  if (id === 'lib-kpi-card' || id === 'lib-gauge-chart' || id === 'lib-color-picker') {
    return { width: '310px', scale: 0.84 };
  }
  return { width: '300px', scale: 0.94 };
}

function hasVariantSelect(def: ComponentDefinition): boolean {
  return def.properties.some((p) => p.type === 'select' && p.options && p.options.length > 1);
}

/* =========================================================================
   LIVE VISUAL PREVIEW CARD (tight framing + crisp 2x unscaled PNG export)
   ========================================================================= */
const LibraryPreviewCard: React.FC<{
  def: ComponentDefinition;
  family: LibraryFamily;
  brand: BrandConfig;
  tokens: ReturnType<typeof generateTokenBundle>;
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  isFavorite: boolean;
  stablePath: string;
  onOpen: () => void;
  onToggleFavorite: () => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  def,
  family,
  brand,
  tokens,
  resolvedTheme,
  pngBackground,
  isFavorite,
  stablePath,
  onOpen,
  onToggleFavorite,
  onToast,
}) => {
  const captureRef = useRef<HTMLDivElement | null>(null);
  const specimenVars = useMemo(
    () => tokenBundleToCssVars(tokens, brand, resolvedTheme),
    [tokens, brand, resolvedTheme]
  );
  const defaultProps = useMemo(() => buildDefaultProps(def), [def]);
  const geo = useMemo(() => getPreviewGeometry(def), [def]);
  const variantCount = useMemo(() => {
    const sel = def.properties.find((p) => p.type === 'select' && p.options && p.options.length > 1);
    return sel?.options?.length ?? 0;
  }, [def.properties]);

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}${stablePath}`;
    navigator.clipboard?.writeText(url).then(
      () => onToast('success', `Copied link to ${def.name}`),
      () => onToast('error', 'Clipboard unavailable.')
    );
  };

  return (
    <article className="group rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden flex flex-col hover:border-[var(--shell-border-strong)] transition-colors min-w-0">
      {/* Compact Live Visual Preview Stage */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen();
          }
        }}
        aria-label={`Open ${def.name} detail view`}
        className="shell-focus relative h-[144px] w-full overflow-hidden border-b border-[var(--shell-border)] preview-canvas-grid bg-[var(--shell-surface-subtle)] flex items-center justify-center cursor-pointer"
      >
        {/* Top-right Export PNG Actions (ignored in captured image) */}
        <div
          className="absolute top-2 right-2 z-10 opacity-90 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <ExportActions
            targetRef={captureRef}
            componentName={def.name}
            variant="preview"
            theme={resolvedTheme}
            background={pngBackground}
            onFeedback={onToast}
          />
        </div>

        {/* Clean scaled capture container */}
        <div
          className="pointer-events-none select-none flex justify-center"
          style={{
            width: geo.width,
            transform: `scale(${geo.scale})`,
            transformOrigin: 'center center',
          }}
        >
          <div
            ref={captureRef}
            className="ds-specimen rounded-lg p-3 w-full flex items-center justify-center"
            style={{
              ...specimenVars,
              backgroundColor: specimenVars['--ds-bg-page'],
              border: `1px solid ${specimenVars['--ds-border-subtle']}`,
              color: specimenVars['--ds-text-primary'],
            }}
          >
            {renderAnySpecimen(def, defaultProps, brand, tokens, resolvedTheme, 'desktop')}
          </div>
        </div>
      </div>

      {/* Compact Card Metadata & Quick Actions */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpen}
                className="shell-focus text-left text-sm font-semibold text-[var(--shell-text)] hover:underline underline-offset-2 truncate block max-w-full cursor-pointer"
              >
                {def.name}
              </button>
              <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                {family} · {def.supportedPlatforms.join(' + ')}
              </p>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label={`Copy link to ${def.name}`}
                title="Copy stable link"
                className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="link" size={16} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite();
                }}
                aria-label={isFavorite ? `Remove ${def.name} from favorites` : `Add ${def.name} to favorites`}
                aria-pressed={isFavorite}
                title={isFavorite ? 'Remove favorite' : 'Favorite'}
                className="shell-focus w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="star" size={16} filled={isFavorite} />
              </button>
            </div>
          </div>

          <p className="text-xs text-[var(--shell-text-secondary)] leading-snug line-clamp-2">
            {def.summary}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2.5 border-t border-[var(--shell-border)] text-xs">
          <span className="text-[11px] text-[var(--shell-text-muted)] font-mono-tabular">
            {variantCount > 0 ? `${variantCount} variants · ` : ''}
            {def.states.length} states
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="shell-focus inline-flex items-center gap-1 font-medium text-[var(--shell-text)] hover:underline underline-offset-2 cursor-pointer"
          >
            Inspect
            <AppIcon name="arrow_forward" size={16} />
          </button>
        </div>
      </div>
    </article>
  );
};

/* =========================================================================
   FAMILY SECTION (with grouped PNG sheet export)
   ========================================================================= */
const FamilySection: React.FC<{
  family: LibraryFamily;
  items: ComponentDefinition[];
  brand: BrandConfig;
  tokens: ReturnType<typeof generateTokenBundle>;
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  favorites: string[];
  activeTab: MasterLibraryTab;
  onSelectComponent: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  family,
  items,
  brand,
  tokens,
  resolvedTheme,
  pngBackground,
  favorites,
  activeTab,
  onSelectComponent,
  onToggleFavorite,
  onToast,
}) => {
  const groupRef = useRef<HTMLDivElement | null>(null);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--shell-border)]">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-sm font-semibold text-[var(--shell-text)]">{family}</h2>
          <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
            {items.length} {items.length === 1 ? 'component' : 'components'}
          </span>
        </div>
        <ExportActions
          targetRef={groupRef}
          componentName={`family-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
          theme={resolvedTheme}
          background={pngBackground}
          mode="group-button"
          onFeedback={onToast}
        />
      </div>

      <div ref={groupRef} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 rounded-xl">
        {items.map((def) => (
          <LibraryPreviewCard
            key={def.id}
            def={def}
            family={family}
            brand={brand}
            tokens={tokens}
            resolvedTheme={resolvedTheme}
            pngBackground={pngBackground}
            isFavorite={favorites.includes(def.id)}
            stablePath={buildLibraryPath(activeTab, def.id)}
            onOpen={() => onSelectComponent(def.id)}
            onToggleFavorite={() => onToggleFavorite(def.id)}
            onToast={onToast}
          />
        ))}
      </div>
    </section>
  );
};

/* =========================================================================
   MAIN MASTER LIBRARY VIEW
   ========================================================================= */
export const MasterLibraryView: React.FC<MasterLibraryViewProps> = ({
  activeTab,
  activeComponentId,
  favorites,
  accentId,
  resolvedTheme,
  pngBackground,
  onChangeTab,
  onSelectComponent,
  onToggleFavorite,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<LibraryFilterState>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grouped' | 'grid'>('grouped');
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [drafts, setDrafts] = useState<LibraryIntakeDraft[]>(() => loadIntakeDrafts());

  const flatGroupRef = useRef<HTMLDivElement | null>(null);

  // Independent universal monochrome BrandConfig for Master Library (decoupled from Generator projects)
  const accent = getAccentPreset(accentId);
  const universalBrand: BrandConfig = useMemo(
    () => ({
      primaryHex: accent.lightBg,
      secondaryHex: '',
      secondaryAuto: true,
      neutralTint: 0.002,
      headingFont: 'DM Sans',
      bodyFont: 'DM Sans',
      cornerStyle: 'soft',
      density: 'regular',
      stylePreset: 'minimal',
      iconStyle: 'rounded',
      iconWeight: 400,
      themes: ['light', 'dark', 'high-contrast'],
      rtl: false,
      applyBrandToPreviews: true,
    }),
    [accent.lightBg]
  );

  const universalTokens = useMemo(() => generateTokenBundle(universalBrand), [universalBrand]);

  // Exclude foundations from Components tab; separate Patterns cleanly (zero duplicates)
  const componentItems = useMemo(
    () =>
      MASTER_LIBRARY_CATALOG.filter(
        (def) => !FOUNDATION_IDS.has(def.id) && resolveLibraryFamily(def) !== 'Patterns'
      ),
    []
  );

  const patternItems = useMemo(
    () => MASTER_LIBRARY_CATALOG.filter((def) => resolveLibraryFamily(def) === 'Patterns'),
    []
  );

  const familyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    componentItems.forEach((def) => {
      const fam = resolveLibraryFamily(def);
      counts.set(fam, (counts.get(fam) ?? 0) + 1);
    });
    return LIBRARY_FAMILIES.filter((f) => f !== 'Patterns' && (counts.get(f) ?? 0) > 0).map(
      (f) => ({ value: f, label: f, count: counts.get(f) ?? 0 })
    );
  }, [componentItems]);

  const filteredCatalog = useMemo(() => {
    const source =
      activeTab === 'patterns'
        ? patternItems
        : activeTab === 'favorites'
        ? MASTER_LIBRARY_CATALOG.filter((c) => !FOUNDATION_IDS.has(c.id) && favorites.includes(c.id))
        : componentItems;

    const q = query.trim().toLowerCase();
    return source.filter((def) => {
      const fam = resolveLibraryFamily(def);
      if (activeTab === 'components' && filters.family !== 'all' && fam !== filters.family) {
        return false;
      }
      if (filters.platform !== 'all' && !def.supportedPlatforms.includes(filters.platform)) {
        return false;
      }
      if (filters.favoritesOnly && !favorites.includes(def.id)) {
        return false;
      }
      if (filters.hasVariantsOnly && !hasVariantSelect(def)) {
        return false;
      }
      if (filters.baselineOnly && !def.baseline) {
        return false;
      }
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.summary.toLowerCase().includes(q) ||
        fam.toLowerCase().includes(q) ||
        def.group.toLowerCase().includes(q)
      );
    });
  }, [activeTab, componentItems, patternItems, favorites, query, filters]);

  const groupedByFamily = useMemo(() => {
    const map = new Map<LibraryFamily, ComponentDefinition[]>();
    filteredCatalog.forEach((def) => {
      const fam = resolveLibraryFamily(def);
      const list = map.get(fam) ?? [];
      list.push(def);
      map.set(fam, list);
    });
    return LIBRARY_FAMILIES.filter((fam) => map.has(fam)).map((fam) => ({
      family: fam,
      items: map.get(fam)!,
    }));
  }, [filteredCatalog]);

  const handleSaveDraft = (draft: LibraryIntakeDraft) => {
    const next = [draft, ...drafts];
    const res = saveIntakeDrafts(next);
    if (res.ok) {
      setDrafts(next);
      onToast('success', `Saved “${draft.title}” design reference`);
    } else {
      onToast('error', res.error ?? 'Could not save design reference locally.');
    }
  };

  const handleDeleteDraft = (id: string) => {
    const next = drafts.filter((d) => d.id !== id);
    const res = saveIntakeDrafts(next);
    if (res.ok) {
      setDrafts(next);
      onToast('info', 'Removed saved design reference');
    } else {
      onToast('error', res.error ?? 'Could not update saved references.');
    }
  };

  // Detail inspector view (supports both COMPONENT_REGISTRY and MASTER_LIBRARY_EXTRAS)
  const activeDef = activeComponentId ? getMasterLibraryItemById(activeComponentId) : undefined;
  if (activeDef) {
    return (
      <MasterLibraryDetail
        def={activeDef}
        brand={universalBrand}
        tokens={universalTokens}
        defaultTheme={resolvedTheme}
        pngBackground={pngBackground}
        isFavorite={favorites.includes(activeDef.id)}
        stableUrl={buildLibraryPath(activeTab, activeDef.id)}
        onToggleFavorite={() => onToggleFavorite(activeDef.id)}
        onBack={() => onSelectComponent(null)}
        onToast={onToast}
      />
    );
  }

  const showFamilyFilter = activeTab === 'components';
  const showFamilyGroups = activeTab === 'components' && filters.family === 'all' && viewMode === 'grouped';
  const activeFilterCount = countActiveFilters(filters, showFamilyFilter);

  return (
    <div className="space-y-5">
      <ModuleNav
        items={LIBRARY_NAV.map((item) => ({
          ...item,
          count:
            item.id === 'favorites'
              ? favorites.length
              : item.id === 'guidelines' && drafts.length > 0
              ? drafts.length
              : undefined,
        }))}
        activeId={activeTab}
        onChange={(id) => {
          setQuery('');
          onChangeTab(id as MasterLibraryTab);
        }}
        ariaLabel="Master Library sections"
      />

      {/* FOUNDATIONS */}
      {activeTab === 'foundations' && (
        <MasterFoundationsView
          tokens={universalTokens}
          resolvedTheme={resolvedTheme}
          pngBackground={pngBackground}
          onToast={onToast}
        />
      )}

      {/* COMPONENTS / PATTERNS / FAVORITES */}
      {(activeTab === 'components' || activeTab === 'patterns' || activeTab === 'favorites') && (
        <div className="space-y-4">
          {/* Single Consistent Responsive Toolbar: Filters · Search · Result Count · View Controls · Add Design */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5">
              <FilterTrigger
                open={filtersOpen}
                activeCount={activeFilterCount}
                onToggle={() => setFiltersOpen((v) => !v)}
              />

              <SearchField
                value={query}
                onChange={setQuery}
                placeholder={`Search ${activeTab}…`}
                ariaLabel={`Search Master Library ${activeTab}`}
                className="flex-1 min-w-[180px]"
              />

              <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)] whitespace-nowrap px-1 shrink-0">
                {filteredCatalog.length} {filteredCatalog.length === 1 ? 'result' : 'results'}
              </span>

              {activeTab === 'components' && (
                <div
                  role="group"
                  aria-label="Library view mode"
                  className="inline-flex p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grouped')}
                    aria-pressed={viewMode === 'grouped'}
                    title="Group by family"
                    aria-label="Group by family"
                    className={`shell-focus h-7 px-2 inline-flex items-center gap-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      viewMode === 'grouped'
                        ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                        : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                    }`}
                  >
                    <AppIcon name="view_agenda" size={16} />
                    <span className="hidden sm:inline">Families</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    title="Grid view"
                    aria-label="Grid view"
                    className={`shell-focus h-7 px-2 inline-flex items-center gap-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                        : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                    }`}
                  >
                    <AppIcon name="grid_view" size={16} />
                    <span className="hidden sm:inline">Grid</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIntakeOpen(true)}
                className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              >
                <AppIcon name="add" size={16} />
                Add Design
              </button>
            </div>

            <FilterSummaryChips
              filters={filters}
              showFamilyFilter={showFamilyFilter}
              onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />

            {filtersOpen && (
              <FilterDrawer
                filters={filters}
                families={familyOptions}
                showFamilyFilter={showFamilyFilter}
                onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              />
            )}
          </div>

          {filteredCatalog.length === 0 ? (
            activeTab === 'favorites' && favorites.length === 0 ? (
              <EmptyState
                icon="star"
                title="No favorites yet"
                description="Save components or patterns you reference frequently so they appear here for fast access."
                action={
                  <button
                    type="button"
                    onClick={() => onChangeTab('components')}
                    className="shell-focus h-9 px-4 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer"
                  >
                    Browse Components
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon="search"
                title="No matching items"
                description="Adjust your filters or search query to explore other families in the Master Library."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setFilters(DEFAULT_FILTERS);
                    }}
                    className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                  >
                    Clear filters
                  </button>
                }
              />
            )
          ) : showFamilyGroups ? (
            <div className="space-y-7">
              {groupedByFamily.map(({ family, items }) => (
                <FamilySection
                  key={family}
                  family={family}
                  items={items}
                  brand={universalBrand}
                  tokens={universalTokens}
                  resolvedTheme={resolvedTheme}
                  pngBackground={pngBackground}
                  favorites={favorites}
                  activeTab={activeTab}
                  onSelectComponent={onSelectComponent}
                  onToggleFavorite={onToggleFavorite}
                  onToast={onToast}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--shell-border)]">
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">
                  {activeTab === 'components'
                    ? filters.family !== 'all'
                      ? filters.family
                      : 'All Components'
                    : activeTab === 'patterns'
                    ? 'Patterns'
                    : 'Saved Favorites'}
                </h2>
                <ExportActions
                  targetRef={flatGroupRef}
                  componentName={`library-${activeTab}-${filters.family}`}
                  theme={resolvedTheme}
                  background={pngBackground}
                  mode="group-button"
                  onFeedback={onToast}
                />
              </div>

              <div ref={flatGroupRef} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 rounded-xl">
                {filteredCatalog.map((def) => (
                  <LibraryPreviewCard
                    key={def.id}
                    def={def}
                    family={resolveLibraryFamily(def)}
                    brand={universalBrand}
                    tokens={universalTokens}
                    resolvedTheme={resolvedTheme}
                    pngBackground={pngBackground}
                    isFavorite={favorites.includes(def.id)}
                    stablePath={buildLibraryPath(activeTab, def.id)}
                    onOpen={() => onSelectComponent(def.id)}
                    onToggleFavorite={() => onToggleFavorite(def.id)}
                    onToast={onToast}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOKENS (Primitive / Semantic / Component) */}
      {activeTab === 'tokens' && (
        <MasterTokensStylesView
          mode="tokens"
          tokens={universalTokens}
          resolvedTheme={resolvedTheme}
          pngBackground={pngBackground}
          onToast={onToast}
        />
      )}

      {/* DEDICATED STYLES SECTION (Figma-compatible Typography / Color / Effect / Grid) */}
      {activeTab === 'styles' && (
        <MasterTokensStylesView
          mode="styles"
          tokens={universalTokens}
          resolvedTheme={resolvedTheme}
          pngBackground={pngBackground}
          onToast={onToast}
        />
      )}

      {/* UNIFIED MATERIAL SYMBOLS ICONS */}
      {activeTab === 'icons' && (
        <MasterIconsView
          resolvedTheme={resolvedTheme}
          pngBackground={pngBackground}
          onToast={onToast}
        />
      )}

      {/* GUIDELINES & SAVED DESIGN REFERENCES */}
      {activeTab === 'guidelines' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Master Library vs. Generator',
                body: 'The Master Library holds universal, platform-agnostic foundations and interactive components. Project-specific scopes live separately under Design System → Create Design System so client requirements never contaminate your core system.',
              },
              {
                title: 'Three-Tier Token Architecture',
                body: 'Primitive scales (50–950, 4px spacing, radii, motion) feed semantic aliases (surface, text, action, border, status) and component mappings. Figma-compatible Styles mirror the exact semantic hierarchy.',
              },
              {
                title: 'Verification Honesty',
                body: 'Automated contrast checks validate color-token pairs only—they do not certify full keyboard navigation, screen-reader behavior, or focus order across every interaction. Manual QA checklists remain essential.',
              },
              {
                title: 'Role Alongside Notion & Figma',
                body: 'Keep long-form UX playbooks and research essays in Notion and editable vector systems in Figma. Design OS focuses on interactive UI evidence, 2× PNG exports, structured token JSON, and reusable code references.',
              },
            ].map((card) => (
              <section
                key={card.title}
                className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2"
              >
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">{card.title}</h2>
                <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">{card.body}</p>
              </section>
            ))}
          </div>

          {/* Saved Design References (extensible intake queue) */}
          <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--shell-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--shell-text)]">Saved Design References</h2>
                <p className="text-xs text-[var(--shell-text-muted)]">
                  Collect upcoming components from local screenshots (with palette extraction), reference links, or specifications. Stored locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIntakeOpen(true)}
                className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer shrink-0"
              >
                <AppIcon name="add" size={16} />
                Add Design
              </button>
            </div>

            {drafts.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <AppIcon name="add_box" size={24} className="text-[var(--shell-text-muted)] mx-auto" />
                <p className="text-xs font-medium text-[var(--shell-text)]">No saved references yet</p>
                <p className="text-xs text-[var(--shell-text-muted)] max-w-md mx-auto">
                  Use Add Design to collect a screenshot reference, paste a Figma/GitHub link, or write a component spec for future additions.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--shell-border)]">
                {drafts.map((draft) => {
                  const sourceIcon =
                    draft.sourceType === 'screenshot'
                      ? 'add_photo_alternate'
                      : draft.sourceType === 'reference-link'
                      ? 'link'
                      : 'auto_awesome';
                  return (
                    <div
                      key={draft.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {draft.screenshotPreviewUrl ? (
                          <img
                            src={draft.screenshotPreviewUrl}
                            alt={draft.title}
                            className="w-16 h-12 rounded-md border border-[var(--shell-border)] object-cover shrink-0 bg-[var(--shell-surface-subtle)]"
                          />
                        ) : (
                          <span className="w-10 h-10 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] inline-flex items-center justify-center text-[var(--shell-text-secondary)] shrink-0">
                            <AppIcon name={sourceIcon} size={20} />
                          </span>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--shell-text)]">{draft.title}</span>
                            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[var(--shell-text-secondary)]">
                              {draft.family}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-[var(--shell-text-muted)]">
                              {draft.platforms.join(' + ')}
                            </span>
                          </div>
                          {draft.notes && (
                            <p className="text-xs text-[var(--shell-text-secondary)]">{draft.notes}</p>
                          )}
                          {draft.referenceUrl && (
                            <p className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] truncate max-w-md">
                              {draft.referenceUrl}
                            </p>
                          )}
                          {draft.specPrompt && (
                            <p className="text-[11px] text-[var(--shell-text-muted)] line-clamp-2 max-w-xl">
                              Spec: {draft.specPrompt}
                            </p>
                          )}
                          {draft.extractedSwatches && draft.extractedSwatches.length > 0 && (
                            <div className="flex items-center gap-1 pt-0.5">
                              {draft.extractedSwatches.map((hex) => (
                                <span
                                  key={hex}
                                  title={hex}
                                  className="w-4 h-4 rounded border border-black/15 dark:border-white/15"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono-tabular text-[var(--shell-text-muted)]">
                          {new Date(draft.createdAt).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteDraft(draft.id)}
                          aria-label={`Remove ${draft.title}`}
                          className="shell-focus w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--shell-text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
                        >
                          <AppIcon name="delete" size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <LibraryIntakeModal
        open={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        onSaveDraft={handleSaveDraft}
      />
    </div>
  );
};
