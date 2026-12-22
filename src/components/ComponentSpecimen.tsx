import React, { useMemo, useRef, useState } from 'react';
import { SCALE_STEPS } from '../engine/colorEngine';
import { MATERIAL_ICON_CATALOG } from '../engine/registry';
import { ExtendedSpecimen } from './ExtendedSpecimens';
import type {
  BrandConfig,
  ComponentDefinition,
  DeviceContext,
  Platform,
  ThemeMode,
  TokenBundle,
} from '../types/system';

interface SpecimenProps {
  def: ComponentDefinition;
  propsState: Record<string, string | boolean>;
  brand: BrandConfig;
  tokens: TokenBundle;
  theme: ThemeMode;
  device: DeviceContext;
  platform: Platform;
}

const SAMPLE_TABLE_ROWS = [
  { id: 'r1', customer: 'Apex Retail', plan: 'Enterprise', revenue: 14200, status: 'Active' },
  { id: 'r2', customer: 'Kite Logistics', plan: 'Growth', revenue: 6400, status: 'Active' },
  { id: 'r3', customer: 'Northstar Bio', plan: 'Starter', revenue: 1850, status: 'Review' },
  { id: 'r4', customer: 'Verge Mobility', plan: 'Enterprise', revenue: 19800, status: 'Active' },
];

