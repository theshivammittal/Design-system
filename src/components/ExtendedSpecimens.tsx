import React, { useMemo, useRef, useState } from 'react';
import { AppIcon } from './ui/AppIcon';
import type {
  BrandConfig,
  ComponentDefinition,
  DeviceContext,
  Platform,
  ThemeMode,
  TokenBundle,
} from '../types/system';

interface ExtendedProps {
  def: ComponentDefinition;
  propsState: Record<string, string | boolean>;
  brand: BrandConfig;
  tokens: TokenBundle;
  theme: ThemeMode;
  device: DeviceContext;
  platform: Platform;
}

const ALL_TAGS = ['Design Tokens', 'WCAG AA', 'OKLCH', 'iOS SwiftUI', 'Android Compose', 'React TS', 'Tailwind v4', 'Figma JSON'];

export const ExtendedSpecimen: React.FC<ExtendedProps> = ({
  def,
  propsState,
  brand,
  tokens,
  theme,
  platform,
}) => {
  const sem = tokens.semantic[theme];
  const h = platform === 'mobile' ? 44 : 38;

  // Interactive component states
  const [groupSel, setGroupSel] = useState('list');
  const [splitOpen, setSplitOpen] = useState(false);
  const [splitAction, setSplitAction] = useState('Ready to publish');
  const [taValue, setTaValue] = useState('Accessible design tokens synced across web and mobile.');
  const [numVal, setNumVal] = useState(24);
  const [selRole, setSelRole] = useState('Product Designer');
  const [cbQuery, setCbQuery] = useState('');
  const [cbOpen, setCbOpen] = useState(true);
  const [cbSelected, setCbSelected] = useState<string[]>(['Design Tokens', 'WCAG AA']);
  const [timeVal, setTimeVal] = useState('09:30');
  const rteRef = useRef<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState(['Button', 'Input', 'Modal', 'Table']);
  const [assigned, setAssigned] = useState(['Color', 'Typography']);
  const [pickedAvail, setPickedAvail] = useState<string[]>([]);
  const [pickedAssigned, setPickedAssigned] = useState<string[]>([]);
  const [reorderItems, setReorderItems] = useState(['Foundations', 'Controls', 'Navigation', 'Feedback & Data']);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [ratingVal, setRatingVal] = useState(4);
  const [railActive, setRailActive] = useState(0);
  const [stepIdx, setStepIdx] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuStatus, setMenuStatus] = useState<string | null>(null);
  const [tipVisible, setTipVisible] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdPicked, setCmdPicked] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState<Record<string, boolean>>({ Foundations: true, Controls: false });
  const [slideIdx, setSlideIdx] = useState(0);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [billing, setBilling] = useState<'monthly' | 'annual'>(
    propsState.billing === 'monthly' ? 'monthly' : 'annual'
  );
  const [onboardChecks, setOnboardChecks] = useState([true, true, false, false]);
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [orderDone, setOrderDone] = useState(false);

  const box: React.CSSProperties = {
    backgroundColor: 'var(--ds-bg-surface)',
    border: 'var(--ds-border-w) solid var(--ds-border-subtle)',
    borderRadius: 'var(--ds-radius-lg)',
    padding: 'var(--ds-card-pad)',
    boxShadow: 'var(--ds-elevation)',
    backdropFilter: 'var(--ds-backdrop)',
  };

  const filteredCb = useMemo(
    () => ALL_TAGS.filter((t) => t.toLowerCase().includes(cbQuery.trim().toLowerCase())),
    [cbQuery]
  );

  // ================= FOUNDATIONS =================
  if (def.id === 'foundation-elevation') {
    const tab = String(propsState.tab ?? 'elevation');
    if (tab === 'zindex') {
      const stack = [
        { token: 'z-base', value: '0', use: 'Page canvas & standard content' },
        { token: 'z-sticky', value: '20', use: 'Sticky header & tab bars' },
        { token: 'z-drawer', value: '40', use: 'Side drawers & mobile sheets' },
        { token: 'z-modal', value: '50', use: 'Dialogs & command palettes' },
        { token: 'z-toast', value: '60', use: 'Transient snackbars & alerts' },
      ];
      return (
        <div className="w-full space-y-2 text-xs">
          {stack.map((s) => (
            <div key={s.token} className="flex items-center justify-between px-4 py-2.5 rounded-md" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
              <span className="font-mono-tabular font-semibold">{s.token}</span>
              <span style={{ color: 'var(--ds-text-muted)' }}>{s.use}</span>
              <span className="font-mono-tabular">{s.value}</span>
            </div>
          ))}
        </div>
      );
    }
    if (tab === 'opacity') {
      return (
        <div className="w-full grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-center">
          {[100, 80, 60, 40, 15].map((pct) => (
            <div key={pct} className="space-y-1.5">
              <div className="h-14 rounded-md" style={{ backgroundColor: 'var(--ds-action-primary)', opacity: pct / 100 }} />
              <span className="font-mono-tabular">{pct}%</span>
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
        {[0, 1, 2, 3, 4, 5].map((lvl) => (
          <div
            key={lvl}
            className="p-4 rounded-lg"
            style={{
              backgroundColor: theme === 'dark' ? `rgba(255,255,255,${0.03 + lvl * 0.025})` : 'var(--ds-bg-raised)',
              border: '1px solid var(--ds-border-subtle)',
              boxShadow: theme === 'dark' ? 'none' : lvl === 0 ? 'none' : `0 ${lvl * 2}px ${lvl * 6}px rgba(0,0,0,${0.05 + lvl * 0.025})`,
            }}
          >
            <p className="font-semibold font-mono-tabular">Level {lvl}</p>
            <p className="mt-1" style={{ color: 'var(--ds-text-muted)' }}>
              {lvl === 0 ? 'Flat canvas' : lvl <= 2 ? 'Cards & bars' : 'Menus & dialogs'}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (def.id === 'foundation-brand-assets') {
    const clear = propsState.showClearSpace !== false;
    return (
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { bg: '#FFFFFF', fg: '#111113', label: 'Light surface' },
          { bg: '#141416', fg: '#FFFFFF', label: 'Dark surface' },
        ].map((surf) => (
          <div key={surf.label} className="p-6 rounded-lg flex flex-col items-center justify-center gap-3" style={{ backgroundColor: surf.bg, color: surf.fg, border: '1px solid var(--ds-border-subtle)' }}>
            <div className="p-4" style={{ border: clear ? '1px dashed rgba(128,128,128,0.45)' : '1px solid transparent' }}>
              {brand.logoDataUrl ? (
                <img src={brand.logoDataUrl} alt={brand.logoName || 'Uploaded brand logo'} className="h-10 w-auto max-w-[160px] object-contain" />
              ) : (
                <div className="h-10 px-4 rounded-md flex items-center gap-2 font-semibold text-sm" style={{ backgroundColor: brand.primaryHex, color: '#FFFFFF' }}>
                  <AppIcon name="diamond" size={16} filled />
                  <span>Brand Mark</span>
                </div>
              )}
            </div>
            <span className="text-[11px] opacity-70">{surf.label}{clear ? ' · 0.5x clear space' : ''}</span>
          </div>
        ))}
      </div>
    );
  }

  if (def.id === 'foundation-safe-areas') {
    if (propsState.mode === 'safearea') {
      return (
        <div className="w-56 mx-auto rounded-3xl overflow-hidden flex flex-col" style={{ border: '2px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)', height: 320 }}>
          <div className="h-8 flex items-center justify-center text-[10px] font-mono-tabular" style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}>
            Top inset (44–48pt)
          </div>
          <div className="flex-1 flex items-center justify-center p-4 text-center text-xs" style={{ color: 'var(--ds-text-muted)' }}>
            Safe interactive content zone
          </div>
          <div className="h-7 flex items-center justify-center text-[10px] font-mono-tabular" style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}>
            Bottom gesture inset (34pt)
          </div>
        </div>
      );
    }
    return (
      <div className="w-full space-y-2.5 text-xs">
        {[
          { bp: 'Mobile (< 600px)', cols: '4 cols', margin: '16px', target: '44–48px' },
          { bp: 'Tablet (600–1023px)', cols: '8 cols', margin: '24px', target: '40–44px' },
          { bp: 'Desktop (≥ 1024px)', cols: '12 cols', margin: '32px', target: '36–40px' },
        ].map((r) => (
          <div key={r.bp} className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-4 py-3 rounded-md font-mono-tabular" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
            <span className="font-sans font-medium">{r.bp}</span>
            <span>{r.cols}</span>
            <span>Margin {r.margin}</span>
            <span>Target {r.target}</span>
          </div>
        ))}
      </div>
    );
  }

  // ================= CONTROLS =================
  if (def.id === 'ctrl-icon-button') {
    const v = String(propsState.variant ?? 'outlined');
    const items = [
      { id: 'grid', icon: 'grid_view', label: 'Grid view' },
      { id: 'list', icon: 'view_list', label: 'List view' },
      { id: 'board', icon: 'view_kanban', label: 'Board view' },
    ];
    return (
      <div role="group" aria-label="Layout switcher" className="inline-flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--ds-border-control)' }}>
        {items.map((it) => {
          const active = groupSel === it.id;
          return (
            <button
              key={it.id}
              type="button"
              aria-label={it.label}
              aria-pressed={active}
              onClick={() => setGroupSel(it.id)}
              className="ds-control-focus inline-flex items-center justify-center cursor-pointer"
              style={{
                width: h + 4,
                height: h,
                backgroundColor: active
                  ? 'var(--ds-action-subtle)'
                  : v === 'tonal'
                  ? 'var(--ds-bg-subtle)'
                  : 'var(--ds-bg-surface)',
                color: active ? 'var(--ds-action-subtle-text)' : 'var(--ds-text-primary)',
                borderRight: '1px solid var(--ds-border-subtle)',
              }}
            >
              <AppIcon name={it.icon} size={20} filled={active} />
            </button>
          );
        })}
      </div>
    );
  }

  if (def.id === 'ctrl-split-button') {
    return (
      <div className="relative space-y-2">
        <div role="group" className="inline-flex rounded-md overflow-hidden" style={{ borderRadius: 'var(--ds-radius-btn)' }}>
          <button
            type="button"
            onClick={() => setSplitAction('Published immediately')}
            className="ds-control-focus px-4 text-xs font-medium cursor-pointer"
            style={{ height: h, backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}
          >
            {String(propsState.primaryLabel || 'Publish')}
          </button>
          <button
            type="button"
            aria-expanded={splitOpen}
            aria-label="More publish options"
            onClick={() => setSplitOpen((v) => !v)}
            className="ds-control-focus px-2 inline-flex items-center justify-center cursor-pointer"
            style={{ height: h, backgroundColor: 'var(--ds-action-hover)', color: 'var(--ds-action-fg)', borderLeft: '1px solid rgba(255,255,255,0.22)' }}
          >
            <AppIcon name="arrow_drop_down" size={16} />
          </button>
        </div>
        {splitOpen && (
          <div role="menu" className="p-1.5 rounded-lg shadow-lg w-48 space-y-0.5 text-xs" style={{ backgroundColor: 'var(--ds-bg-raised)', border: '1px solid var(--ds-border-subtle)' }}>
            {['Save as draft', 'Schedule release', 'Export snapshot'].map((opt) => (
              <button
                key={opt}
                type="button"
                role="menuitem"
                onClick={() => { setSplitAction(opt); setSplitOpen(false); }}
                className="w-full text-left px-3 py-2 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        )}
        <p className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>Status: {splitAction}</p>
      </div>
    );
  }

  if (def.id === 'ctrl-textarea') {
    const max = Number(propsState.maxLength ?? 120);
    const over = taValue.length >= max * 0.9;
    return (
      <div className="w-full max-w-md space-y-1.5">
        <label htmlFor="ext-ta" className="block text-xs font-medium">Release notes</label>
        <textarea
          id="ext-ta"
          rows={3}
          maxLength={max}
          value={taValue}
          onChange={(e) => setTaValue(e.target.value)}
          className="ds-control-focus w-full p-3 text-sm"
          style={{ borderRadius: 'var(--ds-radius-md)', border: `1px solid ${over ? sem['color/status/warning/text'] : 'var(--ds-border-control)'}`, backgroundColor: 'var(--ds-bg-surface)', color: 'var(--ds-text-primary)' }}
        />
        <div className="flex justify-between text-[11px]">
          <span style={{ color: over ? sem['color/status/warning/text'] : 'var(--ds-text-muted)' }}>
            {over ? 'Approaching character limit' : 'Plain markdown supported'}
          </span>
          <span className="font-mono-tabular" style={{ color: 'var(--ds-text-muted)' }}>{taValue.length}/{max}</span>
        </div>
      </div>
    );
  }

  if (def.id === 'ctrl-number-input') {
    const step = Number(propsState.step ?? 1);
    return (
      <div className="space-y-1.5">
        <span className="block text-xs font-medium">Spacing token value (px)</span>
        <div className="inline-flex items-center rounded-md overflow-hidden" style={{ border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}>
          <button type="button" aria-label="Decrease" disabled={numVal <= 0} onClick={() => setNumVal((v) => Math.max(0, v - step))} className="w-10 cursor-pointer disabled:opacity-35" style={{ height: h }}>−</button>
          <input
            type="number"
            aria-label="Spacing value"
            value={numVal}
            min={0}
            max={120}
            onChange={(e) => setNumVal(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
            className="w-16 text-center text-sm font-mono-tabular outline-none bg-transparent"
          />
          <button type="button" aria-label="Increase" disabled={numVal >= 120} onClick={() => setNumVal((v) => Math.min(120, v + step))} className="w-10 cursor-pointer disabled:opacity-35" style={{ height: h }}>+</button>
        </div>
      </div>
    );
  }

  if (def.id === 'ctrl-select') {
    const err = propsState.error === true;
    return (
      <div className="w-full max-w-xs space-y-1.5">
        <label htmlFor="ext-sel" className="block text-xs font-medium">Reviewer role</label>
        <select
          id="ext-sel"
          value={selRole}
          aria-invalid={err}
          onChange={(e) => setSelRole(e.target.value)}
          className="ds-control-focus w-full px-3 text-sm"
          style={{ height: h, borderRadius: 'var(--ds-radius-md)', border: `1px solid ${err ? sem['color/status/error/text'] : 'var(--ds-border-control)'}`, backgroundColor: 'var(--ds-bg-surface)', color: 'var(--ds-text-primary)' }}
        >
          <optgroup label="Design">
            <option>Product Designer</option>
            <option>Design Systems Lead</option>
          </optgroup>
          <optgroup label="Engineering">
            <option>Frontend Engineer</option>
            <option>Mobile Engineer</option>
          </optgroup>
        </select>
        {err && <p className="text-xs" style={{ color: sem['color/status/error/text'] }}>Select a role before inviting.</p>}
      </div>
    );
  }

  if (def.id === 'ctrl-combobox') {
    const toggleTag = (tag: string) => {
      setCbSelected((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
    };
    return (
      <div className="w-full max-w-md space-y-2">
        <label htmlFor="ext-cb" className="block text-xs font-medium">Tag capabilities ({cbSelected.length} selected)</label>
        {cbSelected.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {cbSelected.map((t) => (
              <span key={t} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs" style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}>
                {t}
                <button type="button" aria-label={`Remove ${t}`} onClick={() => toggleTag(t)} className="cursor-pointer font-bold">×</button>
              </span>
            ))}
          </div>
        )}
        <input
          id="ext-cb"
          role="combobox"
          aria-expanded={cbOpen}
          value={cbQuery}
          onFocus={() => setCbOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Escape') setCbOpen(false); }}
          onChange={(e) => { setCbQuery(e.target.value); setCbOpen(true); }}
          placeholder="Search capabilities…"
          className="ds-control-focus w-full px-3 text-sm"
          style={{ height: h, borderRadius: 'var(--ds-radius-md)', border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}
        />
        {cbOpen && (
          <ul role="listbox" className="max-h-40 overflow-y-auto rounded-lg p-1 text-xs" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-raised)' }}>
            {filteredCb.length === 0 ? (
              <li className="px-3 py-2" style={{ color: 'var(--ds-text-muted)' }}>No matching capabilities.</li>
            ) : (
              filteredCb.map((item) => {
                const picked = cbSelected.includes(item);
                return (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => toggleTag(item)}
                      className="w-full text-left px-3 py-2 rounded flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <span>{item}</span>
                      {picked && <AppIcon name="check" size={16} />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>
    );
  }

  if (def.id === 'ctrl-time-picker') {
    return (
      <div className="w-full max-w-sm space-y-2.5">
        <label htmlFor="ext-time" className="block text-xs font-medium">Review reminder time</label>
        <input
          id="ext-time"
          type="time"
          value={timeVal}
          onChange={(e) => setTimeVal(e.target.value)}
          className="ds-control-focus w-full px-3 text-sm font-mono-tabular"
          style={{ height: h, borderRadius: 'var(--ds-radius-md)', border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}
        />
        {propsState.showPresets !== false && (
          <div className="flex flex-wrap gap-2">
            {['09:00', '13:30', '17:00'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTimeVal(p)}
                className="px-2.5 py-1 text-xs font-mono-tabular rounded-md cursor-pointer"
                style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: timeVal === p ? 'var(--ds-action-subtle)' : 'var(--ds-bg-surface)', color: timeVal === p ? 'var(--ds-action-subtle-text)' : 'var(--ds-text-secondary)' }}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'ctrl-rich-text') {
    const exec = (cmd: string) => {
      rteRef.current?.focus();
      document.execCommand?.(cmd, false);
    };
    return (
      <div className="w-full max-w-md rounded-lg overflow-hidden" style={{ border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}>
        <div role="toolbar" aria-label="Text formatting" className="px-2 py-1.5 flex items-center gap-1" style={{ borderBottom: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-subtle)' }}>
          {[
            { cmd: 'bold', label: 'Bold', text: 'B' },
            { cmd: 'italic', label: 'Italic', text: 'I' },
            { cmd: 'underline', label: 'Underline', text: 'U' },
          ].map((btn) => (
            <button key={btn.cmd} type="button" aria-label={btn.label} onClick={() => exec(btn.cmd)} className="px-2.5 py-1 text-xs font-semibold rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer">
              {btn.text}
            </button>
          ))}
          <button
            type="button"
            aria-label="Bullet list"
            onClick={() => exec('insertUnorderedList')}
            className="px-2 py-1 text-xs font-semibold rounded inline-flex items-center gap-1 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <AppIcon name="format_list_bulleted" size={16} />
            List
          </button>
        </div>
        <div
          ref={rteRef}
          contentEditable
          suppressContentEditableWarning
          aria-label="Editable documentation note"
          className="p-3 min-h-[92px] text-sm outline-none"
        >
          Highlight text and use the toolbar above to format component notes.
        </div>
      </div>
    );
  }

  if (def.id === 'ctrl-transfer-list') {
    const moveRight = () => {
      if (!pickedAvail.length) return;
      setAssigned((a) => [...a, ...pickedAvail]);
      setAvailable((a) => a.filter((x) => !pickedAvail.includes(x)));
      setPickedAvail([]);
    };
    const moveLeft = () => {
      if (!pickedAssigned.length) return;
      setAvailable((a) => [...a, ...pickedAssigned]);
      setAssigned((a) => a.filter((x) => !pickedAssigned.includes(x)));
      setPickedAssigned([]);
    };
    return (
      <div className="w-full max-w-lg grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center text-xs">
        <div className="rounded-lg p-3 space-y-1.5" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
          <p className="font-semibold pb-1">Available {propsState.showCounts !== false ? `(${available.length})` : ''}</p>
          {available.map((item) => (
            <label key={item} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pickedAvail.includes(item)} onChange={(e) => setPickedAvail((p) => e.target.checked ? [...p, item] : p.filter((x) => x !== item))} />
              {item}
            </label>
          ))}
        </div>
        <div className="flex sm:flex-col justify-center gap-2">
          <button type="button" aria-label="Move right" disabled={!pickedAvail.length} onClick={moveRight} className="h-9 w-9 inline-flex items-center justify-center rounded-md cursor-pointer disabled:opacity-35" style={{ border: '1px solid var(--ds-border-control)' }}><AppIcon name="arrow_forward" size={16} /></button>
          <button type="button" aria-label="Move left" disabled={!pickedAssigned.length} onClick={moveLeft} className="h-9 w-9 inline-flex items-center justify-center rounded-md cursor-pointer disabled:opacity-35" style={{ border: '1px solid var(--ds-border-control)' }}><AppIcon name="arrow_back" size={16} /></button>
        </div>
        <div className="rounded-lg p-3 space-y-1.5" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
          <p className="font-semibold pb-1">Assigned {propsState.showCounts !== false ? `(${assigned.length})` : ''}</p>
          {assigned.map((item) => (
            <label key={item} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pickedAssigned.includes(item)} onChange={(e) => setPickedAssigned((p) => e.target.checked ? [...p, item] : p.filter((x) => x !== item))} />
              {item}
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (def.id === 'ctrl-reorder-list') {
    const move = (from: number, to: number) => {
      if (to < 0 || to >= reorderItems.length) return;
      const copy = [...reorderItems];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      setReorderItems(copy);
    };
    return (
      <ol className="w-full max-w-sm space-y-2 text-xs">
        {reorderItems.map((item, idx) => (
          <li
            key={item}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (dragIdx !== null) move(dragIdx, idx); setDragIdx(null); }}
            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg cursor-grab"
            style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}
          >
            <span className="flex items-center gap-2 font-medium">
              {propsState.showHandles !== false && <AppIcon name="drag_indicator" size={16} className="opacity-50" />}
              {idx + 1}. {item}
            </span>
            <span className="inline-flex gap-1">
              <button type="button" aria-label={`Move ${item} up`} disabled={idx === 0} onClick={() => move(idx, idx - 1)} className="px-1 py-0.5 inline-flex items-center justify-center rounded disabled:opacity-30 cursor-pointer" style={{ border: '1px solid var(--ds-border-subtle)' }}><AppIcon name="arrow_upward" size={16} /></button>
              <button type="button" aria-label={`Move ${item} down`} disabled={idx === reorderItems.length - 1} onClick={() => move(idx, idx + 1)} className="px-1 py-0.5 inline-flex items-center justify-center rounded disabled:opacity-30 cursor-pointer" style={{ border: '1px solid var(--ds-border-subtle)' }}><AppIcon name="arrow_downward" size={16} /></button>
            </span>
          </li>
        ))}
      </ol>
    );
  }

  if (def.id === 'ctrl-rating') {
    const max = Number(propsState.max ?? 5);
    return (
      <div className="flex items-center gap-1" role="group" aria-label="Component rating">
        {Array.from({ length: max }).map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Rate ${i + 1} of ${max}`}
            aria-pressed={i + 1 <= ratingVal}
            onClick={() => setRatingVal(i + 1)}
            className="inline-flex items-center justify-center cursor-pointer"
            style={{ color: i + 1 <= ratingVal ? 'var(--ds-action-primary)' : 'var(--ds-border-control)' }}
          >
            <AppIcon name="star" size={20} filled={i + 1 <= ratingVal} />
          </button>
        ))}
        <span className="ml-2 text-xs font-mono-tabular">{ratingVal}/{max}</span>
      </div>
    );
  }

  // ================= NAVIGATION & OVERLAYS =================
  if (def.id === 'nav-rail') {
    const items = [
      { icon: 'home', label: 'Home' },
      { icon: 'palette', label: 'Theme' },
      { icon: 'layers', label: 'Tokens' },
      { icon: 'settings', label: 'Setup' },
    ];
    return (
      <nav aria-label="Rail preview" className="w-[76px] py-3 rounded-xl flex flex-col items-center gap-2" style={{ backgroundColor: 'var(--ds-bg-surface)', border: '1px solid var(--ds-border-subtle)' }}>
        {items.map((it, idx) => (
          <button
            key={it.label}
            type="button"
            aria-current={railActive === idx ? 'page' : undefined}
            onClick={() => setRailActive(idx)}
            className="w-14 py-1.5 rounded-lg flex flex-col items-center gap-0.5 cursor-pointer"
            style={{
              backgroundColor: railActive === idx ? 'var(--ds-action-subtle)' : 'transparent',
              color: railActive === idx ? 'var(--ds-action-subtle-text)' : 'var(--ds-text-muted)',
            }}
          >
            <AppIcon name={it.icon} size={20} filled={railActive === idx} />
            {propsState.showLabels !== false && <span className="text-[10px] font-medium">{it.label}</span>}
          </button>
        ))}
      </nav>
    );
  }

  if (def.id === 'nav-stepper') {
    const steps = ['Brief', 'Scope', 'Tokens', 'Export'];
    const isVert = propsState.orientation === 'vertical';
    return (
      <div className="w-full max-w-md space-y-4">
        <ol className={`flex ${isVert ? 'flex-col gap-3' : 'items-center justify-between gap-2'} text-xs`}>
          {steps.map((st, idx) => (
            <li key={st}>
              <button
                type="button"
                aria-current={idx === stepIdx ? 'step' : undefined}
                onClick={() => setStepIdx(idx)}
                className="inline-flex items-center gap-2 cursor-pointer"
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center font-mono-tabular font-semibold"
                  style={{
                    backgroundColor: idx <= stepIdx ? 'var(--ds-action-primary)' : 'var(--ds-bg-subtle)',
                    color: idx <= stepIdx ? 'var(--ds-action-fg)' : 'var(--ds-text-muted)',
                  }}
                >
                  {idx < stepIdx ? <AppIcon name="check" size={16} /> : idx + 1}
                </span>
                <span className={idx === stepIdx ? 'font-semibold' : ''} style={{ color: idx <= stepIdx ? 'var(--ds-text-primary)' : 'var(--ds-text-muted)' }}>{st}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (def.id === 'nav-drawer') {
    const side = propsState.side === 'left' ? 'left' : 'right';
    return (
      <div className="space-y-2">
        <button type="button" onClick={() => setDrawerOpen(true)} className="px-4 text-xs font-medium rounded-md cursor-pointer" style={{ height: h, backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
          Open {side} drawer
        </button>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex" style={{ justifyContent: side === 'right' ? 'flex-end' : 'flex-start', backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => setDrawerOpen(false)}>
            <aside role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-80 max-w-[85vw] h-full p-6 flex flex-col justify-between shadow-2xl" style={{ backgroundColor: 'var(--ds-bg-raised)', color: 'var(--ds-text-primary)' }}>
              <div>
                <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}>
                  <h3 className="text-sm font-semibold">Inspector Panel</h3>
                  <button type="button" aria-label="Close drawer" onClick={() => setDrawerOpen(false)} className="inline-flex items-center justify-center cursor-pointer"><AppIcon name="close" size={20} /></button>
                </div>
                <p className="mt-4 text-xs leading-relaxed" style={{ color: 'var(--ds-text-secondary)' }}>
                  Contextual panel for editing component properties, reviewing token bindings, or inspecting documentation.
                </p>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} className="w-full h-10 text-xs font-medium rounded-md cursor-pointer" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
                Done
              </button>
            </aside>
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'nav-menu-popover') {
    return (
      <div className="space-y-2">
        <button type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)} className="px-3.5 inline-flex items-center gap-1 text-xs font-medium rounded-md cursor-pointer" style={{ height: h, border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}>
          Actions
          <AppIcon name="arrow_drop_down" size={16} />
        </button>
        {menuOpen && (
          <div role="menu" className="w-56 p-1.5 rounded-lg shadow-lg text-xs space-y-0.5" style={{ backgroundColor: 'var(--ds-bg-raised)', border: '1px solid var(--ds-border-subtle)' }}>
            {[
              { label: 'Duplicate token', key: '⌘D' },
              { label: 'Copy CSS var', key: '⌘C' },
              { label: 'Archive item', key: '⌫' },
            ].map((it) => (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                onClick={() => { setMenuStatus(`Executed: ${it.label}`); setMenuOpen(false); }}
                className="w-full px-3 py-2 rounded flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <span>{it.label}</span>
                {propsState.showShortcuts !== false && <span className="font-mono-tabular opacity-60">{it.key}</span>}
              </button>
            ))}
          </div>
        )}
        {menuStatus && <p className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>{menuStatus}</p>}
      </div>
    );
  }

  if (def.id === 'nav-tooltip') {
    return (
      <div className="relative inline-flex items-center">
        <button
          type="button"
          aria-describedby="ext-tip"
          onMouseEnter={() => setTipVisible(true)}
          onMouseLeave={() => setTipVisible(false)}
          onFocus={() => setTipVisible(true)}
          onBlur={() => setTipVisible(false)}
          className="px-4 text-xs font-medium rounded-md cursor-pointer"
          style={{ height: h, border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}
        >
          Hover or focus me
        </button>
        {tipVisible && (
          <span
            id="ext-tip"
            role="tooltip"
            className="absolute whitespace-nowrap px-2.5 py-1.5 text-[11px] font-medium rounded shadow-md"
            style={{
              backgroundColor: theme === 'dark' ? '#F4F4F5' : '#18181B',
              color: theme === 'dark' ? '#111113' : '#FFFFFF',
              ...(propsState.placement === 'bottom'
                ? { top: 'calc(100% + 8px)', left: 0 }
                : propsState.placement === 'right'
                ? { left: 'calc(100% + 8px)', top: '50%', transform: 'translateY(-50%)' }
                : { bottom: 'calc(100% + 8px)', left: 0 }),
            }}
          >
            WCAG AA contrast target: 4.5:1
          </span>
        )}
      </div>
    );
  }

  if (def.id === 'nav-command-palette') {
    const cmds = [
      { label: 'Go to Theme Editor', key: 'G T' },
      { label: 'Run Accessibility Audit', key: 'G A' },
      { label: 'Export Figma JSON', key: 'E J' },
      { label: 'Save Snapshot Version', key: '⌘ S' },
    ].filter((c) => c.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()));
    return (
      <div className="w-full max-w-md rounded-xl overflow-hidden shadow-lg" style={{ backgroundColor: 'var(--ds-bg-raised)', border: '1px solid var(--ds-border-subtle)' }}>
        <input
          type="search"
          value={cmdQuery}
          onChange={(e) => setCmdQuery(e.target.value)}
          placeholder="Type a command or jump to…"
          className="w-full h-11 px-4 text-xs outline-none bg-transparent"
          style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}
        />
        <ul className="p-1.5 text-xs space-y-0.5">
          {cmds.map((c) => (
            <li key={c.label}>
              <button
                type="button"
                onClick={() => setCmdPicked(c.label)}
                className="w-full px-3 py-2 rounded-md flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <span>{c.label}</span>
                {propsState.showKeys !== false && <span className="font-mono-tabular opacity-60">{c.key}</span>}
              </button>
            </li>
          ))}
        </ul>
        {cmdPicked && <p className="px-4 py-2 text-[11px]" style={{ borderTop: '1px solid var(--ds-border-subtle)', color: 'var(--ds-text-muted)' }}>Ran: {cmdPicked}</p>}
      </div>
    );
  }

  if (def.id === 'nav-list-tree') {
    const nodes = [
      { name: 'Foundations', children: ['Color Tokens', 'Typography Scale', 'Motion'] },
      { name: 'Controls', children: ['Button', 'Text Field', 'Combobox'] },
    ];
    return (
      <ul role="tree" className="w-full max-w-xs text-xs space-y-1">
        {nodes.map((n) => (
          <li key={n.name}>
            <button
              type="button"
              aria-expanded={Boolean(treeOpen[n.name])}
              onClick={() => setTreeOpen((p) => ({ ...p, [n.name]: !p[n.name] }))}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-black/5 dark:hover:bg-white/10 font-medium cursor-pointer"
            >
              <AppIcon name={treeOpen[n.name] ? 'expand_more' : 'chevron_right'} size={16} />
              {propsState.showIcons !== false && <AppIcon name="folder" size={16} className="opacity-70" />}
              <span>{n.name}</span>
            </button>
            {treeOpen[n.name] && (
              <ul className="pl-7 mt-0.5 space-y-1" style={{ color: 'var(--ds-text-secondary)' }}>
                {n.children.map((ch) => <li key={ch} className="py-1">{ch}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    );
  }

  if (def.id === 'nav-carousel') {
    const slides = ['OKLCH Palette Engine', 'Platform-Scoped Manifests', 'Figma & Code Exports'];
    return (
      <div className="w-full max-w-sm space-y-3" style={box}>
        <div className="h-28 rounded-md flex items-center justify-center text-sm font-semibold text-center px-4" style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}>
          {slides[slideIdx]}
        </div>
        <div className="flex items-center justify-between text-xs">
          <button type="button" aria-label="Previous slide" onClick={() => setSlideIdx((s) => (s - 1 + slides.length) % slides.length)} className="px-2.5 py-1 inline-flex items-center gap-1 rounded cursor-pointer" style={{ border: '1px solid var(--ds-border-control)' }}><AppIcon name="arrow_back" size={16} /> Prev</button>
          {propsState.showCounter !== false && <span className="font-mono-tabular">{slideIdx + 1} / {slides.length}</span>}
          <button type="button" aria-label="Next slide" onClick={() => setSlideIdx((s) => (s + 1) % slides.length)} className="px-2.5 py-1 inline-flex items-center gap-1 rounded cursor-pointer" style={{ border: '1px solid var(--ds-border-control)' }}>Next <AppIcon name="arrow_forward" size={16} /></button>
        </div>
      </div>
    );
  }

  if (def.id === 'nav-divider') {
    return (
      <div className="w-full max-w-md flex items-center gap-3 text-xs" style={{ color: 'var(--ds-text-muted)' }}>
        <hr className="flex-1" style={{ borderColor: 'var(--ds-border-subtle)' }} />
        {propsState.labeled !== false && <span>Section divider</span>}
        <hr className="flex-1" style={{ borderColor: 'var(--ds-border-subtle)' }} />
      </div>
    );
  }

  // ================= FEEDBACK, DATA & PATTERNS =================
  if (def.id === 'fb-badge-status') {
    const count = Number(propsState.maxCount ?? 12);
    return (
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <span className="font-semibold">Status: Verified</span>
        <span className="font-mono-tabular px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
          {count > 99 ? '99+' : count}
        </span>
        <span className="inline-flex items-center gap-1" style={{ color: sem['color/status/warning/text'] }}><AppIcon name="warning" size={16} /> Warning · Review required</span>
        <span className="inline-flex items-center gap-1" style={{ color: sem['color/status/error/text'] }}><AppIcon name="cancel" size={16} /> Error · Action blocked</span>
      </div>
    );
  }

  if (def.id === 'fb-banner') {
    const tone = propsState.tone === 'warning' ? 'warning' : 'info';
    const triggerToast = () => {
      const id = Date.now();
      setToasts((prev) => [...prev, { id, text: 'Snapshot v1.2.0 queued for export' }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
    };
    return (
      <div className="w-full max-w-md space-y-3">
        <div className="p-3.5 rounded-lg flex items-center justify-between gap-3 text-xs" style={{ backgroundColor: sem[`color/status/${tone}/bg`], color: sem[`color/status/${tone}/text`], border: `1px solid ${sem[`color/status/${tone}/border`]}` }}>
          <span>{tone === 'warning' ? 'Draft edits pending review.' : 'Registry updated to v24.2.0.'}</span>
          <button type="button" onClick={triggerToast} className="underline font-semibold cursor-pointer whitespace-nowrap">Trigger toast</button>
        </div>
        {toasts.map((t) => (
          <div key={t.id} role="status" aria-live="polite" className="px-4 py-2.5 rounded-lg shadow flex items-center justify-between text-xs" style={{ backgroundColor: theme === 'dark' ? '#F4F4F5' : '#18181B', color: theme === 'dark' ? '#111113' : '#FFFFFF' }}>
            <span>{t.text}</span>
            <button type="button" onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} className="underline ml-3 cursor-pointer">Undo</button>
          </div>
        ))}
      </div>
    );
  }

  if (def.id === 'fb-sparkline-area') {
    const type = String(propsState.seriesType ?? 'area');
    const pal = tokens.primitives.dataViz;
    return (
      <figure className="w-full max-w-sm" style={box}>
        <figcaption className="text-xs font-semibold mb-2">Adoption velocity ({type})</figcaption>
        {type === 'sparkline' && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-2xl font-semibold font-mono-tabular">84.2%</span>
            <svg viewBox="0 0 120 36" className="w-32 h-9">
              <polyline fill="none" stroke={pal[0]} strokeWidth="2" points="0,30 24,22 48,25 72,14 96,16 120,6" />
            </svg>
          </div>
        )}
        {type === 'area' && (
          <svg viewBox="0 0 280 100" className="w-full h-28">
            <polygon points="0,95 0,70 56,55 112,62 168,38 224,42 280,18 280,95" fill={pal[0]} opacity="0.2" />
            <polyline fill="none" stroke={pal[0]} strokeWidth="2.5" points="0,70 56,55 112,62 168,38 224,42 280,18" />
          </svg>
        )}
        {type === 'scatter' && (
          <svg viewBox="0 0 280 100" className="w-full h-28">
            {[[24, 78], [58, 60], [92, 66], [130, 42], [174, 48], [218, 28], [250, 18]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="5" fill={pal[i % 3]} />
            ))}
          </svg>
        )}
      </figure>
    );
  }

  if (def.id === 'pat-pricing') {
    const tiers = [
      { name: 'Starter', desc: 'For solo designers', monthly: 0, annual: 0, limit: '3 local projects' },
      { name: 'Team', desc: 'For scaling product teams', monthly: 29, annual: 23, limit: 'Unlimited projects · Review links' },
      { name: 'Enterprise', desc: 'For multi-brand orgs', monthly: 99, annual: 79, limit: 'SSO · Governance · Figma sync' },
    ];
    return (
      <div className="w-full space-y-4">
        <div className="inline-flex p-1 rounded-lg text-xs" style={{ backgroundColor: 'var(--ds-bg-subtle)' }}>
          {(['monthly', 'annual'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBilling(b)}
              className="px-3 py-1 rounded-md capitalize font-medium cursor-pointer"
              style={{ backgroundColor: billing === b ? 'var(--ds-bg-surface)' : 'transparent', color: billing === b ? 'var(--ds-text-primary)' : 'var(--ds-text-muted)' }}
            >
              {b}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {tiers.map((t) => (
            <div key={t.name} className="p-4 rounded-lg space-y-2" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
              <p className="font-semibold text-sm">{t.name}</p>
              <p style={{ color: 'var(--ds-text-muted)' }}>{t.desc}</p>
              <p className="text-2xl font-semibold font-mono-tabular">
                ${billing === 'annual' ? t.annual : t.monthly}
                <span className="text-xs font-normal opacity-60">/mo</span>
              </p>
              <p className="pt-2" style={{ borderTop: '1px solid var(--ds-border-subtle)', color: 'var(--ds-text-secondary)' }}>{t.limit}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (def.id === 'pat-onboarding') {
    const tasks = ['Upload brand logo', 'Verify contrast report', 'Approve scope manifest', 'Export handoff bundle'];
    const done = onboardChecks.filter(Boolean).length;
    const pct = Math.round((done / tasks.length) * 100);
    return (
      <div className="w-full max-w-sm space-y-3" style={box}>
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>Workspace setup</span>
          {propsState.showPercent !== false && <span className="font-mono-tabular">{pct}%</span>}
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ds-bg-subtle)' }}>
          <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: 'var(--ds-action-primary)' }} />
        </div>
        <div className="space-y-2 text-xs pt-1">
          {tasks.map((t, i) => (
            <label key={t} className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={onboardChecks[i]} onChange={(e) => setOnboardChecks((p) => p.map((x, idx) => (idx === i ? e.target.checked : x)))} />
              <span className={onboardChecks[i] ? 'line-through opacity-60' : ''}>{t}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (def.id === 'pat-checkout') {
    const sub = 149;
    const disc = promoApplied ? 15 : 0;
    const total = sub - disc;
    const applyPromo = () => {
      if (promoInput.trim().toUpperCase() === 'SAVE10') {
        setPromoApplied(true);
        setPromoError(null);
      } else {
        setPromoError('Try code "SAVE10" for $15 off.');
      }
    };
    return (
      <div className="w-full max-w-sm space-y-3 text-xs" style={box}>
        <p className="font-semibold text-sm">Order summary</p>
        <div className="flex justify-between"><span>Universal System Kit</span><span className="font-mono-tabular">${sub.toFixed(2)}</span></div>
        {promoApplied && <div className="flex justify-between" style={{ color: sem['color/status/success/text'] }}><span>Promo (SAVE10)</span><span className="font-mono-tabular">−${disc.toFixed(2)}</span></div>}
        <div className="flex justify-between font-semibold pt-2" style={{ borderTop: '1px solid var(--ds-border-subtle)' }}>
          <span>Total</span>
          <span className="font-mono-tabular">${total.toFixed(2)}</span>
        </div>
        {propsState.showPromo !== false && (
          <div className="flex gap-2 pt-1">
            <input type="text" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Promo (SAVE10)" className="flex-1 h-9 px-2.5 rounded-md" style={{ border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }} />
            <button type="button" onClick={applyPromo} className="px-3 h-9 rounded-md cursor-pointer" style={{ border: '1px solid var(--ds-border-control)' }}>Apply</button>
          </div>
        )}
        {promoError && <p style={{ color: sem['color/status/error/text'] }}>{promoError}</p>}
        <button type="button" onClick={() => setOrderDone(true)} className="w-full font-medium cursor-pointer" style={{ height: h, borderRadius: 'var(--ds-radius-btn)', backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
          {orderDone ? 'Order confirmed (demo)' : 'Confirm order'}
        </button>
      </div>
    );
  }

  return null;
};
