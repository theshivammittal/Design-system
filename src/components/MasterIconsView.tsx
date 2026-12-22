import React, { useMemo, useRef, useState } from 'react';
import { ALL_CATALOG_ICONS, ICON_CATEGORY_GROUPS } from '../engine/iconCatalog';
import type { PngBackgroundMode } from '../types/designOs';
import { AppIcon, type IconSize } from './ui/AppIcon';
import { ExportActions } from './ui/ExportActions';
import { SearchField } from './ui/Primitives';

interface MasterIconsViewProps {
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const MasterIconsView: React.FC<MasterIconsViewProps> = ({
  resolvedTheme,
  pngBackground,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [filled, setFilled] = useState(false);
  const [size, setSize] = useState<IconSize>(24);
  const [selectedIcon, setSelectedIcon] = useState<string>('layers');

  const previewRef = useRef<HTMLDivElement | null>(null);

  const visibleIcons = useMemo(() => {
    const base =
      category === 'all'
        ? ALL_CATALOG_ICONS
        : ICON_CATEGORY_GROUPS.find((g) => g.id === category)?.icons ?? [];
    const q = query.trim().toLowerCase();
    return q ? base.filter((name) => name.toLowerCase().includes(q)) : base;
  }, [category, query]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(
      () => onToast('success', `Copied ${label}`),
      () => onToast('error', 'Clipboard unavailable.')
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter icon category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="shell-focus h-9 px-3 rounded-lg bg-[var(--shell-surface)] border border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text)]"
          >
            <option value="all">All categories ({ALL_CATALOG_ICONS.length})</option>
            {ICON_CATEGORY_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label} ({g.icons.length})
              </option>
            ))}
          </select>

          <div className="inline-flex p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs">
            {[
              { label: 'Outlined', val: false },
              { label: 'Filled', val: true },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setFilled(opt.val)}
                className={`shell-focus px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  filled === opt.val
                    ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                    : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs font-mono-tabular">
            {([16, 20, 24] as IconSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSize(sz)}
                className={`shell-focus px-2 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  size === sz
                    ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
                    : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>
        </div>

        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search Material Symbols…"
          ariaLabel="Search Material Symbols icons"
          className="w-full sm:w-64"
        />
      </div>

      {/* Selected Icon Inspector Bar */}
      <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div
            ref={previewRef}
            className="w-16 h-16 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] flex items-center justify-center shrink-0 text-[var(--shell-text)]"
          >
            <AppIcon name={selectedIcon} size={size} filled={filled} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold font-mono-tabular text-[var(--shell-text)] truncate">
              {selectedIcon}
            </p>
            <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
              Material Symbols Rounded · {filled ? 'Filled (FILL 1)' : 'Outlined (FILL 0)'} · {size}px
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyText(selectedIcon, `“${selectedIcon}”`)}
            className="shell-focus h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="content_copy" size={16} />
            Name
          </button>
          <button
            type="button"
            onClick={() =>
              copyText(
                `<AppIcon name="${selectedIcon}" size={${size}}${filled ? ' filled' : ''} />`,
                'React JSX'
              )
            }
            className="shell-focus h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="code" size={16} />
            JSX
          </button>
          <ExportActions
            targetRef={previewRef}
            componentName={`icon-${selectedIcon}`}
            variant={filled ? 'filled' : 'outlined'}
            state={`${size}px`}
            theme={resolvedTheme}
            background={pngBackground}
            onFeedback={onToast}
          />
        </div>
      </div>

      {/* Icon Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2.5">
        {visibleIcons.map((name) => {
          const active = selectedIcon === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                setSelectedIcon(name);
                copyText(name, `“${name}”`);
              }}
              className={`shell-focus p-3 rounded-lg border flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--shell-text)] bg-[var(--shell-surface-subtle)]'
                  : 'border-[var(--shell-border)] bg-[var(--shell-surface)] hover:border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)]/60'
              }`}
              title={`Select & copy “${name}”`}
            >
              <AppIcon name={name} size={size} filled={filled} className="text-[var(--shell-text)]" />
              <span className="text-[10px] font-mono-tabular text-[var(--shell-text-muted)] truncate w-full">
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
