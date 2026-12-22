import React, { useState } from 'react';
import { AppIcon } from './AppIcon';

export interface FilterChipOption {
  value: string;
  label: string;
  count?: number;
}

export interface LibraryFilterState {
  platform: 'all' | 'web' | 'mobile';
  family: string;
  favoritesOnly: boolean;
  hasVariantsOnly: boolean;
  baselineOnly: boolean;
}

export function countActiveFilters(filters: LibraryFilterState, showFamilyFilter = true): number {
  return (
    (filters.platform !== 'all' ? 1 : 0) +
    (showFamilyFilter && filters.family !== 'all' ? 1 : 0) +
    (filters.favoritesOnly ? 1 : 0) +
    (filters.hasVariantsOnly ? 1 : 0) +
    (filters.baselineOnly ? 1 : 0)
  );
}

interface FilterTriggerProps {
  open: boolean;
  activeCount: number;
  onToggle: () => void;
}

export const FilterTrigger: React.FC<FilterTriggerProps> = ({ open, activeCount, onToggle }) => (
  <button
    type="button"
    aria-expanded={open}
    onClick={onToggle}
    className={`shell-focus h-9 px-3 rounded-lg border inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      open || activeCount > 0
        ? 'border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)]'
        : 'border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
    }`}
  >
    <AppIcon name="filter_list" size={16} />
    Filters
    {activeCount > 0 && (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] leading-none">
        {activeCount}
      </span>
    )}
    <AppIcon name={open ? 'expand_less' : 'expand_more'} size={16} />
  </button>
);

interface FilterSummaryChipsProps {
  filters: LibraryFilterState;
  showFamilyFilter?: boolean;
  onChange: (patch: Partial<LibraryFilterState>) => void;
  onReset: () => void;
}

export const FilterSummaryChips: React.FC<FilterSummaryChipsProps> = ({
  filters,
  showFamilyFilter = true,
  onChange,
  onReset,
}) => {
  const activeCount = countActiveFilters(filters, showFamilyFilter);
  if (activeCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {filters.platform !== 'all' && (
        <button
          type="button"
          onClick={() => onChange({ platform: 'all' })}
          className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
        >
          Platform: {filters.platform}
          <AppIcon name="close" size={16} />
        </button>
      )}
      {showFamilyFilter && filters.family !== 'all' && (
        <button
          type="button"
          onClick={() => onChange({ family: 'all' })}
          className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
        >
          {filters.family}
          <AppIcon name="close" size={16} />
        </button>
      )}
      {filters.favoritesOnly && (
        <button
          type="button"
          onClick={() => onChange({ favoritesOnly: false })}
          className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
        >
          Favorites
          <AppIcon name="close" size={16} />
        </button>
      )}
      {filters.hasVariantsOnly && (
        <button
          type="button"
          onClick={() => onChange({ hasVariantsOnly: false })}
          className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
        >
          Has variants
          <AppIcon name="close" size={16} />
        </button>
      )}
      {filters.baselineOnly && (
        <button
          type="button"
          onClick={() => onChange({ baselineOnly: false })}
          className="shell-focus h-7 px-2 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] text-[11px] font-medium text-[var(--shell-text)] inline-flex items-center gap-1 cursor-pointer"
        >
          Baseline
          <AppIcon name="close" size={16} />
        </button>
      )}
      <button
        type="button"
        onClick={onReset}
        className="shell-focus h-7 px-2 text-[11px] font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] underline underline-offset-2 cursor-pointer"
      >
        Clear all
      </button>
    </div>
  );
};

interface FilterDrawerProps {
  filters: LibraryFilterState;
  families: FilterChipOption[];
  showFamilyFilter?: boolean;
  onChange: (patch: Partial<LibraryFilterState>) => void;
}

export const FilterDrawer: React.FC<FilterDrawerProps> = ({
  filters,
  families,
  showFamilyFilter = true,
  onChange,
}) => (
  <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
    {/* Platform */}
    <div className={showFamilyFilter ? 'md:col-span-3 space-y-2' : 'md:col-span-5 space-y-2'}>
      <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Platform</p>
      <div className="inline-flex w-full p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)]">
        {(['all', 'web', 'mobile'] as const).map((plat) => (
          <button
            key={plat}
            type="button"
            onClick={() => onChange({ platform: plat })}
            className={`shell-focus flex-1 py-1.5 rounded-md capitalize font-medium cursor-pointer transition-colors ${
              filters.platform === plat
                ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
            }`}
          >
            {plat}
          </button>
        ))}
      </div>
    </div>

    {/* Family */}
    {showFamilyFilter && (
      <div className="md:col-span-5 space-y-2">
        <label htmlFor="os-filter-family" className="block text-[11px] font-medium text-[var(--shell-text-muted)]">
          Component Family
        </label>
        <select
          id="os-filter-family"
          value={filters.family}
          onChange={(e) => onChange({ family: e.target.value })}
          className="shell-focus w-full h-9 px-3 rounded-lg bg-[var(--shell-surface)] border border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text)]"
        >
          <option value="all">All families</option>
          {families.map((fam) => (
            <option key={fam.value} value={fam.value}>
              {fam.label}
              {fam.count !== undefined ? ` (${fam.count})` : ''}
            </option>
          ))}
        </select>
      </div>
    )}

    {/* Attributes */}
    <div className={showFamilyFilter ? 'md:col-span-4 space-y-2' : 'md:col-span-7 space-y-2'}>
      <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Attributes</p>
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'hasVariantsOnly' as const, label: 'Has variants' },
          { key: 'favoritesOnly' as const, label: 'Favorites' },
          { key: 'baselineOnly' as const, label: 'Baseline' },
        ].map((attr) => {
          const active = filters[attr.key];
          return (
            <button
              key={attr.key}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ [attr.key]: !active })}
              className={`shell-focus h-8 px-2.5 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                active
                  ? 'border-[var(--shell-accent)] bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]'
                  : 'border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/60 text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)]'
              }`}
            >
              {attr.label}
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

interface FilterPanelProps {
  filters: LibraryFilterState;
  families: FilterChipOption[];
  showFamilyFilter?: boolean;
  onChange: (patch: Partial<LibraryFilterState>) => void;
  onReset: () => void;
}

/**
 * Reusable consolidated Filter panel combining Platform, Component Family,
 * and attribute toggles behind a clean toggle trigger + active filter summary.
 */
export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  families,
  showFamilyFilter = true,
  onChange,
  onReset,
}) => {
  const [open, setOpen] = useState(false);
  const activeCount = countActiveFilters(filters, showFamilyFilter);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <FilterTrigger open={open} activeCount={activeCount} onToggle={() => setOpen((v) => !v)} />
        <FilterSummaryChips
          filters={filters}
          showFamilyFilter={showFamilyFilter}
          onChange={onChange}
          onReset={onReset}
        />
      </div>
      {open && (
        <FilterDrawer
          filters={filters}
          families={families}
          showFamilyFilter={showFamilyFilter}
          onChange={onChange}
        />
      )}
    </div>
  );
};
