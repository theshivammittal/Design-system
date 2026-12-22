import React, { useRef, useState } from 'react';
import { contrastRatio, generateTokenBundle, SCALE_STEPS } from '../engine/colorEngine';
import type { PngBackgroundMode } from '../types/designOs';
import { AppIcon } from './ui/AppIcon';
import { ExportActions } from './ui/ExportActions';

interface MasterFoundationsViewProps {
  tokens: ReturnType<typeof generateTokenBundle>;
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const MasterFoundationsView: React.FC<MasterFoundationsViewProps> = ({
  tokens,
  resolvedTheme,
  pngBackground,
  onToast,
}) => {
  const colorRef = useRef<HTMLDivElement | null>(null);
  const typeRef = useRef<HTMLDivElement | null>(null);
  const spaceRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const radiusBorderRef = useRef<HTMLDivElement | null>(null);
  const elevationRef = useRef<HTMLDivElement | null>(null);
  const motionRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const a11yRef = useRef<HTMLDivElement | null>(null);

  const [motionTick, setMotionTick] = useState(0);
  const [gridCols, setGridCols] = useState<4 | 8 | 12>(12);

  const renderRamp = (label: string, scale: Record<string, string>) => (
    <div key={label} className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold capitalize text-[var(--shell-text)]">{label}</span>
        <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">50 – 950</span>
      </div>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))' }}
      >
        {SCALE_STEPS.map((st) => (
          <div key={st} className="min-w-0">
            <div
              className="h-10 rounded-md border border-black/10 dark:border-white/10"
              style={{ backgroundColor: scale[st] }}
            />
            <div className="mt-1 text-[10px] font-mono-tabular leading-tight">
              <div className="font-medium text-[var(--shell-text)]">{st}</div>
              <div className="text-[var(--shell-text-muted)] uppercase truncate">{scale[st]}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const sem = tokens.semantic[resolvedTheme];
  const contrastPairs = [
    {
      label: 'Primary text on Page',
      fg: sem['color/text/primary'],
      bg: sem['color/bg/page'],
      target: 4.5,
    },
    {
      label: 'Secondary text on Surface',
      fg: sem['color/text/secondary'],
      bg: sem['color/bg/surface'],
      target: 4.5,
    },
    {
      label: 'Muted text on Surface',
      fg: sem['color/text/muted'],
      bg: sem['color/bg/surface'],
      target: 4.5,
    },
    {
      label: 'Action label on Primary Action',
      fg: sem['color/action/primary/text'],
      bg: sem['color/action/primary'],
      target: 4.5,
    },
    {
      label: 'Focus ring on Surface',
      fg: sem['color/focus/ring'],
      bg: sem['color/bg/surface'],
      target: 3.0,
    },
    {
      label: 'Success text on Success BG',
      fg: sem['color/status/success/text'],
      bg: sem['color/status/success/bg'],
      target: 4.5,
    },
    {
      label: 'Error text on Error BG',
      fg: sem['color/status/error/text'],
      bg: sem['color/status/error/bg'],
      target: 4.5,
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Colors */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Colors</h2>
            <p className="text-xs text-[var(--shell-text-muted)]">
              Neutral monochrome system scales with configurable accent and semantic status ramps (50–950).
            </p>
          </div>
          <ExportActions
            targetRef={colorRef}
            componentName="foundation-colors"
            theme={resolvedTheme}
            background={pngBackground}
            onFeedback={onToast}
          />
        </div>
        <div ref={colorRef} className="p-5 space-y-5 bg-[var(--shell-surface)]">
          {renderRamp('neutral', tokens.primitives.neutral)}
          {renderRamp('accent (primary)', tokens.primitives.primary)}
          {renderRamp('success', tokens.primitives.success)}
          {renderRamp('warning', tokens.primitives.warning)}
          {renderRamp('error', tokens.primitives.error)}
        </div>
      </section>

      {/* 2. Typography */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Typography</h2>
            <p className="text-xs text-[var(--shell-text-muted)]">
              DM Sans UI & headings · JetBrains Mono tabular metrics & tokens.
            </p>
          </div>
          <ExportActions
            targetRef={typeRef}
            componentName="foundation-typography"
            theme={resolvedTheme}
            background={pngBackground}
            onFeedback={onToast}
          />
        </div>
        <div ref={typeRef} className="p-5 divide-y divide-[var(--shell-border)] bg-[var(--shell-surface)]">
          {[
            { role: 'Display / XL', size: 32, weight: 600, lh: '1.15', ls: '-0.025em', sample: 'Design OS Workspace' },
            { role: 'Heading / LG', size: 24, weight: 600, lh: '1.2', ls: '-0.02em', sample: 'Universal Component Evidence' },
            { role: 'Heading / MD', size: 20, weight: 600, lh: '1.25', ls: '-0.015em', sample: 'Tokens, Styles & Foundations' },
            { role: 'Heading / SM', size: 16, weight: 600, lh: '1.35', ls: '-0.01em', sample: 'Interactive Specimen Anatomy' },
            { role: 'Body / Base', size: 14, weight: 400, lh: '1.55', ls: '0', sample: 'Calm, accessible monochrome hierarchy engineered for daily product design work.' },
            { role: 'Label / UI', size: 12, weight: 500, lh: '1.4', ls: '0.01em', sample: 'Platform · Web + Mobile · Ready' },
            { role: 'Mono / Token', size: 12, weight: 500, lh: '1.4', ls: '0', sample: 'color/semantic/surface/default · 12px', mono: true },
          ].map((row) => (
            <div key={row.role} className="py-3 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <div className="w-40 shrink-0 text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
                <div className="text-[var(--shell-text)] font-medium">{row.role}</div>
                <div>{row.size}px / {row.weight} / {row.lh}</div>
              </div>
              <p
                className={`text-[var(--shell-text)] min-w-0 break-words ${row.mono ? 'font-mono-tabular' : ''}`}
                style={{ fontSize: row.size, fontWeight: row.weight, lineHeight: row.lh, letterSpacing: row.ls }}
              >
                {row.sample}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Spacing + 4. Grids & Breakpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Spacing</h2>
              <p className="text-xs text-[var(--shell-text-muted)]">4px base rhythm scale.</p>
            </div>
            <ExportActions
              targetRef={spaceRef}
              componentName="foundation-spacing"
              theme={resolvedTheme}
              background={pngBackground}
              onFeedback={onToast}
            />
          </div>
          <div ref={spaceRef} className="p-5 space-y-2.5 bg-[var(--shell-surface)]">
            {[
              { name: 'space-1', px: 4 },
              { name: 'space-2', px: 8 },
              { name: 'space-3', px: 12 },
              { name: 'space-4', px: 16 },
              { name: 'space-5', px: 20 },
              { name: 'space-6', px: 24 },
              { name: 'space-8', px: 32 },
              { name: 'space-10', px: 40 },
              { name: 'space-12', px: 48 },
              { name: 'space-16', px: 64 },
            ].map((s) => (
              <div key={s.name} className="flex items-center gap-3 text-xs">
                <span className="w-16 font-mono-tabular text-[var(--shell-text-muted)]">{s.name}</span>
                <span className="w-10 font-mono-tabular text-[var(--shell-text)]">{s.px}px</span>
                <div
                  className="h-3 rounded-xs"
                  style={{ width: `${Math.min(s.px * 3, 210)}px`, backgroundColor: 'var(--shell-accent)' }}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Grids & Breakpoints</h2>
              <p className="text-xs text-[var(--shell-text-muted)]">Adaptive 4 / 8 / 12 column layout.</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[11px]">
                {([4, 8, 12] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setGridCols(cols)}
                    className={`shell-focus px-2 py-0.5 rounded font-mono-tabular cursor-pointer ${
                      gridCols === cols ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
                    }`}
                  >
                    {cols}c
                  </button>
                ))}
              </div>
              <ExportActions
                targetRef={gridRef}
                componentName={`foundation-grid-${gridCols}col`}
                theme={resolvedTheme}
                background={pngBackground}
                onFeedback={onToast}
              />
            </div>
          </div>
          <div ref={gridRef} className="p-5 space-y-4 bg-[var(--shell-surface)]">
            <div
              className="grid gap-1.5 h-20"
              style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: gridCols }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xs flex items-end justify-center pb-1 text-[9px] font-mono-tabular"
                  style={{
                    backgroundColor: 'var(--shell-surface-subtle)',
                    border: '1px dashed var(--shell-border-strong)',
                    color: 'var(--shell-text-muted)',
                  }}
                >
                  {i + 1}
                </div>
              ))}
            </div>
            <div className="divide-y divide-[var(--shell-border)] text-xs font-mono-tabular">
              {[
                { bp: 'Mobile', width: '< 640px', cols: '4 cols', gutter: '16px', margin: '16px' },
                { bp: 'Tablet', width: '640–1023px', cols: '8 cols', gutter: '16px', margin: '24px' },
                { bp: 'Desktop', width: '1024–1439px', cols: '12 cols', gutter: '20px', margin: '24–32px' },
                { bp: 'Wide', width: '≥ 1440px', cols: '12 cols', gutter: '24px', margin: '32px' },
              ].map((r) => (
                <div key={r.bp} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-sans font-medium text-[var(--shell-text)]">{r.bp}</span>
                  <span className="text-[var(--shell-text-muted)]">{r.width}</span>
                  <span className="text-[var(--shell-text-secondary)]">{r.cols} · {r.margin}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 5. Radius & Borders + 6. Elevation & Opacity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Radius & Borders</h2>
              <p className="text-xs text-[var(--shell-text-muted)]">Corner scale and stroke tokens.</p>
            </div>
            <ExportActions
              targetRef={radiusBorderRef}
              componentName="foundation-radius-borders"
              theme={resolvedTheme}
              background={pngBackground}
              onFeedback={onToast}
            />
          </div>
          <div ref={radiusBorderRef} className="p-5 space-y-5 bg-[var(--shell-surface)]">
            <div className="grid grid-cols-3 gap-3">
              {[
                { name: 'xs', value: '4px' },
                { name: 'sm', value: '6px' },
                { name: 'md', value: '8px' },
                { name: 'lg', value: '12px' },
                { name: 'xl', value: '16px' },
                { name: 'full', value: '9999px' },
              ].map((r) => (
                <div
                  key={r.name}
                  className="h-16 flex flex-col items-center justify-center border border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)] text-xs"
                  style={{ borderRadius: r.value }}
                >
                  <span className="font-semibold text-[var(--shell-text)]">{r.name}</span>
                  <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">{r.value}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[var(--shell-border)] text-xs">
              {[
                { label: 'Subtle · 1px', border: '1px solid var(--shell-border)' },
                { label: 'Strong · 1px', border: '1px solid var(--shell-border-strong)' },
                { label: 'Focus · 2px', border: '2px solid var(--shell-focus)' },
              ].map((b) => (
                <div
                  key={b.label}
                  className="h-12 rounded-md flex items-center justify-center font-mono-tabular text-[11px] text-[var(--shell-text-secondary)]"
                  style={{ border: b.border }}
                >
                  {b.label}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Elevation & Opacity</h2>
              <p className="text-xs text-[var(--shell-text-muted)]">Shadow depths, z-index tiers & opacity scale.</p>
            </div>
            <ExportActions
              targetRef={elevationRef}
              componentName="foundation-elevation-opacity"
              theme={resolvedTheme}
              background={pngBackground}
              onFeedback={onToast}
            />
          </div>
          <div ref={elevationRef} className="p-5 space-y-5 bg-[var(--shell-surface)]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { name: 'Flat', z: 'z-0', shadow: 'none' },
                { name: 'Raised', z: 'z-10', shadow: '0 1px 3px rgba(0,0,0,0.08)' },
                { name: 'Popover', z: 'z-40', shadow: '0 8px 24px rgba(0,0,0,0.12)' },
                { name: 'Modal', z: 'z-50', shadow: '0 18px 42px rgba(0,0,0,0.18)' },
              ].map((e) => (
                <div
                  key={e.name}
                  className="h-16 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-raised)] flex flex-col items-center justify-center"
                  style={{ boxShadow: e.shadow }}
                >
                  <span className="font-semibold text-[var(--shell-text)]">{e.name}</span>
                  <span className="text-[10px] font-mono-tabular text-[var(--shell-text-muted)]">{e.z}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-[var(--shell-border)]">
              <p className="text-[11px] font-medium text-[var(--shell-text-muted)]">Opacity scale</p>
              <div className="grid grid-cols-6 gap-2">
                {[100, 80, 60, 40, 20, 10].map((pct) => (
                  <div key={pct} className="space-y-1 text-center">
                    <div
                      className="h-8 rounded-md"
                      style={{ backgroundColor: 'var(--shell-accent)', opacity: pct / 100 }}
                    />
                    <span className="text-[10px] font-mono-tabular text-[var(--shell-text-muted)]">{pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 7. Motion + 8. Iconography */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Motion</h2>
              <p className="text-xs text-[var(--shell-text-muted)]">Duration tokens & settling curves.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMotionTick((n) => n + 1)}
                className="shell-focus h-8 px-2.5 inline-flex items-center gap-1 rounded-md border border-[var(--shell-border)] text-xs font-medium text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
              >
                <AppIcon name="play_arrow" size={16} />
                Play
              </button>
              <ExportActions
                targetRef={motionRef}
                componentName="foundation-motion"
                theme={resolvedTheme}
                background={pngBackground}
                onFeedback={onToast}
              />
            </div>
          </div>
          <div ref={motionRef} className="p-5 space-y-4 bg-[var(--shell-surface)] text-xs">
            {[
              { name: 'Fast', ms: 120, desc: 'Hover, toggle & micro feedback' },
              { name: 'Normal', ms: 180, desc: 'Dropdown, popover & tab transition' },
              { name: 'Slow', ms: 240, desc: 'Drawer, modal & sidebar slide' },
            ].map((m) => {
              const moved = motionTick % 2 === 1;
              return (
                <div key={m.name} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--shell-text)]">{m.name} · <span className="font-mono-tabular">{m.ms}ms</span></span>
                    <span className="text-[11px] text-[var(--shell-text-muted)]">{m.desc}</span>
                  </div>
                  <div className="h-7 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] px-1.5 flex items-center overflow-hidden">
                    <div
                      className="w-4 h-4 rounded-sm"
                      style={{
                        backgroundColor: 'var(--shell-accent)',
                        transform: moved ? 'translateX(calc(100% * 8))' : 'translateX(0)',
                        transition: `transform ${m.ms}ms cubic-bezier(0.16, 1, 0.3, 1)`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-[11px] text-[var(--shell-text-muted)] pt-1">
              Curve: <code className="font-mono-tabular">cubic-bezier(0.16, 1, 0.3, 1)</code> · Respects <code className="font-mono-tabular">prefers-reduced-motion</code>.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--shell-text)]">Iconography</h2>
              <p className="text-xs text-[var(--shell-text-muted)]">Material Symbols Rounded · 16 / 20 / 24px.</p>
            </div>
            <ExportActions
              targetRef={iconRef}
              componentName="foundation-iconography"
              theme={resolvedTheme}
              background={pngBackground}
              onFeedback={onToast}
            />
          </div>
          <div ref={iconRef} className="p-5 space-y-4 bg-[var(--shell-surface)] text-xs">
            <div className="grid grid-cols-3 gap-3 text-center">
              {([16, 20, 24] as const).map((sz) => (
                <div
                  key={sz}
                  className="p-3.5 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/50 flex flex-col items-center gap-2"
                >
                  <div className="h-8 flex items-center justify-center gap-2 text-[var(--shell-text)]">
                    <AppIcon name="star" size={sz} />
                    <AppIcon name="star" size={sz} filled />
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[var(--shell-text-muted)]">{sz}px</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--shell-border)]">
              <div className="p-3 rounded-lg border border-[var(--shell-border)] space-y-1">
                <div className="flex items-center gap-2 font-medium text-[var(--shell-text)]">
                  <AppIcon name="home" size={20} />
                  Outlined (default)
                </div>
                <p className="text-[11px] text-[var(--shell-text-muted)]">FILL 0 · Idle controls & labels</p>
              </div>
              <div className="p-3 rounded-lg border border-[var(--shell-border)] space-y-1">
                <div className="flex items-center gap-2 font-medium text-[var(--shell-text)]">
                  <AppIcon name="home" size={20} filled />
                  Filled (active)
                </div>
                <p className="text-[11px] text-[var(--shell-text-muted)]">FILL 1 · Selected nav & favorites</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 9. Accessibility & Contrast */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--shell-text)]">Accessibility & Contrast</h2>
            <p className="text-xs text-[var(--shell-text-muted)]">
              Computed contrast ratios for current {resolvedTheme} mode semantic pairs, focus indicator, and target minimums.
            </p>
          </div>
          <ExportActions
            targetRef={a11yRef}
            componentName="foundation-accessibility"
            theme={resolvedTheme}
            background={pngBackground}
            onFeedback={onToast}
          />
        </div>
        <div ref={a11yRef} className="p-5 space-y-5 bg-[var(--shell-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[540px]">
              <thead>
                <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)]">
                  <th className="py-2 pr-4 font-medium">Token Pair</th>
                  <th className="py-2 px-3 font-medium">Sample</th>
                  <th className="py-2 px-3 font-medium">Ratio</th>
                  <th className="py-2 pl-3 font-medium text-right">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--shell-border)]">
                {contrastPairs.map((pair) => {
                  const ratio = contrastRatio(pair.fg, pair.bg);
                  const pass = ratio >= pair.target;
                  return (
                    <tr key={pair.label}>
                      <td className="py-2.5 pr-4 font-medium text-[var(--shell-text)]">{pair.label}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-medium border border-black/10 dark:border-white/10"
                          style={{ backgroundColor: pair.bg, color: pair.fg }}
                        >
                          Aa
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-[var(--shell-text)]">
                        {ratio.toFixed(2)}:1
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            pass ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          <AppIcon name={pass ? 'check_circle' : 'warning'} size={16} />
                          {pass ? `Pass ≥${pair.target}` : `Fail <${pair.target}`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--shell-border)] text-xs">
            {[
              { platform: 'Desktop Web', size: '36–40px min target', note: 'Crisp pointer precision & Tab focus ring' },
              { platform: 'iOS Native', size: '44 × 44pt min target', note: 'Apple HIG comfortable touch zone' },
              { platform: 'Android Native', size: '48 × 48dp min target', note: 'Material accessible tap target' },
            ].map((t) => (
              <div key={t.platform} className="p-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40">
                <p className="font-semibold text-[var(--shell-text)]">{t.platform}</p>
                <p className="font-mono-tabular text-[11px] text-[var(--shell-text)] mt-0.5">{t.size}</p>
                <p className="text-[11px] text-[var(--shell-text-muted)] mt-0.5">{t.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
