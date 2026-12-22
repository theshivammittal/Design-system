import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { tokenBundleToCssVars } from '../engine/colorEngine';
import { downloadTextFile, generateExportContent } from '../engine/exporters';
import { getRegistryById } from '../engine/registry';
import { ComponentSpecimen } from './ComponentSpecimen';
import type {
  DeviceContext,
  Platform,
  Project,
  QualityChecklistItem,
  ThemeMode,
  TokenBundle,
} from '../types/system';

interface ComponentWorkbenchProps {
  project: Project;
  tokens: TokenBundle;
  siblingIds: string[];
  activeComponentId: string;
  onSelectComponent: (id: string) => void;
  onUpdateQuality: (componentId: string, items: QualityChecklistItem[]) => void;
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

export const ComponentWorkbench: React.FC<ComponentWorkbenchProps> = ({
  project,
  tokens,
  siblingIds,
  activeComponentId,
  onSelectComponent,
  onUpdateQuality,
}) => {
  const def = getRegistryById(activeComponentId);
  const resolvedEntry = project.manifest.included.find((i) => i.componentId === activeComponentId);

  const [tab, setTab] = useState<WorkbenchTab>('playground');
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>(
    project.brand.themes.includes('light') ? 'light' : project.brand.themes[0] ?? 'light'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  // Build default props map for active component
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

  // Contextual property filtering (hide irrelevant props)
  const visibleProps = def.properties.filter((p) => {
    if (p.when) {
      const curr = propsState[p.when.key];
      if (p.when.equals !== undefined && curr !== p.when.equals) return false;
      if (p.when.notEquals !== undefined && curr === p.when.notEquals) return false;
    }
    return true;
  });

  // Device switcher shown ONLY on Playground/Variants for device-aware components with >1 allowed device
  const showDeviceSwitcher =
    !def.deviceIndependent &&
    (tab === 'playground' || tab === 'variants') &&
    allowedDevices.length > 1;

  // Platform adapter toggle ONLY on dual-platform projects for dual-platform components
  const showPlatformSwitcher =
    isDual && def.supportedPlatforms.length === 2 && (tab === 'playground' || tab === 'variants');

  // Show inspector ONLY in Playground when there are editable properties
  const showInspector = tab === 'playground' && visibleProps.length > 0;

  const specimenVars = project.brand.applyBrandToPreviews
    ? tokenBundleToCssVars(tokens, project.brand, previewTheme)
    : tokenBundleToCssVars(tokens, { ...project.brand, primaryHex: '#18181B' }, previewTheme);

  const canvasMaxWidth =
    def.deviceIndependent || device === 'desktop' ? '100%' : device === 'tablet' ? '768px' : '390px';

  const qaItems = project.qualityReviews[def.id] ?? DEFAULT_QA_ITEMS;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const exportComponentJson = () => {
    const out = generateExportContent(project, 'figma-handoff-json', 'component', def.category, def.id);
    downloadTextFile(out.content, out.filename, out.mime);
  };

  const variantProp = def.properties.find((p) => p.type === 'select' && p.options && p.options.length > 1);

  return (
    <div className="space-y-5">
      {/* Header + Sibling Group Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)]">
            {def.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--shell-text-secondary)] max-w-2xl">
            {def.summary}
          </p>
          <p className="mt-2 text-xs text-[var(--shell-text-muted)]">
            {resolvedEntry.platforms.join(' + ')} · {resolvedEntry.reasons.map((r) => r.detail).join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={exportComponentJson}
          className="shell-focus self-start h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Component JSON
        </button>
      </div>

      {siblingIds.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {siblingIds.map((sid) => {
            const sdef = getRegistryById(sid);
            if (!sdef) return null;
            const active = sid === activeComponentId;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => onSelectComponent(sid)}
                className={`shell-focus px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[var(--shell-text)] bg-[var(--shell-text)] text-[var(--shell-accent-fg)]'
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
        <div role="tablist" aria-label="Component sections" className="flex items-center gap-5 overflow-x-auto no-scrollbar text-xs font-medium">
          {([
            { id: 'overview', label: 'Overview' },
            { id: 'playground', label: 'Playground' },
            { id: 'variants', label: 'Variants' },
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
              className={`shell-focus pb-3 border-b-2 whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'border-[var(--shell-text)] text-[var(--shell-text)]'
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
                    className={`shell-focus px-2.5 py-1 rounded capitalize font-medium ${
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
                {allowedDevices.map((d) => {
                  const Icon = d === 'desktop' ? Monitor : d === 'tablet' ? Tablet : Smartphone;
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-label={`Preview ${d} mode`}
                      title={`${d[0].toUpperCase() + d.slice(1)} preview`}
                      onClick={() => setDevice(d)}
                      className={`shell-focus p-1.5 rounded ${
                        device === d ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm' : 'text-[var(--shell-text-muted)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="inline-flex p-0.5 rounded-md bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] text-[11px]">
              {project.brand.themes.map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => setPreviewTheme(tm)}
                  className={`shell-focus px-2 py-1 rounded capitalize font-medium ${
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

      {/* Tab Content */}
      {tab === 'playground' && (
        <div className={`grid grid-cols-1 ${showInspector ? 'xl:grid-cols-12' : ''} gap-5 items-start`}>
          <div className={showInspector ? 'xl:col-span-8' : 'w-full'}>
            <div className="rounded-xl border border-[var(--shell-border)] preview-canvas-grid overflow-hidden flex justify-center p-6 md:p-10 min-h-[320px] items-center bg-[var(--shell-surface-subtle)]">
              <div
                className="ds-specimen w-full rounded-xl p-6 md:p-8 flex items-center justify-center transition-all"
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
                  platform={isMobileOnly ? 'mobile' : adapterPlatform}
                />
              </div>
            </div>
          </div>

          {/* Contextual Property Inspector (Reset only, no undo/redo) */}
          {showInspector && (
            <aside className="xl:col-span-4 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--shell-border)]">
                <h2 className="text-xs font-semibold text-[var(--shell-text)]">Properties</h2>
                <button
                  type="button"
                  onClick={() => setPropsState(buildDefaults(def))}
                  className="shell-focus inline-flex items-center gap-1 text-[11px] font-medium text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]"
                >
                  <RotateCcw className="w-3 h-3" />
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
                          className="w-4 h-4 accent-zinc-900 dark:accent-zinc-100"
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

      {tab === 'variants' && (
        <div className="space-y-4">
          {variantProp?.options ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {variantProp.options.map((opt) => (
                <div key={opt.value} className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 space-y-3">
                  <div className="text-xs font-medium text-[var(--shell-text-muted)]">
                    {variantProp.label}: <span className="text-[var(--shell-text)]">{opt.label}</span>
                  </div>
                  <div
                    className="ds-specimen rounded-lg p-6 flex items-center justify-center min-h-[120px]"
                    style={{
                      ...specimenVars,
                      backgroundColor: specimenVars['--ds-bg-page'],
                      border: `1px solid ${specimenVars['--ds-border-subtle']}`,
                    }}
                  >
                    <ComponentSpecimen
                      def={def}
                      propsState={{ ...propsState, [variantProp.key]: opt.value }}
                      brand={project.brand}
                      tokens={tokens}
                      theme={previewTheme}
                      device={device}
                      platform={isMobileOnly ? 'mobile' : adapterPlatform}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-8 text-center text-sm text-[var(--shell-text-secondary)]">
              This definition does not define multi-variant enum axes. Supported states: {def.states.join(', ')}.
            </div>
          )}
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
            <h2 className="text-sm font-semibold">Anatomy</h2>
            <ul className="space-y-2 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
              {def.anatomy.map((a) => <li key={a}>{a}</li>)}
            </ul>
            <div className="pt-3 border-t border-[var(--shell-border)]">
              <h3 className="text-xs font-semibold mb-2">Platform Adapters</h3>
              <ul className="space-y-1 text-xs text-[var(--shell-text-secondary)]">
                {resolvedEntry.adapters.map((ad) => <li key={ad}>{ad}</li>)}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold mb-2">Do</h2>
              <ul className="space-y-1.5 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
                {def.usageDo.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
            <div className="pt-3 border-t border-[var(--shell-border)]">
              <h2 className="text-sm font-semibold mb-2">Avoid</h2>
              <ul className="space-y-1.5 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
                {def.usageDont.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
            <div className="pt-3 border-t border-[var(--shell-border)]">
              <h2 className="text-sm font-semibold mb-2">Keyboard & Assistive Tech</h2>
              <ul className="space-y-1.5 text-xs text-[var(--shell-text-secondary)] list-disc pl-4">
                {def.keyboardBehavior.map((k) => <li key={k}>{k}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === 'tokens' && (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--shell-border)] text-[var(--shell-text-muted)]">
                  <th className="py-3 px-4">Semantic Token</th>
                  <th className="py-3 px-4">Light</th>
                  <th className="py-3 px-4">Dark</th>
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
                  className="shell-focus inline-flex items-center gap-1 text-xs text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]"
                >
                  {copiedKey === block.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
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

      {tab === 'quality' && (
        <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Manual Quality Review Checklist</h2>
              <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">Stored locally per project component.</p>
            </div>
            <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">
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
                  className="w-4 h-4 accent-zinc-900 dark:accent-zinc-100"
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