export const ComponentSpecimen: React.FC<SpecimenProps> = ({
  def,
  propsState,
  brand,
  tokens,
  theme,
  device,
  platform,
}) => {
  const controlMinH = platform === 'mobile' || device === 'mobile' ? 44 : device === 'tablet' ? 40 : 38;

  // Interactive local states for working specimens
  const [pwVisible, setPwVisible] = useState(false);
  const [pwValue, setPwValue] = useState('SecurePass!24');
  const [otpValues, setOtpValues] = useState<string[]>(['4', '8', '2', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-18');
  const [switchOn, setSwitchOn] = useState(true);
  const [sliderVal, setSliderVal] = useState(60);
  const [segFilter, setSegFilter] = useState('all');
  const [chips, setChips] = useState(['Design Tokens', 'WCAG AA', 'Mobile']);
  const [searchQ, setSearchQ] = useState('');
  const [iconQ, setIconQ] = useState('');
  const [motionPlaying, setMotionPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [page, setPage] = useState(2);
  const [accordionOpen, setAccordionOpen] = useState(true);
  const [tableSortAsc, setTableSortAsc] = useState(true);
  const [selectedRows, setSelectedRows] = useState<string[]>(['r1']);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [rating, setRating] = useState(4);
  const [cartQty, setCartQty] = useState(1);
  const [cartAdded, setCartAdded] = useState(false);
  const [cookieAnalytics, setCookieAnalytics] = useState(false);
  const [cookieSaved, setCookieSaved] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>(['brand-guidelines.pdf']);
  const [composerText, setComposerText] = useState('');
  const [composerNote, setComposerNote] = useState('');
  const [dialogResult, setDialogResult] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState('');

  const sem = tokens.semantic[theme];

  const sortedTableRows = useMemo(() => {
    const copy = [...SAMPLE_TABLE_ROWS];
    copy.sort((a, b) => (tableSortAsc ? a.customer.localeCompare(b.customer) : b.customer.localeCompare(a.customer)));
    return copy;
  }, [tableSortAsc]);

  const filteredIcons = useMemo(() => {
    const q = iconQ.trim().toLowerCase();
    return q ? MATERIAL_ICON_CATALOG.filter((n) => n.includes(q)) : MATERIAL_ICON_CATALOG.slice(0, 32);
  }, [iconQ]);

  const surfaceBox: React.CSSProperties = {
    backgroundColor: 'var(--ds-bg-surface)',
    border: 'var(--ds-border-w) solid var(--ds-border-subtle)',
    borderRadius: 'var(--ds-radius-lg)',
    padding: 'var(--ds-card-pad)',
    boxShadow: 'var(--ds-elevation)',
    backdropFilter: 'var(--ds-backdrop)',
  };

  // --- FOUNDATIONS ---
  if (def.id === 'foundation-color') {
    const palette = String(propsState.palette ?? 'primary');
    const showRamp = propsState.showRamp !== false;
    const renderRamp = (name: string, scale: Record<string, string>, locked?: string) => (
      <div key={name} className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium capitalize">{name}</span>
          {locked && <span style={{ color: 'var(--ds-text-muted)' }}>Locked at {locked}</span>}
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-11 gap-1">
          {SCALE_STEPS.map((st) => (
            <div key={st}>
              <div
                className="h-10 rounded"
                style={{ backgroundColor: scale[st], border: '1px solid rgba(128,128,128,0.18)' }}
                title={`${name}-${st}: ${scale[st]}`}
              />
              {showRamp && (
                <div className="mt-1 text-[10px] font-mono-tabular leading-tight">
                  <div className="font-medium">{st}{locked === st ? '*' : ''}</div>
                  <div style={{ color: 'var(--ds-text-muted)' }}>{scale[st]}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );

    return (
      <div className="w-full space-y-5">
        {palette === 'primary' && renderRamp('primary', tokens.primitives.primary, tokens.meta.lockedPrimaryStep)}
        {palette === 'secondary' && renderRamp('secondary', tokens.primitives.secondary, tokens.meta.lockedSecondaryStep)}
        {palette === 'neutral' && renderRamp('neutral', tokens.primitives.neutral)}
        {palette === 'status' && (
          <div className="space-y-4">
            {renderRamp('success', tokens.primitives.success)}
            {renderRamp('warning', tokens.primitives.warning)}
            {renderRamp('error', tokens.primitives.error)}
            {renderRamp('info', tokens.primitives.info)}
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'foundation-typography') {
    const sample = String(propsState.sample || 'Design systems scale product clarity.');
    const scale = [
      { role: 'Display', size: device === 'mobile' ? 32 : device === 'tablet' ? 40 : 48, weight: 700, heading: true },
      { role: 'H1', size: device === 'mobile' ? 26 : 32, weight: 700, heading: true },
      { role: 'H2', size: 22, weight: 600, heading: true },
      { role: 'Body', size: 16, weight: 400, heading: false },
      { role: 'Label', size: 14, weight: 500, heading: false },
      { role: 'Caption', size: 12, weight: 400, heading: false },
    ];
    return (
      <div className="w-full divide-y" style={{ borderColor: 'var(--ds-border-subtle)' }}>
        {scale.map((item) => (
          <div key={item.role} className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
            <span className="w-28 shrink-0 text-xs font-mono-tabular" style={{ color: 'var(--ds-text-muted)' }}>
              {item.role} · {item.size}px
            </span>
            <p
              className={item.heading ? 'ds-heading' : ''}
              style={{
                fontSize: item.size,
                fontWeight: item.weight,
                lineHeight: item.size >= 32 ? 1.15 : 1.45,
                color: 'var(--ds-text-primary)',
              }}
            >
              {sample}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (def.id === 'foundation-spacing') {
    const steps = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64];
    const cols = device === 'mobile' ? 4 : device === 'tablet' ? 8 : 12;
    return (
      <div className="w-full space-y-6">
        <div className="space-y-2">
          {steps.map((px) => (
            <div key={px} className="flex items-center gap-3 text-xs">
              <span className="w-12 font-mono-tabular" style={{ color: 'var(--ds-text-muted)' }}>{px}px</span>
              <div
                className="h-3 rounded-sm"
                style={{ width: `${Math.min(px * 4, 280)}px`, backgroundColor: 'var(--ds-action-primary)' }}
              />
            </div>
          ))}
        </div>
        {propsState.showGrid !== false && (
          <div>
            <p className="text-xs mb-2 font-mono-tabular" style={{ color: 'var(--ds-text-muted)' }}>
              {cols}-column {device} grid preview
            </p>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {Array.from({ length: cols }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-12 rounded flex items-center justify-center text-[10px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}
                >
                  {idx + 1}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'foundation-motion') {
    const ms = Number(propsState.duration ?? 200);
    return (
      <div className="w-full max-w-md space-y-4" style={surfaceBox}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">Duration: {ms}ms · cubic-bezier(0.16, 1, 0.3, 1)</span>
          <button
            type="button"
            onClick={() => setMotionPlaying((v) => !v)}
            className="ds-control-focus px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer"
            style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}
          >
            {motionPlaying ? 'Reset' : 'Play transition'}
          </button>
        </div>
        <div className="h-14 rounded-md p-2 flex items-center" style={{ backgroundColor: 'var(--ds-bg-subtle)' }}>
          <div
            className="h-10 w-10 rounded-md"
            style={{
              backgroundColor: 'var(--ds-action-primary)',
              transform: motionPlaying ? 'translateX(220px) scale(1.05)' : 'translateX(0px) scale(1)',
              transition: `transform ${ms}ms cubic-bezier(0.16, 1, 0.3, 1)`,
            }}
          />
        </div>
        <p className="text-xs" style={{ color: 'var(--ds-text-muted)' }}>
          System automatically respects <code className="font-mono-tabular">prefers-reduced-motion: reduce</code>.
        </p>
      </div>
    );
  }

  if (def.id === 'foundation-iconography') {
    const weight = Number(propsState.weight ?? 400);
    const filled = propsState.filled === true;
    return (
      <div className="w-full space-y-4">
        <input
          type="search"
          value={iconQ}
          onChange={(e) => setIconQ(e.target.value)}
          placeholder="Search Material Symbols…"
          aria-label="Search icons"
          className="ds-control-focus w-full max-w-xs h-9 px-3 text-xs rounded-md"
          style={{
            backgroundColor: 'var(--ds-bg-surface)',
            border: '1px solid var(--ds-border-control)',
            color: 'var(--ds-text-primary)',
          }}
        />
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
          {filteredIcons.map((name) => (
            <div
              key={name}
              className="p-2.5 rounded-md flex flex-col items-center justify-center gap-1.5 text-center"
              style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}
            >
              <span
                className="material-symbols-rounded text-xl"
                style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}` }}
                aria-hidden="true"
              >
                {name}
              </span>
              <span className="text-[10px] truncate w-full" style={{ color: 'var(--ds-text-muted)' }}>
                {name}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (def.id === 'foundation-accessibility') {
    const checks = tokens.contrastReport[theme];
    const rtl = propsState.rtlPreview === true || brand.rtl;
    return (
      <div className="w-full space-y-4" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium">Semantic contrast matrix ({theme})</span>
          <span className="font-mono-tabular" style={{ color: 'var(--ds-text-muted)' }}>
            {checks.filter((c) => c.passed).length}/{checks.length} passing WCAG 2.2 AA
          </span>
        </div>
        <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--ds-border-subtle)' }}>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--ds-border-subtle)', color: 'var(--ds-text-muted)' }}>
                <th className="py-2 px-3">Pair</th>
                <th className="py-2 px-3">Sample</th>
                <th className="py-2 px-3 text-right">Ratio</th>
                <th className="py-2 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {checks.slice(0, 8).map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}>
                  <td className="py-2 px-3">{c.label}</td>
                  <td className="py-2 px-3">
                    <span
                      className="inline-block px-2 py-0.5 rounded font-medium"
                      style={{ backgroundColor: c.backgroundHex, color: c.foregroundHex, border: '1px solid rgba(128,128,128,0.2)' }}
                    >
                      Aa
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono-tabular">{c.ratio}:1</td>
                  <td className="py-2 px-3 text-right font-medium" style={{ color: c.passed ? sem['color/status/success/text'] : sem['color/status/error/text'] }}>
                    {c.passed ? 'Pass' : 'Fail'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // --- CONTROLS ---
  if (def.id === 'ctrl-button') {
    const variant = String(propsState.variant ?? 'primary');
    const size = String(propsState.size ?? 'md');
    const state = String(propsState.state ?? 'default');
    const label = String(propsState.label || 'Continue');
    const height = size === 'sm' ? Math.max(controlMinH - 6, platform === 'mobile' ? 44 : 32) : size === 'lg' ? controlMinH + 8 : controlMinH;

    const styles: Record<string, React.CSSProperties> = {
      primary: { backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)', border: '1px solid transparent' },
      secondary: { backgroundColor: 'var(--ds-action-secondary)', color: 'var(--ds-action-secondary-text)', border: '1px solid var(--ds-border-subtle)' },
      tonal: { backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)', border: '1px solid transparent' },
      outline: { backgroundColor: 'transparent', color: 'var(--ds-text-primary)', border: '1px solid var(--ds-border-control)' },
      text: { backgroundColor: 'transparent', color: 'var(--ds-link)', border: '1px solid transparent' },
      destructive: { backgroundColor: sem['color/status/error/text'], color: theme === 'dark' ? '#111113' : '#FFFFFF', border: '1px solid transparent' },
    };

    return (
      <button
        type="button"
        disabled={state === 'disabled'}
        aria-busy={state === 'loading'}
        className="ds-control-focus inline-flex items-center justify-center gap-2 font-medium transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        style={{
          ...styles[variant],
          height,
          paddingInline: size === 'lg' ? 24 : 18,
          borderRadius: 'var(--ds-radius-btn)',
          fontSize: size === 'sm' ? 13 : 14,
        }}
      >
        {state === 'loading' && (
          <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
        )}
        {propsState.leadingIcon === true && state !== 'loading' && (
          <span className="material-symbols-rounded text-[18px]" aria-hidden="true">arrow_forward</span>
        )}
        <span>{state === 'loading' ? `${label}…` : label}</span>
      </button>
    );
  }

  if (def.id === 'ctrl-link') {
    return (
      <a
        href="#link-preview"
        onClick={(e) => e.preventDefault()}
        className="ds-control-focus inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"
        style={{ color: 'var(--ds-link)' }}
      >
        <span>{String(propsState.label || 'Read documentation')}</span>
        {propsState.external === true && (
          <span className="material-symbols-rounded text-base" aria-hidden="true">open_in_new</span>
        )}
      </a>
    );
  }

  if (def.id === 'ctrl-fab') {
    const extended = propsState.extended !== false;
    return (
      <button
        type="button"
        aria-label={String(propsState.label || 'New message')}
        className="ds-control-focus inline-flex items-center justify-center gap-2 shadow-lg font-medium text-sm cursor-pointer"
        style={{
          height: 56,
          minWidth: 56,
          paddingInline: extended ? 20 : 0,
          borderRadius: 9999,
          backgroundColor: 'var(--ds-action-primary)',
          color: 'var(--ds-action-fg)',
        }}
      >
        <span className="material-symbols-rounded text-xl" aria-hidden="true">edit</span>
        {extended && <span>{String(propsState.label || 'New message')}</span>}
      </button>
    );
  }

  if (def.id === 'ctrl-text-field') {
    const validation = String(propsState.validation ?? 'none');
    const isReadonly = propsState.readonly === true;
    const isDisabled = propsState.disabled === true;
    const helpId = 'specimen-tf-help';
    const borderColor =
      validation === 'error'
        ? sem['color/status/error/text']
        : validation === 'success'
        ? sem['color/status/success/text']
        : 'var(--ds-border-control)';

    return (
      <div className="w-full max-w-sm space-y-1.5">
        <label htmlFor="specimen-tf" className="block text-xs font-medium" style={{ color: 'var(--ds-text-primary)' }}>
          {String(propsState.label || 'Work email')}
        </label>
        <input
          id="specimen-tf"
          type="text"
          readOnly={isReadonly}
          disabled={isDisabled}
          defaultValue={isReadonly ? 'team@organization.com' : ''}
          placeholder={String(propsState.placeholder || 'name@company.com')}
          aria-invalid={validation === 'error'}
          aria-describedby={helpId}
          className="ds-control-focus w-full px-3 text-sm disabled:opacity-50"
          style={{
            height: controlMinH,
            borderRadius: 'var(--ds-radius-md)',
            backgroundColor: isReadonly ? 'var(--ds-bg-subtle)' : 'var(--ds-bg-surface)',
            border: `1px solid ${borderColor}`,
            color: 'var(--ds-text-primary)',
          }}
        />
        <p
          id={helpId}
          className="text-xs"
          style={{
            color:
              validation === 'error'
                ? sem['color/status/error/text']
                : validation === 'success'
                ? sem['color/status/success/text']
                : 'var(--ds-text-muted)',
          }}
        >
          {validation === 'error'
            ? 'Enter a valid email address including "@".'
            : validation === 'success'
            ? 'Email domain verified.'
            : 'We use this only for project approval updates.'}
        </p>
      </div>
    );
  }

  if (def.id === 'ctrl-password') {
    const score = pwValue.length >= 12 ? 3 : pwValue.length >= 8 ? 2 : pwValue.length > 0 ? 1 : 0;
    return (
      <div className="w-full max-w-sm space-y-1.5">
        <label htmlFor="specimen-pw" className="block text-xs font-medium">Password</label>
        <div className="relative flex items-center">
          <input
            id="specimen-pw"
            type={pwVisible ? 'text' : 'password'}
            value={pwValue}
            onChange={(e) => setPwValue(e.target.value)}
            className="ds-control-focus w-full pl-3 pr-16 text-sm"
            style={{
              height: controlMinH,
              borderRadius: 'var(--ds-radius-md)',
              backgroundColor: 'var(--ds-bg-surface)',
              border: '1px solid var(--ds-border-control)',
              color: 'var(--ds-text-primary)',
            }}
          />
          <button
            type="button"
            aria-pressed={pwVisible}
            aria-label={pwVisible ? 'Hide password' : 'Show password'}
            onClick={() => setPwVisible((v) => !v)}
            className="ds-control-focus absolute right-2 px-2 py-1 text-xs font-medium rounded cursor-pointer"
            style={{ color: 'var(--ds-link)' }}
          >
            {pwVisible ? 'Hide' : 'Show'}
          </button>
        </div>
        {propsState.showStrength !== false && (
          <div className="space-y-1 pt-1">
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-1 rounded-full"
                  style={{
                    backgroundColor:
                      idx <= score
                        ? score === 3
                          ? sem['color/status/success/text']
                          : score === 2
                          ? sem['color/status/warning/text']
                          : sem['color/status/error/text']
                        : 'var(--ds-bg-subtle)',
                  }}
                />
              ))}
            </div>
            <p className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>
              Strength: {score === 3 ? 'Strong' : score === 2 ? 'Moderate' : score === 1 ? 'Weak' : 'Empty'}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'ctrl-otp') {
    const count = Number(propsState.digits ?? 6);
    const hasErr = propsState.error === true;
    const digits = otpValues.slice(0, count);

    const handleChange = (idx: number, raw: string) => {
      const clean = raw.replace(/\D/g, '').slice(-1);
      setOtpValues((prev) => {
        const next = [...prev];
        next[idx] = clean;
        return next;
      });
      if (clean && idx < count - 1) otpRefs.current[idx + 1]?.focus();
    };

    const handlePaste = (e: React.ClipboardEvent) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, count);
      if (!pasted) return;
      const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? '');
      setOtpValues(next);
      otpRefs.current[Math.min(pasted.length, count - 1)]?.focus();
    };

    return (
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium mb-2">Enter {count}-digit verification code (supports paste)</legend>
        <div className="flex items-center gap-2" onPaste={handlePaste}>
          {digits.map((val, idx) => (
            <input
              key={idx}
              ref={(el) => { otpRefs.current[idx] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={val}
              aria-label={`Digit ${idx + 1} of ${count}`}
              aria-invalid={hasErr}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !val && idx > 0) otpRefs.current[idx - 1]?.focus();
              }}
              className="ds-control-focus w-10 h-11 text-center font-mono-tabular text-base font-semibold"
              style={{
                borderRadius: 'var(--ds-radius-md)',
                backgroundColor: 'var(--ds-bg-surface)',
                border: `1.5px solid ${hasErr ? sem['color/status/error/text'] : 'var(--ds-border-control)'}`,
                color: 'var(--ds-text-primary)',
              }}
            />
          ))}
        </div>
        {hasErr && (
          <p role="alert" className="text-xs" style={{ color: sem['color/status/error/text'] }}>
            That code has expired. Request a new code to continue.
          </p>
        )}
      </fieldset>
    );
  }

  if (def.id === 'ctrl-date-range') {
    const invalid = Boolean(startDate && endDate && endDate < startDate);
    return (
      <div className="w-full max-w-md space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="dr-start" className="block text-xs font-medium mb-1">Start date</label>
            <input
              id="dr-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="ds-control-focus w-full px-3 text-xs font-mono-tabular"
              style={{ height: controlMinH, borderRadius: 'var(--ds-radius-md)', border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)', color: 'var(--ds-text-primary)' }}
            />
          </div>
          <div>
            <label htmlFor="dr-end" className="block text-xs font-medium mb-1">End date</label>
            <input
              id="dr-end"
              type="date"
              value={endDate}
              min={startDate}
              aria-invalid={invalid}
              onChange={(e) => setEndDate(e.target.value)}
              className="ds-control-focus w-full px-3 text-xs font-mono-tabular"
              style={{ height: controlMinH, borderRadius: 'var(--ds-radius-md)', border: `1px solid ${invalid ? sem['color/status/error/text'] : 'var(--ds-border-control)'}`, backgroundColor: 'var(--ds-bg-surface)', color: 'var(--ds-text-primary)' }}
            />
          </div>
        </div>
        <p className="text-xs" style={{ color: invalid ? sem['color/status/error/text'] : 'var(--ds-text-muted)' }}>
          {invalid ? 'End date cannot precede start date. Choose an equal or later end date.' : 'Try selecting an earlier end date to verify inline error recovery.'}
        </p>
      </div>
    );
  }

  if (def.id === 'ctrl-selection-group') {
    const mode = String(propsState.mode ?? 'checkbox');
    const disabled = propsState.disabled === true;
    return (
      <fieldset disabled={disabled} className="w-full max-w-sm space-y-2" style={{ opacity: disabled ? 0.5 : 1 }}>
        <legend className="text-xs font-semibold mb-2">
          {mode === 'checkbox' ? 'Notification channels' : 'Export cadence'}
        </legend>
        {['Email summary', 'In-app banner', 'Weekly digest'].map((lbl, idx) => (
          <label
            key={lbl}
            className="flex items-center gap-3 px-3 rounded-md cursor-pointer"
            style={{
              minHeight: controlMinH,
              border: '1px solid var(--ds-border-subtle)',
              backgroundColor: 'var(--ds-bg-surface)',
            }}
          >
            <input
              type={mode}
              name="sel-grp"
              defaultChecked={idx === 0}
              style={{ accentColor: 'var(--ds-action-primary)' }}
            />
            <span className="text-sm">{lbl}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  if (def.id === 'ctrl-switch') {
    const disabled = propsState.disabled === true;
    return (
      <button
        type="button"
        role="switch"
        aria-checked={switchOn}
        disabled={disabled}
        onClick={() => setSwitchOn((v) => !v)}
        className="ds-control-focus inline-flex items-center gap-3 cursor-pointer disabled:opacity-50"
      >
        <span
          className="relative w-11 h-6 rounded-full transition-colors"
          style={{ backgroundColor: switchOn ? 'var(--ds-action-primary)' : 'var(--ds-border-control)' }}
        >
          <span
            className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
            style={{ transform: switchOn ? 'translateX(20px)' : 'translateX(0)' }}
          />
        </span>
        <span className="text-sm font-medium">{String(propsState.label || 'Push notifications')}</span>
      </button>
    );
  }

  if (def.id === 'ctrl-slider') {
    return (
      <div className="w-full max-w-sm space-y-2">
        <div className="flex items-center justify-between text-xs font-medium">
          <label htmlFor="specimen-slider">Contrast strength</label>
          {propsState.showValue !== false && <span className="font-mono-tabular">{sliderVal}%</span>}
        </div>
        <input
          id="specimen-slider"
          type="range"
          min={0}
          max={100}
          value={sliderVal}
          disabled={propsState.disabled === true}
          onChange={(e) => setSliderVal(Number(e.target.value))}
          className="ds-range w-full"
          style={{
            background: `linear-gradient(to right, var(--ds-action-primary) ${sliderVal}%, var(--ds-bg-subtle) ${sliderVal}%)`,
          }}
        />
      </div>
    );
  }

  if (def.id === 'ctrl-segmented-chips') {
    return (
      <div className="space-y-4">
        <div className="inline-flex p-1 rounded-lg" style={{ backgroundColor: 'var(--ds-bg-subtle)' }}>
          {['all', 'web', 'mobile'].map((seg) => (
            <button
              key={seg}
              type="button"
              aria-pressed={segFilter === seg}
              onClick={() => setSegFilter(seg)}
              className="ds-control-focus px-4 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer"
              style={{
                backgroundColor: segFilter === seg ? 'var(--ds-bg-surface)' : 'transparent',
                color: segFilter === seg ? 'var(--ds-text-primary)' : 'var(--ds-text-secondary)',
                boxShadow: segFilter === seg ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {seg}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <div
              key={c}
              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 text-xs font-medium rounded-full"
              style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}
            >
              <span>{c}</span>
              {propsState.removable !== false && (
                <button
                  type="button"
                  aria-label={`Remove ${c}`}
                  onClick={() => setChips((prev) => prev.filter((x) => x !== c))}
                  className="ds-control-focus w-5 h-5 inline-flex items-center justify-center rounded-full hover:bg-black/10 cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {chips.length === 0 && (
            <button
              type="button"
              onClick={() => setChips(['Design Tokens', 'WCAG AA', 'Mobile'])}
              className="text-xs underline cursor-pointer"
              style={{ color: 'var(--ds-link)' }}
            >
              Restore chips
            </button>
          )}
        </div>
      </div>
    );
  }

  if (def.id === 'ctrl-file-upload') {
    return (
      <div className="w-full max-w-md space-y-3">
        <label
          className="flex flex-col items-center justify-center p-6 text-center cursor-pointer"
          style={{
            border: '1.5px dashed var(--ds-border-control)',
            borderRadius: 'var(--ds-radius-lg)',
            backgroundColor: 'var(--ds-bg-subtle)',
          }}
        >
          <span className="material-symbols-rounded text-2xl mb-1" style={{ color: 'var(--ds-text-secondary)' }}>upload_file</span>
          <span className="text-xs font-medium">Click to browse files</span>
          <span className="text-[11px] mt-0.5" style={{ color: 'var(--ds-text-muted)' }}>
            {String(propsState.accept || 'PNG, JPG, PDF (max 10 MB)')}
          </span>
          <input
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setUploadedFiles((prev) => [...prev, f.name]);
            }}
          />
        </label>
        {uploadedFiles.map((fn) => (
          <div
            key={fn}
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-md"
            style={{ backgroundColor: 'var(--ds-bg-surface)', border: '1px solid var(--ds-border-subtle)' }}
          >
            <span className="truncate">{fn}</span>
            <button
              type="button"
              aria-label={`Remove ${fn}`}
              onClick={() => setUploadedFiles((prev) => prev.filter((x) => x !== fn))}
              className="underline cursor-pointer"
              style={{ color: 'var(--ds-link)' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (def.id === 'ctrl-search-filters') {
    return (
      <div className="w-full max-w-md space-y-3">
        <div className="flex gap-2">
          <input
            type="search"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder={String(propsState.placeholder || 'Search components, tokens…')}
            aria-label="Search demo"
            className="ds-control-focus flex-1 px-3 text-sm"
            style={{ height: controlMinH, borderRadius: 'var(--ds-radius-md)', border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)', color: 'var(--ds-text-primary)' }}
          />
          <button
            type="button"
            onClick={() => setSearchQ('')}
            className="ds-control-focus px-3 text-xs font-medium rounded-md cursor-pointer"
            style={{ border: '1px solid var(--ds-border-control)', color: 'var(--ds-text-primary)' }}
          >
            Clear filters
          </button>
        </div>
        <p className="text-xs" style={{ color: 'var(--ds-text-muted)' }}>
          {searchQ ? `Filtering inventory for “${searchQ}”` : 'Showing all scoped components.'}
        </p>
      </div>
    );
  }

  // --- NAVIGATION ---
  if (def.id === 'nav-website-header') {
    return (
      <div className="w-full rounded-lg overflow-hidden" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
        <div className="h-14 px-5 flex items-center justify-between gap-4" style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}>
          <span className="font-semibold text-sm">Brand</span>
          <div className="hidden sm:flex items-center gap-5 text-xs" style={{ color: 'var(--ds-text-secondary)' }}>
            <span>Product</span>
            <span>Pricing</span>
            <span>Docs</span>
          </div>
          <span className="px-3 py-1.5 text-xs font-medium rounded-md" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
            Get started
          </span>
        </div>
        <div className="p-8 text-center text-xs" style={{ color: 'var(--ds-text-muted)' }}>
          Page content region
        </div>
        {propsState.showFooter !== false && (
          <div className="px-5 py-3 flex flex-wrap items-center justify-between text-[11px]" style={{ borderTop: '1px solid var(--ds-border-subtle)', color: 'var(--ds-text-muted)' }}>
            <span>© 2026 Brand Inc.</span>
            <span>Privacy · Terms · Accessibility</span>
          </div>
        )}
      </div>
    );
  }

  if (def.id === 'nav-web-sidebar') {
    const collapsed = propsState.collapsed === true;
    return (
      <div
        className="rounded-lg p-3 space-y-1 transition-all"
        style={{
          width: collapsed ? 64 : 220,
          backgroundColor: 'var(--ds-bg-surface)',
          border: '1px solid var(--ds-border-subtle)',
        }}
      >
        {[
          { icon: 'dashboard', label: 'Overview', active: true },
          { icon: 'bar_chart', label: 'Analytics', active: false },
          { icon: 'settings', label: 'Settings', active: false },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium"
            style={{
              backgroundColor: item.active ? 'var(--ds-action-subtle)' : 'transparent',
              color: item.active ? 'var(--ds-action-subtle-text)' : 'var(--ds-text-secondary)',
            }}
          >
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </div>
        ))}
      </div>
    );
  }

  if (def.id === 'nav-breadcrumbs') {
    const items = ['Projects', 'Orbit Analytics', 'Components', 'Data Table'].slice(0, Number(propsState.depth ?? 3));
    return (
      <nav aria-label="Breadcrumb" className="text-xs flex flex-wrap items-center gap-2">
        {items.map((item, idx) => (
          <React.Fragment key={item}>
            {idx > 0 && <span style={{ color: 'var(--ds-text-muted)' }}>/</span>}
            {idx === items.length - 1 ? (
              <span aria-current="page" className="font-semibold">{item}</span>
            ) : (
              <a href="#bc" onClick={(e) => e.preventDefault()} className="underline underline-offset-2" style={{ color: 'var(--ds-link)' }}>
                {item}
              </a>
            )}
          </React.Fragment>
        ))}
      </nav>
    );
  }

  if (def.id === 'nav-mobile-appbar') {
    return (
      <div className="w-full max-w-sm rounded-lg overflow-hidden" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
        <div className="h-14 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {propsState.showBack !== false && (
              <button type="button" aria-label="Go back" className="w-11 h-11 inline-flex items-center justify-center rounded-full">
                <span className="material-symbols-rounded">arrow_back</span>
              </button>
            )}
            <span className="font-semibold text-base">{String(propsState.title || 'Explore')}</span>
          </div>
          <button type="button" aria-label="Search" className="w-11 h-11 inline-flex items-center justify-center rounded-full">
            <span className="material-symbols-rounded">search</span>
          </button>
        </div>
      </div>
    );
  }

  if (def.id === 'nav-mobile-bottom') {
    const isAndroid = String(propsState.osStyle ?? 'android') === 'android';
    const items = [
      { icon: 'home', label: 'Home' },
      { icon: 'search', label: 'Explore' },
      { icon: 'shopping_bag', label: 'Cart' },
      { icon: 'account_circle', label: 'Profile' },
      { icon: 'settings', label: 'More' },
    ].slice(0, Number(propsState.items ?? 4));
    return (
      <nav
        aria-label="Bottom navigation preview"
        className="w-full max-w-sm grid rounded-lg overflow-hidden"
        style={{
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
          border: '1px solid var(--ds-border-subtle)',
          backgroundColor: 'var(--ds-bg-surface)',
        }}
      >
        {items.map((item, idx) => {
          const active = idx === activeTab;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setActiveTab(idx)}
              className="py-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer min-h-[64px]"
              style={{ color: active ? 'var(--ds-action-primary)' : 'var(--ds-text-muted)' }}
            >
              <span
                className="material-symbols-rounded px-3 py-0.5 rounded-full text-[20px]"
                style={{
                  backgroundColor: active && isAndroid ? 'var(--ds-action-subtle)' : 'transparent',
                  color: active && isAndroid ? 'var(--ds-action-subtle-text)' : 'inherit',
                }}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  if (def.id === 'nav-tabs') {
    const tabs = ['Overview', 'Activity', 'Tokens'];
    return (
      <div className="w-full max-w-md space-y-3">
        <div role="tablist" className="flex gap-6" style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}>
          {tabs.map((t, idx) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={activeTab === idx}
              onClick={() => setActiveTab(idx)}
              className="ds-control-focus pb-2.5 text-xs font-medium cursor-pointer"
              style={{
                borderBottom: activeTab === idx ? '2px solid var(--ds-action-primary)' : '2px solid transparent',
                color: activeTab === idx ? 'var(--ds-text-primary)' : 'var(--ds-text-muted)',
              }}
            >
              {t}{propsState.showCounts === true ? ` (${idx + 3})` : ''}
            </button>
          ))}
        </div>
        <p className="text-xs" style={{ color: 'var(--ds-text-secondary)' }}>
          Active tab panel: <strong>{tabs[activeTab]}</strong>
        </p>
      </div>
    );
  }

  if (def.id === 'nav-pagination') {
    const total = Number(propsState.totalPages ?? 8);
    return (
      <nav aria-label="Pagination" className="flex items-center gap-2 text-xs">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="h-9 px-3 rounded-md cursor-pointer disabled:opacity-40"
          style={{ border: '1px solid var(--ds-border-control)' }}
        >
          Previous
        </button>
        <span className="font-mono-tabular px-2" style={{ color: 'var(--ds-text-secondary)' }}>
          Page {page} of {total}
        </span>
        <button
          type="button"
          disabled={page >= total}
          onClick={() => setPage((p) => Math.min(total, p + 1))}
          className="h-9 px-3 rounded-md cursor-pointer disabled:opacity-40"
          style={{ border: '1px solid var(--ds-border-control)' }}
        >
          Next
        </button>
      </nav>
    );
  }

  if (def.id === 'nav-card') {
    if (propsState.variant === 'accordion') {
      return (
        <div className="w-full max-w-md rounded-lg overflow-hidden" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
          <button
            type="button"
            aria-expanded={accordionOpen}
            onClick={() => setAccordionOpen((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-sm font-medium cursor-pointer"
          >
            <span>How are design tokens scoped?</span>
            <span className="material-symbols-rounded text-lg">{accordionOpen ? 'expand_less' : 'expand_more'}</span>
          </button>
          {accordionOpen && (
            <div className="px-4 pb-4 text-xs leading-relaxed" style={{ color: 'var(--ds-text-secondary)' }}>
              Only tokens referenced by approved components and baseline foundations are included in project exports.
            </div>
          )}
        </div>
      );
    }
    return (
      <article className="w-full max-w-sm" style={surfaceBox}>
        <p className="text-[11px] font-medium" style={{ color: 'var(--ds-text-muted)' }}>Release · v2.1</p>
        <h3 className="ds-heading text-base font-semibold mt-1">Adaptive Token System</h3>
        <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--ds-text-secondary)' }}>
          Independent theme, brand, device, and density modes powered by OKLCH scales.
        </p>
      </article>
    );
  }

  if (def.id === 'nav-dialog') {
    const isSheet = propsState.presentation === 'sheet';
    const isDestructive = propsState.destructive !== false;
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => (isSheet ? setSheetOpen(true) : dialogRef.current?.showModal())}
          className="ds-control-focus px-4 text-xs font-medium rounded-md cursor-pointer"
          style={{
            height: controlMinH,
            backgroundColor: isDestructive ? sem['color/status/error/text'] : 'var(--ds-action-primary)',
            color: theme === 'dark' ? '#111113' : '#FFFFFF',
          }}
        >
          Open {isSheet ? 'bottom sheet' : 'confirmation dialog'}
        </button>
        {dialogResult && (
          <p className="text-xs" style={{ color: 'var(--ds-text-muted)' }}>Last outcome: {dialogResult}</p>
        )}

        <dialog
          ref={dialogRef}
          onClose={() => setDialogResult((prev) => prev ?? 'Closed via Escape')}
          className="rounded-xl p-6 max-w-sm w-full backdrop:bg-black/50 m-auto"
          style={{ backgroundColor: 'var(--ds-bg-raised)', color: 'var(--ds-text-primary)', border: '1px solid var(--ds-border-subtle)' }}
        >
          <h3 className="text-base font-semibold">Archive selected component?</h3>
          <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--ds-text-secondary)' }}>
            You can restore this component during your next scope review. Press Escape to cancel.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setDialogResult('Cancelled'); dialogRef.current?.close(); }}
              className="px-3 py-1.5 text-xs rounded-md cursor-pointer"
              style={{ border: '1px solid var(--ds-border-control)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => { setDialogResult('Confirmed'); dialogRef.current?.close(); }}
              className="px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer"
              style={{ backgroundColor: isDestructive ? sem['color/status/error/text'] : 'var(--ds-action-primary)', color: theme === 'dark' ? '#111113' : '#FFFFFF' }}
            >
              Confirm
            </button>
          </div>
        </dialog>

        {sheetOpen && (
          <div className="p-4 rounded-xl shadow-lg max-w-sm space-y-2" style={{ backgroundColor: 'var(--ds-bg-raised)', border: '1px solid var(--ds-border-subtle)' }}>
            <div className="w-8 h-1 rounded-full mx-auto mb-2" style={{ backgroundColor: 'var(--ds-border-control)' }} />
            <p className="text-sm font-semibold">Mobile Action Sheet</p>
            <p className="text-xs" style={{ color: 'var(--ds-text-secondary)' }}>Bottom-anchored sheet adapted for thumb reach.</p>
            <button type="button" onClick={() => { setSheetOpen(false); setDialogResult('Sheet dismissed'); }} className="w-full h-11 mt-2 text-xs font-medium rounded-md cursor-pointer" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
              Done
            </button>
          </div>
        )}
      </div>
    );
  }

  // --- FEEDBACK & DATA ---
  if (def.id === 'fb-data-table') {
    const view = String(propsState.tableState ?? 'default');
    if (view === 'loading') {
      return (
        <div className="w-full space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-9 rounded animate-pulse" style={{ backgroundColor: 'var(--ds-bg-subtle)' }} />
          ))}
        </div>
      );
    }
    if (view === 'empty') {
      return (
        <div className="w-full p-8 text-center rounded-lg" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
          <p className="text-sm font-medium">No records found</p>
          <p className="text-xs mt-1" style={{ color: 'var(--ds-text-muted)' }}>Create an entry or clear active filters.</p>
        </div>
      );
    }
    if (view === 'error') {
      return (
        <div className="w-full p-6 text-center rounded-lg" style={{ border: `1px solid ${sem['color/status/error/border']}`, backgroundColor: sem['color/status/error/bg'] }}>
          <p className="text-sm font-medium" style={{ color: sem['color/status/error/text'] }}>Unable to load table rows</p>
          <p className="text-xs mt-1" style={{ color: sem['color/status/error/text'] }}>Check connectivity and retry.</p>
        </div>
      );
    }

    const selectable = propsState.selectable !== false;
    const sortable = propsState.sortable !== false;
    const allChecked = selectedRows.length === SAMPLE_TABLE_ROWS.length;

    return (
      <div className="w-full overflow-x-auto rounded-lg" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
        <table className="w-full text-xs text-left border-collapse min-w-[460px]">
          <caption className="sr-only">Sample account records</caption>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--ds-border-subtle)', color: 'var(--ds-text-muted)' }}>
              {selectable && (
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allChecked}
                    onChange={(e) => setSelectedRows(e.target.checked ? SAMPLE_TABLE_ROWS.map((r) => r.id) : [])}
                  />
                </th>
              )}
              <th className="py-2.5 px-3" aria-sort={sortable ? (tableSortAsc ? 'ascending' : 'descending') : 'none'}>
                {sortable ? (
                  <button type="button" onClick={() => setTableSortAsc((v) => !v)} className="font-semibold cursor-pointer">
                    Customer {tableSortAsc ? '↑' : '↓'}
                  </button>
                ) : 'Customer'}
              </th>
              <th className="py-2.5 px-3">Plan</th>
              <th className="py-2.5 px-3 text-right">MRR</th>
              <th className="py-2.5 px-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedTableRows.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}>
                {selectable && (
                  <td className="py-2.5 px-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.customer}`}
                      checked={selectedRows.includes(row.id)}
                      onChange={(e) =>
                        setSelectedRows((prev) =>
                          e.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id)
                        )
                      }
                    />
                  </td>
                )}
                <td className="py-2.5 px-3 font-medium">{row.customer}</td>
                <td className="py-2.5 px-3" style={{ color: 'var(--ds-text-secondary)' }}>{row.plan}</td>
                <td className="py-2.5 px-3 text-right font-mono-tabular">${row.revenue.toLocaleString()}</td>
                <td className="py-2.5 px-3">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (def.id === 'fb-charts') {
    const type = String(propsState.chartType ?? 'bar');
    const data = [42, 68, 54, 88, 74, 92];
    const palette = tokens.primitives.dataViz;
    return (
      <figure aria-label="Adoption trend chart" className="w-full max-w-md" style={surfaceBox}>
        <figcaption className="text-xs font-semibold mb-3">Quarterly adoption ({type})</figcaption>
        {type === 'bar' && (
          <svg viewBox="0 0 300 120" className="w-full h-32">
            {data.map((v, i) => (
              <rect
                key={i}
                x={12 + i * 48}
                y={108 - v}
                width={30}
                height={v}
                rx={4}
                fill={i === data.length - 1 ? palette[0] : palette[6]}
              />
            ))}
          </svg>
        )}
        {type === 'line' && (
          <svg viewBox="0 0 300 120" className="w-full h-32">
            <polyline
              fill="none"
              stroke={palette[0]}
              strokeWidth="2.5"
              points={data.map((v, i) => `${20 + i * 52},${110 - v}`).join(' ')}
            />
            {data.map((v, i) => (
              <circle key={i} cx={20 + i * 52} cy={110 - v} r="4" fill={palette[0]} />
            ))}
          </svg>
        )}
        {type === 'donut' && (
          <div className="flex items-center gap-6">
            <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0">
              <circle cx="50" cy="50" r="36" fill="none" stroke={palette[0]} strokeWidth="14" strokeDasharray="135 226" />
              <circle cx="50" cy="50" r="36" fill="none" stroke={palette[1]} strokeWidth="14" strokeDasharray="55 226" strokeDashoffset="-135" />
              <circle cx="50" cy="50" r="36" fill="none" stroke={palette[2]} strokeWidth="14" strokeDasharray="36 226" strokeDashoffset="-190" />
            </svg>
            <div className="text-xs space-y-1">
              <p>Web · 60%</p>
              <p>iOS · 24%</p>
              <p>Android · 16%</p>
            </div>
          </div>
        )}
      </figure>
    );
  }

  if (def.id === 'fb-alert-toast') {
    const tone = String(propsState.tone ?? 'info') as 'info' | 'success' | 'warning' | 'error';
    if (alertDismissed) {
      return (
        <button
          type="button"
          onClick={() => setAlertDismissed(false)}
          className="text-xs underline cursor-pointer"
          style={{ color: 'var(--ds-link)' }}
        >
          Restore {tone} alert
        </button>
      );
    }
    const bg = sem[`color/status/${tone}/bg`];
    const fg = sem[`color/status/${tone}/text`];
    const border = sem[`color/status/${tone}/border`];
    const icons = { info: 'info', success: 'check_circle', warning: 'warning', error: 'error' };
    return (
      <div
        role={tone === 'error' ? 'alert' : 'status'}
        className="w-full max-w-md p-3.5 rounded-lg flex items-start justify-between gap-3"
        style={{ backgroundColor: bg, color: fg, border: `1px solid ${border}` }}
      >
        <div className="flex items-start gap-2.5 text-xs">
          <span className="material-symbols-rounded text-lg shrink-0" aria-hidden="true">{icons[tone]}</span>
          <div>
            <p className="font-semibold capitalize">{tone} notice</p>
            <p className="mt-0.5">All semantic tokens resolve cleanly with verified AA contrast.</p>
          </div>
        </div>
        {propsState.dismissible !== false && (
          <button type="button" aria-label="Dismiss" onClick={() => setAlertDismissed(true)} className="cursor-pointer font-bold px-1">
            ×
          </button>
        )}
      </div>
    );
  }

  if (def.id === 'fb-progress') {
    if (propsState.mode === 'skeleton') {
      return (
        <div className="w-full max-w-sm space-y-2.5">
          <div className="h-4 w-2/3 rounded animate-pulse" style={{ backgroundColor: 'var(--ds-bg-subtle)' }} />
          <div className="h-3 w-full rounded animate-pulse" style={{ backgroundColor: 'var(--ds-bg-subtle)' }} />
          <div className="h-3 w-5/6 rounded animate-pulse" style={{ backgroundColor: 'var(--ds-bg-subtle)' }} />
        </div>
      );
    }
    return (
      <div className="w-full max-w-sm space-y-1.5">
        <div className="flex justify-between text-xs font-medium">
          <span>Generating tokens</span>
          <span className="font-mono-tabular">68%</span>
        </div>
        <div role="progressbar" aria-valuenow={68} aria-valuemin={0} aria-valuemax={100} className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ds-bg-subtle)' }}>
          <div className="h-full w-[68%] rounded-full" style={{ backgroundColor: 'var(--ds-action-primary)' }} />
        </div>
      </div>
    );
  }

  if (def.id === 'fb-states') {
    const st = String(propsState.stateType ?? 'empty');
    const copy = {
      empty: { title: 'No components match', desc: 'Try clearing your filter or adding a new feature.', btn: 'Clear filter' },
      error: { title: 'Sync interrupted', desc: 'Your last approved version remains safe. Retry to continue.', btn: 'Retry' },
      success: { title: 'Version 1.1.0 approved', desc: 'Exports are now locked to this verified snapshot.', btn: 'Export JSON' },
    }[st] ?? { title: 'Empty', desc: '', btn: 'Action' };
    return (
      <div className="w-full max-w-sm text-center py-6 px-4 rounded-lg" style={{ border: '1px solid var(--ds-border-subtle)', backgroundColor: 'var(--ds-bg-surface)' }}>
        <p className="text-sm font-semibold">{copy.title}</p>
        <p className="text-xs mt-1" style={{ color: 'var(--ds-text-secondary)' }}>{copy.desc}</p>
        <button type="button" className="mt-4 px-4 py-1.5 text-xs font-medium rounded-md" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
          {copy.btn}
        </button>
      </div>
    );
  }

  if (def.id === 'fb-avatar-badge') {
    const pat = String(propsState.pattern ?? 'avatar');
    if (pat === 'rating') {
      return (
        <div className="flex items-center gap-1" role="group" aria-label="Rate component">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n <= rating}
              aria-label={`Rate ${n} stars`}
              onClick={() => setRating(n)}
              className="text-2xl cursor-pointer"
              style={{ color: n <= rating ? 'var(--ds-action-primary)' : 'var(--ds-border-control)' }}
            >
              ★
            </button>
          ))}
          <span className="ml-2 text-xs font-mono-tabular">{rating}/5</span>
        </div>
      );
    }
    if (pat === 'timeline') {
      return (
        <ol className="w-full max-w-sm space-y-3 text-xs">
          {['Scope approved · 2h ago', 'Tokens verified · 1h ago', 'Snapshot v1.0.0 saved · Just now'].map((t) => (
            <li key={t} className="pb-2" style={{ borderBottom: '1px solid var(--ds-border-subtle)' }}>{t}</li>
          ))}
        </ol>
      );
    }
    return (
      <div className="flex items-center gap-2">
        {['HG', 'AP', 'MK'].map((init) => (
          <div
            key={init}
            role="img"
            aria-label={`Team member ${init}`}
            className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold"
            style={{ backgroundColor: 'var(--ds-action-subtle)', color: 'var(--ds-action-subtle-text)' }}
          >
            {init}
          </div>
        ))}
      </div>
    );
  }

  // --- PATTERNS ---
  if (def.id === 'pat-auth') {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setAuthMsg(authEmail.includes('@') ? 'Validation passed (demo).' : 'Enter a valid email address.');
        }}
        className="w-full max-w-sm space-y-3"
        style={surfaceBox}
      >
        <h3 className="ds-heading text-base font-semibold">Sign in</h3>
        <input
          type="email"
          value={authEmail}
          onChange={(e) => setAuthEmail(e.target.value)}
          placeholder="you@company.com"
          aria-label="Email address"
          className="w-full px-3 text-sm"
          style={{ height: controlMinH, borderRadius: 'var(--ds-radius-md)', border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)' }}
        />
        <button type="submit" className="w-full text-sm font-medium cursor-pointer" style={{ height: controlMinH, borderRadius: 'var(--ds-radius-btn)', backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
          Continue
        </button>
        {authMsg && <p className="text-xs" style={{ color: 'var(--ds-text-secondary)' }}>{authMsg}</p>}
      </form>
    );
  }

  if (def.id === 'pat-commerce') {
    return (
      <article className="w-full max-w-xs space-y-3" style={surfaceBox}>
        <div className="h-24 rounded-md flex items-center justify-center text-xs" style={{ backgroundColor: 'var(--ds-bg-subtle)', color: 'var(--ds-text-muted)' }}>
          Product preview
        </div>
        <div className="flex items-baseline justify-between">
          <h3 className="font-semibold text-sm">Design Token Kit</h3>
          <span className="font-mono-tabular text-sm font-semibold">${(49 * cartQty).toFixed(2)}</span>
        </div>
        <div className="flex items-center gap-2">
          {propsState.showQuantity !== false && (
            <div className="inline-flex items-center rounded-md" style={{ border: '1px solid var(--ds-border-control)' }}>
              <button type="button" aria-label="Decrease quantity" onClick={() => setCartQty((q) => Math.max(1, q - 1))} className="px-2.5 py-1.5 text-xs cursor-pointer">−</button>
              <span className="px-2 text-xs font-mono-tabular">{cartQty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setCartQty((q) => q + 1)} className="px-2.5 py-1.5 text-xs cursor-pointer">+</button>
            </div>
          )}
          <button
            type="button"
            onClick={() => { setCartAdded(true); setTimeout(() => setCartAdded(false), 1500); }}
            className="flex-1 text-xs font-medium cursor-pointer"
            style={{ height: controlMinH, borderRadius: 'var(--ds-radius-btn)', backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}
          >
            {cartAdded ? 'Added!' : 'Add to cart'}
          </button>
        </div>
      </article>
    );
  }

  if (def.id === 'pat-cookie-prefs') {
    return (
      <div className="w-full max-w-md space-y-3" style={surfaceBox}>
        <p className="text-xs font-semibold">Privacy & cookie preferences</p>
        <p className="text-xs" style={{ color: 'var(--ds-text-secondary)' }}>Essential cookies keep the site functioning. Analytics is optional.</p>
        {propsState.expanded === true && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={cookieAnalytics} onChange={(e) => setCookieAnalytics(e.target.checked)} />
            Allow analytics cookies
          </label>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => { setCookieAnalytics(false); setCookieSaved(true); }} className="flex-1 h-9 text-xs rounded-md cursor-pointer" style={{ border: '1px solid var(--ds-border-control)' }}>
            Reject optional
          </button>
          <button type="button" onClick={() => { setCookieAnalytics(true); setCookieSaved(true); }} className="flex-1 h-9 text-xs font-medium rounded-md cursor-pointer" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
            Accept all
          </button>
        </div>
        {cookieSaved && <p className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>Preference saved ({cookieAnalytics ? 'All' : 'Essential only'}).</p>}
      </div>
    );
  }

  if (def.id === 'pat-ai-composer') {
    const state = String(propsState.state ?? 'idle');
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (composerText.trim()) setComposerNote(`Queued prompt preview: “${composerText.trim()}”`);
        }}
        className="w-full max-w-md space-y-2.5"
        style={surfaceBox}
      >
        <textarea
          rows={2}
          value={composerText}
          onChange={(e) => setComposerText(e.target.value)}
          placeholder="Draft a component guideline or ask for a contrast check…"
          className="w-full p-2.5 text-xs rounded-md resize-none"
          style={{ border: '1px solid var(--ds-border-control)', backgroundColor: 'var(--ds-bg-surface)', color: 'var(--ds-text-primary)' }}
        />
        <div className="flex items-center justify-between text-xs">
          <span style={{ color: 'var(--ds-text-muted)' }}>
            {state === 'streaming' ? 'Generating response…' : state === 'error' ? 'Network interrupted — retry.' : 'Enter to send'}
          </span>
          <button type="submit" className="px-3.5 py-1.5 font-medium rounded-md cursor-pointer" style={{ backgroundColor: 'var(--ds-action-primary)', color: 'var(--ds-action-fg)' }}>
            {state === 'error' ? 'Retry' : state === 'streaming' ? 'Stop' : 'Send'}
          </button>
        </div>
        {composerNote && <p className="text-[11px]" style={{ color: 'var(--ds-text-muted)' }}>{composerNote}</p>}
      </form>
    );
  }

  return (
    <ExtendedSpecimen
      def={def}
      propsState={propsState}
      brand={brand}
      tokens={tokens}
      theme={theme}
      device={device}
      platform={platform}
    />
  );
};
