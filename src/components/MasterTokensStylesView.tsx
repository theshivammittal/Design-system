import React, { useMemo, useRef, useState } from 'react';
import { generateTokenBundle, SCALE_STEPS } from '../engine/colorEngine';
import type { PngBackgroundMode } from '../types/designOs';
import { AppIcon } from './ui/AppIcon';
import { ExportActions } from './ui/ExportActions';

interface MasterTokensStylesViewProps {
  tokens: ReturnType<typeof generateTokenBundle>;
  resolvedTheme: 'light' | 'dark';
  pngBackground: PngBackgroundMode;
  mode?: 'tokens' | 'styles';
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

type TokenSectionTab = 'primitive' | 'semantic' | 'component' | 'styles';

const COMPONENT_TOKEN_MAPPINGS = [
  { component: 'Button', token: 'button/bg/primary', alias: 'color/action/primary' },
  { component: 'Button', token: 'button/fg/primary', alias: 'color/action/primary/text' },
  { component: 'Button', token: 'button/radius/default', alias: 'radius/sm (6px)' },
  { component: 'Input', token: 'input/bg/default', alias: 'color/bg/surface' },
  { component: 'Input', token: 'input/border/default', alias: 'color/border/control' },
  { component: 'Input', token: 'input/border/focus', alias: 'color/focus/ring' },
  { component: 'Card', token: 'card/bg/default', alias: 'color/bg/surface' },
  { component: 'Card', token: 'card/border/subtle', alias: 'color/border/subtle' },
  { component: 'Card', token: 'card/radius/default', alias: 'radius/lg (12px)' },
  { component: 'Navigation', token: 'nav/sidebar/width', alias: '240px / 64px collapsed' },
  { component: 'Navigation', token: 'nav/item/height', alias: 'space/8 (32px)' },
  { component: 'Navigation', token: 'nav/item/active-bg', alias: 'color/bg/subtle' },
  { component: 'Overlay', token: 'dialog/bg/surface', alias: 'color/bg/raised' },
  { component: 'Overlay', token: 'dialog/shadow/elevation', alias: 'elevation/modal' },
  { component: 'Feedback', token: 'badge/radius/default', alias: 'radius/xs (4px)' },
  { component: 'Feedback', token: 'status/success/bg', alias: 'color/status/success/bg' },
  { component: 'Feedback', token: 'status/error/text', alias: 'color/status/error/text' },
];

const FIGMA_TEXT_STYLES = [
  { name: 'Heading/XL', font: 'DM Sans', weight: '600', size: '32px', lineHeight: '115%', tracking: '-0.025em' },
  { name: 'Heading/LG', font: 'DM Sans', weight: '600', size: '24px', lineHeight: '120%', tracking: '-0.02em' },
  { name: 'Heading/MD', font: 'DM Sans', weight: '600', size: '20px', lineHeight: '125%', tracking: '-0.015em' },
  { name: 'Body/Base', font: 'DM Sans', weight: '400', size: '14px', lineHeight: '155%', tracking: '0em' },
  { name: 'Label/SM', font: 'DM Sans', weight: '500', size: '12px', lineHeight: '140%', tracking: '0.01em' },
  { name: 'Mono/Token', font: 'JetBrains Mono', weight: '500', size: '12px', lineHeight: '140%', tracking: '0em' },
];

const FIGMA_EFFECT_STYLES = [
  { name: 'Elevation/Raised', spec: '0px 1px 3px rgba(0, 0, 0, 0.08)', shadow: '0 1px 3px rgba(0,0,0,0.08)' },
  { name: 'Elevation/Popover', spec: '0px 8px 24px rgba(0, 0, 0, 0.12)', shadow: '0 8px 24px rgba(0,0,0,0.12)' },
  { name: 'Elevation/Modal', spec: '0px 18px 42px rgba(0, 0, 0, 0.18)', shadow: '0 18px 42px rgba(0,0,0,0.18)' },
];

const FIGMA_GRID_STYLES = [
  { name: 'Grid/Mobile (390px)', cols: 4, margin: '16px', gutter: '16px' },
  { name: 'Grid/Tablet (768px)', cols: 8, margin: '24px', gutter: '16px' },
  { name: 'Grid/Desktop (1440px)', cols: 12, margin: '32px', gutter: '24px' },
];

export const MasterTokensStylesView: React.FC<MasterTokensStylesViewProps> = ({
  tokens,
  resolvedTheme,
  pngBackground,
  mode = 'tokens',
  onToast,
}) => {
  const [subTab, setSubTab] = useState<TokenSectionTab>('semantic');
  const activeView: TokenSectionTab = mode === 'styles' ? 'styles' : subTab === 'styles' ? 'semantic' : subTab;
  const stylesCardRef = useRef<HTMLDivElement | null>(null);

  const exportPayload = useMemo(
    () =>
      JSON.stringify(
        {
          $schema: 'https://design-os.local/schemas/tokens-and-styles.v2.json',
          meta: {
            source: 'Design OS Master Library',
            themeMode: resolvedTheme,
            exportedAt: new Date().toISOString(),
          },
          tokens: {
            primitive: {
              color: {
                neutral: tokens.primitives.neutral,
                accent: tokens.primitives.primary,
                success: tokens.primitives.success,
                warning: tokens.primitives.warning,
                error: tokens.primitives.error,
              },
              space: tokens.primitives.space,
              radius: tokens.primitives.radius,
              motion: { fast: '120ms', normal: '180ms', slow: '240ms', ease: 'cubic-bezier(0.16, 1, 0.3, 1)' },
            },
            semantic: tokens.semantic,
            component: COMPONENT_TOKEN_MAPPINGS,
          },
          figmaStyles: {
            typography: FIGMA_TEXT_STYLES,
            colors: Object.entries(tokens.semantic[resolvedTheme]).map(([name, value]) => ({ name, value })),
            effects: FIGMA_EFFECT_STYLES,
            grids: FIGMA_GRID_STYLES,
          },
        },
        null,
        2
      ),
    [tokens, resolvedTheme]
  );

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(exportPayload).then(
      () => onToast('success', 'Copied structured Tokens & Styles JSON'),
      () => onToast('error', 'Clipboard write failed.')
    );
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-os-tokens-styles-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('success', 'Downloaded Tokens & Styles JSON');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {mode === 'tokens' ? (
          /* Sub-switcher: Primitive / Semantic / Component */
          <div
            role="tablist"
            aria-label="Token tiers"
            className="inline-flex p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-xs w-fit overflow-x-auto max-w-full"
          >
            {([
              { id: 'primitive', label: 'Primitive' },
              { id: 'semantic', label: 'Semantic' },
              { id: 'component', label: 'Component' },
            ] as { id: TokenSectionTab; label: string }[]).map((t) => {
              const active = activeView === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(t.id)}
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
        ) : (
          <p className="text-xs text-[var(--shell-text-secondary)]">
            Reusable Typography, Color, Effect, and Layout Grid styles aligned for Figma library publishing.
          </p>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyJson}
            className="shell-focus h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            <AppIcon name="content_copy" size={16} />
            Copy JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="shell-focus h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 cursor-pointer"
          >
            <AppIcon name="download" size={16} />
            Download JSON
          </button>
        </div>
      </div>

      {/* PRIMITIVE TOKENS */}
      {activeView === 'primitive' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--shell-text)]">Primitive Color Scales</h3>
            {([
              ['neutral', tokens.primitives.neutral],
              ['accent', tokens.primitives.primary],
              ['success', tokens.primitives.success],
              ['warning', tokens.primitives.warning],
              ['error', tokens.primitives.error],
            ] as const).map(([label, scale]) => (
              <div key={label} className="space-y-1.5">
                <p className="text-xs font-medium capitalize text-[var(--shell-text-secondary)]">{label}</p>
                <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))' }}>
                  {SCALE_STEPS.map((st) => (
                    <div key={st} className="min-w-0">
                      <div className="h-8 rounded border border-black/10 dark:border-white/10" style={{ backgroundColor: scale[st] }} />
                      <p className="mt-0.5 text-[10px] font-mono-tabular text-[var(--shell-text-muted)] truncate">
                        {st} · {scale[st]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2.5 text-xs">
              <h3 className="font-semibold text-[var(--shell-text)]">Primitive Space</h3>
              <div className="divide-y divide-[var(--shell-border)] font-mono-tabular">
                {Object.entries(tokens.primitives.space).map(([k, v]) => (
                  <div key={k} className="py-1.5 flex items-center justify-between">
                    <span className="text-[var(--shell-text-secondary)]">space/{k}</span>
                    <span className="text-[var(--shell-text)]">{v}px</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-2.5 text-xs">
              <h3 className="font-semibold text-[var(--shell-text)]">Primitive Radius</h3>
              <div className="divide-y divide-[var(--shell-border)] font-mono-tabular">
                {Object.entries(tokens.primitives.radius).map(([k, v]) => (
                  <div key={k} className="py-1.5 flex items-center justify-between">
                    <span className="text-[var(--shell-text-secondary)]">radius/{k}</span>
                    <span className="text-[var(--shell-text)]">{v}px</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SEMANTIC TOKENS */}
      {activeView === 'semantic' && (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)]">
                  <th className="py-3 px-4 font-medium">Semantic Token</th>
                  <th className="py-3 px-4 font-medium">Light</th>
                  <th className="py-3 px-4 font-medium">Dark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--shell-border)] font-mono-tabular">
                {Object.keys(tokens.semantic.light).map((key) => {
                  const lv = tokens.semantic.light[key as keyof typeof tokens.semantic.light];
                  const dv = tokens.semantic.dark[key as keyof typeof tokens.semantic.dark];
                  return (
                    <tr key={key} className="hover:bg-[var(--shell-surface-subtle)]/50">
                      <td className="py-2.5 px-4 font-medium text-[var(--shell-text)]">{key}</td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-4 h-4 rounded border border-black/15 shrink-0" style={{ backgroundColor: lv }} />
                          <span className="text-[var(--shell-text-secondary)]">{lv}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-4 h-4 rounded border border-white/20 shrink-0" style={{ backgroundColor: dv }} />
                          <span className="text-[var(--shell-text-secondary)]">{dv}</span>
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

      {/* COMPONENT TOKENS */}
      {activeView === 'component' && (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[580px]">
              <thead>
                <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)]">
                  <th className="py-3 px-4 font-medium">Component</th>
                  <th className="py-3 px-4 font-medium">Component Token</th>
                  <th className="py-3 px-4 font-medium">Maps to Semantic Alias</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--shell-border)]">
                {COMPONENT_TOKEN_MAPPINGS.map((row) => (
                  <tr key={row.token} className="hover:bg-[var(--shell-surface-subtle)]/50">
                    <td className="py-2.5 px-4 font-medium text-[var(--shell-text)]">{row.component}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-[var(--shell-text)]">{row.token}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-[var(--shell-text-muted)]">{row.alias}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FIGMA-COMPATIBLE STYLES */}
      {activeView === 'styles' && (
        <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--shell-border)] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--shell-text)]">Figma-Compatible Reusable Styles</h3>
              <p className="text-xs text-[var(--shell-text-muted)]">
                Typography, Color, Effect, and Grid style naming aligned for direct Figma library publishing.
              </p>
            </div>
            <ExportActions
              targetRef={stylesCardRef}
              componentName="figma-styles-sheet"
              theme={resolvedTheme}
              background={pngBackground}
              onFeedback={onToast}
            />
          </div>

          <div ref={stylesCardRef} className="p-5 space-y-6 bg-[var(--shell-surface)]">
            {/* Text Styles */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-[var(--shell-text)]">Typography Styles</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {FIGMA_TEXT_STYLES.map((st) => (
                  <div key={st.name} className="p-3.5 rounded-lg border border-[var(--shell-border)] space-y-1">
                    <p
                      className="text-[var(--shell-text)] truncate"
                      style={{
                        fontFamily: st.font === 'JetBrains Mono' ? '"JetBrains Mono", monospace' : '"DM Sans", sans-serif',
                        fontSize: Math.min(parseInt(st.size, 10), 22),
                        fontWeight: Number(st.weight),
                      }}
                    >
                      {st.name}
                    </p>
                    <p className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
                      {st.font} · {st.size} / {st.weight} / {st.lineHeight}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Color Styles */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-[var(--shell-text)]">Color Styles ({resolvedTheme})</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {Object.entries(tokens.semantic[resolvedTheme])
                  .slice(0, 12)
                  .map(([name, val]) => (
                    <div key={name} className="p-2.5 rounded-lg border border-[var(--shell-border)] flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-md border border-black/15 dark:border-white/15 shrink-0" style={{ backgroundColor: val }} />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[var(--shell-text)] truncate">{name.replace('color/', '')}</p>
                        <p className="text-[10px] font-mono-tabular text-[var(--shell-text-muted)] uppercase">{val}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Effect & Grid Styles */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-[var(--shell-text)]">Effect Styles</h4>
                <div className="space-y-2">
                  {FIGMA_EFFECT_STYLES.map((ef) => (
                    <div
                      key={ef.name}
                      className="p-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-raised)] flex items-center justify-between gap-3"
                      style={{ boxShadow: ef.shadow }}
                    >
                      <span className="text-xs font-semibold text-[var(--shell-text)]">{ef.name}</span>
                      <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] truncate">{ef.spec}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-[var(--shell-text)]">Layout Grid Styles</h4>
                <div className="space-y-2">
                  {FIGMA_GRID_STYLES.map((gr) => (
                    <div key={gr.name} className="p-3 rounded-lg border border-[var(--shell-border)] flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-[var(--shell-text)]">{gr.name}</span>
                      <span className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)]">
                        {gr.cols} cols · {gr.gutter} gutter · {gr.margin} margin
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
