import React, { useState } from 'react';
import type { BrandConfig, ComponentDefinition, DeviceContext, ThemeMode, TokenBundle } from '../types/system';
import { AppIcon } from './ui/AppIcon';

export const EXTRA_LIBRARY_IDS = new Set([
  'lib-filter-bar',
  'lib-kpi-card',
  'lib-media-card',
  'lib-confirm-popover',
  'lib-desc-list',
  'lib-activity-feed',
  'lib-color-picker',
  'lib-gauge-chart',
  'lib-comparison-bars',
  'lib-split-pane',
  'lib-section-header',
]);

export const MasterLibraryExtraSpecimen: React.FC<{
  def: ComponentDefinition;
  propsState: Record<string, string | boolean>;
  brand: BrandConfig;
  tokens: TokenBundle;
  theme: ThemeMode;
  device: DeviceContext;
}> = ({ def, propsState, tokens, theme }) => {
  const sem = tokens.semantic[theme];

  // Local interactive states
  const [activeChips, setActiveChips] = useState<string[]>(['Platform: Web', 'Status: Ready']);
  const [sortOrder, setSortOrder] = useState('Recent');
  const [popOpen, setPopOpen] = useState(true);
  const [popResult, setPopResult] = useState<string | null>(null);
  const [pickedHex, setPickedHex] = useState('#171717');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [selectedRow, setSelectedRow] = useState(0);

  const cardSurface: React.CSSProperties = {
    backgroundColor: 'var(--ds-bg-surface)',
    border: '1px solid var(--ds-border-subtle)',
    color: 'var(--ds-text-primary)',
    borderRadius: 'var(--ds-radius-lg)',
  };

  if (def.id === 'lib-filter-bar') {
    const showSort = propsState.showSort !== false;
    const showCounts = propsState.showCounts !== false;
    const allPresets = ['Platform: Web', 'Status: Ready', 'Has Variants', 'WCAG AA'];
    return (
      <div className="w-full max-w-lg p-3.5 space-y-3" style={cardSurface}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {allPresets.map((chip) => {
              const active = activeChips.includes(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    setActiveChips((prev) =>
                      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
                    )
                  }
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--ds-action-primary)' : 'var(--ds-bg-subtle)',
                    color: active ? 'var(--ds-action-fg)' : 'var(--ds-text-secondary)',
                    border: '1px solid var(--ds-border-subtle)',
                  }}
                >
                  {chip}
                  {active && <AppIcon name="close" size={16} />}
                </button>
              );
            })}
          </div>
          {showSort && (
            <button
              type="button"
              onClick={() => setSortOrder((s) => (s === 'Recent' ? 'A–Z' : 'Recent'))}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              style={{
                border: '1px solid var(--ds-border-control)',
                color: 'var(--ds-text-primary)',
                backgroundColor: 'var(--ds-bg-surface)',
              }}
            >
              <AppIcon name="sort" size={16} />
              {sortOrder}
            </button>
          )}
        </div>
        <div className="flex items-center justify-between pt-2 text-[11px]" style={{ borderTop: '1px solid var(--ds-border-subtle)', color: 'var(--ds-text-muted)' }}>
          <span>{showCounts ? `${Math.max(4, 38 - activeChips.length * 6)} matching items` : 'Active filters applied'}</span>
          {activeChips.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveChips([])}
              className="font-medium underline underline-offset-2 cursor-pointer"
              style={{ color: 'var(--ds-text-primary)' }}
            >
              Clear all
            </button>
          )}
        </div>
      </div>
    );
  }

  if (def.id === 'lib-kpi-card') {
    const trend = String(propsState.trend ?? 'positive');
    const showSpark = propsState.showSpark !== false;
    const trendMeta =
      trend === 'negative'
        ? { icon: 'trending_down', delta: '−2.1%', color: sem['color/status/error/text'], bg: sem['color/status/error/bg'] }
        : trend === 'neutral'
        ? { icon: 'remove', delta: '0.0%', color: 'var(--ds-text-secondary)', bg: 'var(--ds-bg-subtle)' }
        : { icon: 'trending_up', delta: '+14.2%', color: sem['color/status/success/text'], bg: sem['color/status/success/bg'] };
    const bars = [32, 46, 38, 60, 52, 74, 88];
    return (
      <article className="w-full max-w-xs p-5 space-y-3" style={cardSurface}>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span style={{ color: 'var(--ds-text-muted)' }}>Active Workspaces</span>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono-tabular font-medium"
            style={{ backgroundColor: trendMeta.bg, color: trendMeta.color }}
          >
            <AppIcon name={trendMeta.icon} size={16} />
            {trendMeta.delta}
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-semibold font-mono-tabular tracking-tight">12,480</p>
            <p className="text-[11px] mt-1" style={{ color: 'var(--ds-text-muted)' }}>
              vs 10,928 prior 30 days
            </p>
          </div>
          {showSpark && (
            <div className="flex items-end gap-1 h-10" aria-hidden="true">
              {bars.map((val, idx) => (
                <span
                  key={idx}
                  className="w-2 rounded-xs"
                  style={{
                    height: `${val}%`,
                    backgroundColor: idx === bars.length - 1 ? 'var(--ds-action-primary)' : 'var(--ds-border-control)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </article>
    );
  }

  if (def.id === 'lib-media-card') {
    const horizontal = propsState.layout === 'horizontal';
    const showMeta = propsState.showMeta !== false;
    return (
      <article
        className={`w-full overflow-hidden ${horizontal ? 'max-w-md flex flex-col sm:flex-row' : 'max-w-xs flex flex-col'}`}
        style={cardSurface}
      >
        <div
          className={`flex items-center justify-center shrink-0 ${horizontal ? 'sm:w-36 h-28 sm:h-auto' : 'aspect-[16/9]'}`}
          style={{ backgroundColor: 'var(--ds-bg-subtle)', color: 'var(--ds-text-muted)' }}
        >
          <AppIcon name="interests" size={24} />
        </div>
        <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
          <div>
            <p className="text-[11px] font-medium" style={{ color: 'var(--ds-text-muted)' }}>
              Foundations · Spec
            </p>
            <h4 className="text-sm font-semibold mt-0.5 truncate">Token Architecture Guide</h4>
            <p className="text-xs mt-1 leading-relaxed line-clamp-2" style={{ color: 'var(--ds-text-secondary)' }}>
              Connecting primitive scales cleanly to semantic and component aliases.
            </p>
          </div>
          {showMeta && (
            <div className="pt-2.5 flex items-center justify-between text-xs" style={{ borderTop: '1px solid var(--ds-border-subtle)' }}>
              <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>v2.4</span>
              <span className="inline-flex items-center gap-1 font-medium">
                Read guide
                <AppIcon name="arrow_forward" size={16} />
              </span>
            </div>
          )}
        </div>
      </article>
    );
  }

  if (def.id === 'lib-confirm-popover') {
    const destructive = propsState.tone !== 'neutral';
    return (
      <div className="flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setPopOpen((v) => !v);
            setPopResult(null);
          }}
          className="h-9 px-3.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          style={{ border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}
        >
          <AppIcon name={destructive ? 'delete' : 'archive'} size={16} />
          {destructive ? 'Delete snapshot' : 'Archive item'}
        </button>
        {popOpen && (
          <div
            role="dialog"
            aria-label="Confirm action"
            className="w-64 p-3.5 shadow-lg space-y-2.5 text-xs"
            style={{
              backgroundColor: 'var(--ds-bg-raised)',
              border: '1px solid var(--ds-border-control)',
              borderRadius: 'var(--ds-radius-lg)',
            }}
          >
            <p className="font-semibold">
              {destructive ? 'Delete this snapshot?' : 'Archive this record?'}
            </p>
            <p style={{ color: 'var(--ds-text-secondary)' }}>
              {destructive ? 'This action cannot be undone from local history.' : 'You can restore archived items later.'}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPopOpen(false)}
                className="h-7 px-2.5 rounded text-[11px] font-medium cursor-pointer"
                style={{ border: '1px solid var(--ds-border-control)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopOpen(false);
                  setPopResult(destructive ? 'Snapshot deleted' : 'Record archived');
                }}
                className="h-7 px-2.5 rounded text-[11px] font-medium cursor-pointer"
                style={{
                  backgroundColor: destructive ? sem['color/status/error/text'] : 'var(--ds-action-primary)',
                  color: '#FFFFFF',
                }}
              >
                {destructive ? 'Delete' : 'Confirm'}
              </button>
            </div>
          </div>
        )}
        {popResult && <span className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>{popResult}</span>}
      </div>
    );
  }

  if (def.id === 'lib-desc-list') {
    const isGrid = propsState.columns === 'grid';
    const copyable = propsState.copyable !== false;
    const rows = [
      { label: 'Token Namespace', value: 'os.semantic.surface' },
      { label: 'Contrast Floor', value: '4.5:1 (AA)' },
      { label: 'Corner Radius', value: '8px (--os-radius-md)' },
      { label: 'Platform Target', value: 'Web + iOS + Android' },
    ];
    return (
      <dl
        className={`w-full max-w-md p-4 text-xs ${isGrid ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5' : 'divide-y divide-[var(--ds-border-subtle)]'}`}
        style={cardSurface}
      >
        {rows.map((row, idx) => (
          <div key={row.label} className={isGrid ? '' : 'py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3'}>
            <dt className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>{row.label}</dt>
            <dd className="font-mono-tabular font-medium inline-flex items-center gap-1.5 mt-0.5">
              <span>{row.value}</span>
              {copyable && (
                <button
                  type="button"
                  aria-label={`Copy ${row.label}`}
                  onClick={() => {
                    navigator.clipboard?.writeText(row.value);
                    setCopiedIdx(idx);
                    setTimeout(() => setCopiedIdx(null), 1200);
                  }}
                  className="opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <AppIcon name={copiedIdx === idx ? 'check' : 'content_copy'} size={16} />
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  if (def.id === 'lib-activity-feed') {
    const showConnectors = propsState.showConnectors !== false;
    const compact = propsState.compact === true;
    const events = [
      { actor: 'SM', action: 'Published Button v2.4 tokens', time: '12m ago', icon: 'check_circle' },
      { actor: 'HG', action: 'Updated mobile target spacing to 48dp', time: '2h ago', icon: 'edit' },
      { actor: 'AR', action: 'Approved contrast audit for Dark mode', time: 'Yesterday', icon: 'verified' },
    ];
    return (
      <ol className={`w-full max-w-md p-4 ${compact ? 'space-y-2' : 'space-y-4'}`} style={cardSurface}>
        {events.map((ev, idx) => (
          <li key={ev.action} className="relative flex items-start gap-3 text-xs">
            {showConnectors && idx < events.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-3.5 top-7 bottom-[-16px] w-px"
                style={{ backgroundColor: 'var(--ds-border-subtle)' }}
              />
            )}
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0 z-10"
              style={{ backgroundColor: 'var(--ds-bg-subtle)', border: '1px solid var(--ds-border-subtle)' }}
            >
              {ev.actor}
            </span>
            <div className="flex-1 min-w-0 pt-0.5">
              <p className="font-medium leading-snug">{ev.action}</p>
              <p className="text-[11px] font-mono-tabular mt-0.5" style={{ color: 'var(--ds-text-muted)' }}>
                {ev.time}
              </p>
            </div>
            <AppIcon name={ev.icon} size={16} className="opacity-60 mt-1 shrink-0" />
          </li>
        ))}
      </ol>
    );
  }

  if (def.id === 'lib-color-picker') {
    const swatches = ['#171717', '#334155', '#1D4ED8', '#4338CA', '#047857', '#B45309'];
    const showHex = propsState.showHex !== false;
    const showContrast = propsState.showContrast !== false;
    return (
      <div className="w-full max-w-xs p-4 space-y-3" style={cardSurface}>
        <div role="radiogroup" aria-label="Color swatch presets" className="grid grid-cols-6 gap-2">
          {swatches.map((hex) => {
            const active = pickedHex.toUpperCase() === hex.toUpperCase();
            return (
              <button
                key={hex}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`Select ${hex}`}
                onClick={() => setPickedHex(hex)}
                className="h-8 rounded-md flex items-center justify-center cursor-pointer transition-transform"
                style={{
                  backgroundColor: hex,
                  border: active ? '2px solid var(--ds-focus-ring)' : '1px solid rgba(128,128,128,0.25)',
                }}
              >
                {active && <AppIcon name="check" size={16} className="text-white" />}
              </button>
            );
          })}
        </div>
        {showHex && (
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-md shrink-0 border border-black/15" style={{ backgroundColor: pickedHex }} />
            <input
              type="text"
              value={pickedHex}
              onChange={(e) => setPickedHex(e.target.value)}
              aria-label="Custom HEX value"
              className="flex-1 h-8 px-2.5 text-xs font-mono-tabular rounded-md"
              style={{
                border: '1px solid var(--ds-border-control)',
                backgroundColor: 'var(--ds-bg-page)',
                color: 'var(--ds-text-primary)',
              }}
            />
          </div>
        )}
        {showContrast && (
          <div className="px-2.5 py-1.5 rounded-md flex items-center justify-between text-[11px]" style={{ backgroundColor: pickedHex, color: '#FFFFFF' }}>
            <span>White label preview</span>
            <span className="font-mono-tabular">AA+</span>
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'lib-gauge-chart') {
    const val = Number(propsState.value ?? 78);
    const arc = propsState.shape === 'arc';
    const r = 38;
    const c = 2 * Math.PI * r;
    const dashOffset = arc ? (c / 2) * (1 - val / 100) : c * (1 - val / 100);
    return (
      <div
        role="progressbar"
        aria-valuenow={val}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="System readiness"
        className="flex flex-col items-center justify-center p-4"
        style={cardSurface}
      >
        <div className="relative flex items-center justify-center" style={{ width: 112, height: arc ? 68 : 112 }}>
          <svg viewBox={arc ? '0 0 100 60' : '0 0 100 100'} className="w-full h-full">
            {arc ? (
              <>
                <path d="M 12 50 A 38 38 0 0 1 88 50" fill="none" stroke="var(--ds-border-subtle)" strokeWidth="9" strokeLinecap="round" />
                <path
                  d="M 12 50 A 38 38 0 0 1 88 50"
                  fill="none"
                  stroke="var(--ds-action-primary)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={c / 2}
                  strokeDashoffset={dashOffset}
                />
              </>
            ) : (
              <>
                <circle cx="50" cy="50" r={r} fill="none" stroke="var(--ds-border-subtle)" strokeWidth="9" />
                <circle
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke="var(--ds-action-primary)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 50 50)"
                />
              </>
            )}
          </svg>
          <span
            className={`absolute font-semibold font-mono-tabular ${arc ? 'bottom-1 text-lg' : 'text-xl'}`}
            style={{ color: 'var(--ds-text-primary)' }}
          >
            {val}%
          </span>
        </div>
        <span className="text-[11px] mt-1" style={{ color: 'var(--ds-text-muted)' }}>
          Token coverage
        </span>
      </div>
    );
  }

  if (def.id === 'lib-comparison-bars') {
    const showPercent = propsState.showPercent !== false;
    const raw = [
      { label: 'Controls', count: 42 },
      { label: 'Navigation', count: 24 },
      { label: 'Data & Charts', count: 19 },
      { label: 'Overlays', count: 15 },
    ];
    const items = propsState.sortDesc === false ? [...raw].reverse() : raw;
    const max = Math.max(...items.map((i) => i.count));
    return (
      <ul className="w-full max-w-sm p-4 space-y-3 text-xs" style={cardSurface}>
        {items.map((item) => (
          <li key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium truncate">{item.label}</span>
              <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>
                {showPercent ? `${item.count}%` : item.count}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ds-bg-subtle)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${(item.count / max) * 100}%`, backgroundColor: 'var(--ds-action-primary)' }}
              />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (def.id === 'lib-split-pane') {
    const balanced = propsState.ratio === 'even';
    const items = ['Button', 'Text Field', 'Dialog'];
    return (
      <div
        className={`w-full max-w-md grid overflow-hidden text-xs ${balanced ? 'grid-cols-2' : 'grid-cols-[120px_1fr]'}`}
        style={{ ...cardSurface, minHeight: 132 }}
      >
        <div className="p-2 space-y-1" style={{ borderRight: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-subtle)' }}>
          {items.map((name, idx) => (
            <button
              key={name}
              type="button"
              onClick={() => setSelectedRow(idx)}
              className="w-full text-left px-2 py-1.5 rounded text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: selectedRow === idx ? 'var(--ds-bg-surface)' : 'transparent',
                color: selectedRow === idx ? 'var(--ds-text-primary)' : 'var(--ds-text-secondary)',
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="p-3.5 space-y-1.5">
          <p className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>Inspector</p>
          <p className="text-sm font-semibold">{items[selectedRow]}</p>
          <p className="text-[11px]" style={{ color: 'var(--ds-text-secondary)' }}>
            Synced detail canvas updates immediately when selecting items on the left.
          </p>
        </div>
      </div>
    );
  }

  // lib-section-header
  const showEyebrow = propsState.showEyebrow !== false;
  const showActions = propsState.showActions !== false;
  return (
    <header
      className="w-full max-w-lg pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
      style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}
    >
      <div className="min-w-0">
        {showEyebrow && (
          <p className="text-[11px] font-medium mb-1" style={{ color: 'var(--ds-text-muted)' }}>
            Workspace · Library
          </p>
        )}
        <h3 className="text-lg font-semibold tracking-tight">Component Specifications</h3>
        <p className="text-xs mt-0.5" style={{ color: 'var(--ds-text-secondary)' }}>
          Reusable foundations, states, and export-ready tokens.
        </p>
      </div>
      {showActions && (
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="h-8 px-3 rounded-md text-xs font-medium inline-flex items-center"
            style={{ border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}
          >
            Export
          </span>
          <span
            className="h-8 px-3 rounded-md text-xs font-medium inline-flex items-center"
            style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}
          >
            Add new
          </span>
        </div>
      )}
    </header>
  );
};
