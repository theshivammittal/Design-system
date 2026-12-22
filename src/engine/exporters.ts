import { generateTokenBundle, getDensityMetrics } from './colorEngine';
import { getRegistryById } from './registry';
import type { LibraryCategory, Project } from '../types/system';

export type ExportScope = 'project' | 'group' | 'component' | 'variants';
export type ExportFormat =
  | 'figma-handoff-json'
  | 'dtcg-tokens-json'
  | 'css-variables'
  | 'tailwind-config'
  | 'react-theme'
  | 'markdown-report';

export function buildFigmaHandoffManifest(
  project: Project,
  scope: ExportScope,
  selectedCategory?: LibraryCategory,
  selectedComponentId?: string
): Record<string, unknown> {
  const tokens = generateTokenBundle(project.brand);
  const density = getDensityMetrics(project.brand.density);

  let components = project.manifest.included;
  if (scope === 'group' && selectedCategory) {
    components = components.filter((c) => c.category === selectedCategory);
  } else if ((scope === 'component' || scope === 'variants') && selectedComponentId) {
    components = components.filter((c) => c.componentId === selectedComponentId);
  }

  const componentRecords = components.map((entry) => {
    const def = getRegistryById(entry.componentId);
    const props = def?.properties ?? [];
    const variantsPayload =
      scope === 'variants'
        ? props.filter((p) => p.type === 'select').map((p) => ({ key: p.key, options: p.options?.map((o) => o.value) ?? [] }))
        : undefined;

    return {
      id: entry.componentId,
      name: entry.name,
      category: entry.category,
      group: entry.group,
      platforms: entry.platforms,
      adapters: entry.adapters,
      dependencies: entry.dependencies,
      tokenRefs: def?.tokenRefs ?? [],
      properties: props.map((p) => ({ key: p.key, type: p.type, defaultValue: p.defaultValue })),
      ...(variantsPayload ? { variantAxes: variantsPayload } : {}),
    };
  });

  // Strict 5-collection contract matching uds.figma-handoff.v1
  const primitiveVariables: Record<string, unknown> = {
    'color/primary': tokens.primitives.primary,
    'color/secondary': tokens.primitives.secondary,
    'color/neutral': tokens.primitives.neutral,
    'color/success': tokens.primitives.success,
    'color/warning': tokens.primitives.warning,
    'color/error': tokens.primitives.error,
    'color/info': tokens.primitives.info,
    space: tokens.primitives.space,
    radius: tokens.primitives.radius,
    border: tokens.primitives.border,
    motion: tokens.primitives.motion,
  };

  return {
    schema: 'uds.figma-handoff.v1',
    producerVersion: project.manifest.registryVersion,
    exportedAt: new Date().toISOString(),
    project: {
      id: project.id,
      name: project.brief.name,
      client: project.brief.client,
      revision: project.revision,
      activeVersion: project.versions.find((v) => v.id === project.activeVersionId)?.versionNumber ?? '1.0.0',
    },
    scope: {
      type: scope,
      productType: project.manifest.productType,
      platforms: project.manifest.platforms,
      mobileOS: project.manifest.mobileOS,
      webViewports: project.manifest.webViewports,
      deterministicHash: project.manifest.deterministicHash,
      componentCount: componentRecords.length,
    },
    collections: {
      Primitive: {
        modes: ['Base'],
        variables: primitiveVariables,
      },
      Semantic: {
        modes: project.brand.themes,
        aliases: tokens.semanticAliases,
        resolved: {
          light: tokens.semantic.light,
          dark: tokens.semantic.dark,
          ...(project.brand.themes.includes('high-contrast') ? { 'high-contrast': tokens.semantic['high-contrast'] } : {}),
        },
      },
      Component: {
        modes: ['Base'],
        variables: tokens.componentTokens,
      },
      Device: {
        modes: project.manifest.platforms.length === 1 && project.manifest.platforms[0] === 'mobile'
          ? ['Mobile']
          : project.manifest.webViewports.map((v) => v[0].toUpperCase() + v.slice(1)),
        variables: {
          'control/height/offset': { Desktop: 0, Tablet: 4, Mobile: 8 },
          'grid/columns': { Desktop: 12, Tablet: 8, Mobile: 4 },
          'grid/margin': { Desktop: 32, Tablet: 24, Mobile: 16 },
        },
      },
      Density: {
        modes: ['Compact', 'Regular', 'Spacious'],
        active: project.brand.density,
        variables: { 'control/height/base': density.baseHeight, 'card/padding': density.cardPad },
      },
    },
    components: componentRecords,
    note: 'Interchange manifest for plugin/adapter import. Not a native Figma .fig file; existing Figma libraries remain untouched.',
  };
}

export function buildDtcgTokens(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  const toDtcgScale = (scale: Record<string, string>) =>
    Object.fromEntries(Object.entries(scale).map(([k, v]) => [k, { $type: 'color', $value: v }]));

  const dtcg = {
    meta: {
      name: project.brief.name,
      version: project.versions.find((v) => v.id === project.activeVersionId)?.versionNumber ?? '1.0.0',
      platforms: project.manifest.platforms,
      registryVersion: project.manifest.registryVersion,
      deterministicHash: project.manifest.deterministicHash,
    },
    color: {
      primitive: {
        primary: toDtcgScale(tokens.primitives.primary),
        secondary: toDtcgScale(tokens.primitives.secondary),
        neutral: toDtcgScale(tokens.primitives.neutral),
        success: toDtcgScale(tokens.primitives.success),
        warning: toDtcgScale(tokens.primitives.warning),
        error: toDtcgScale(tokens.primitives.error),
        info: toDtcgScale(tokens.primitives.info),
      },
      semantic: {
        light: Object.fromEntries(
          Object.entries(tokens.semantic.light).map(([k, v]) => [k, { $type: 'color', $value: v }])
        ),
        dark: Object.fromEntries(
          Object.entries(tokens.semantic.dark).map(([k, v]) => [k, { $type: 'color', $value: v }])
        ),
      },
    },
    space: Object.fromEntries(
      Object.entries(tokens.primitives.space).map(([k, v]) => [k, { $type: 'dimension', $value: `${v}px` }])
    ),
    radius: Object.fromEntries(
      Object.entries(tokens.primitives.radius).map(([k, v]) => [k, { $type: 'dimension', $value: `${v}px` }])
    ),
    typography: {
      headingFont: { $type: 'fontFamily', $value: project.brand.headingFont },
      bodyFont: { $type: 'fontFamily', $value: project.brand.bodyFont },
    },
  };
  return JSON.stringify(dtcg, null, 2);
}

export function buildCssVariables(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  const slug = (k: string) => `--uds-${k.replace(/\//g, '-')}`;
  const lines: string[] = [
    `/* ${project.brief.name} — Design System Tokens */`,
    `/* Platforms: ${project.manifest.platforms.join(', ')} | Registry: ${project.manifest.registryVersion} | Hash: ${project.manifest.deterministicHash} */`,
    '',
    ':root {',
    `  --uds-font-heading: '${project.brand.headingFont}', system-ui, sans-serif;`,
    `  --uds-font-body: '${project.brand.bodyFont}', system-ui, sans-serif;`,
    `  --uds-control-height: ${getDensityMetrics(project.brand.density).baseHeight}px;`,
  ];

  Object.entries(tokens.primitives.radius).forEach(([k, v]) => {
    lines.push(`  --uds-radius-${k}: ${v}px;`);
  });
  Object.entries(tokens.primitives.space).forEach(([k, v]) => {
    lines.push(`  --uds-space-${k.replace('.', '_')}: ${v}px;`);
  });
  lines.push('');
  lines.push('  /* Semantic Color Tokens (Light) */');
  Object.entries(tokens.semantic.light).forEach(([k, v]) => {
    lines.push(`  ${slug(k)}: ${v};`);
  });
  lines.push('}');
  lines.push('');
  lines.push('[data-theme="dark"], .dark {');
  Object.entries(tokens.semantic.dark).forEach(([k, v]) => {
    lines.push(`  ${slug(k)}: ${v};`);
  });
  lines.push('}');
  lines.push('');
  lines.push('@media (prefers-reduced-motion: reduce) {');
  lines.push('  *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }');
  lines.push('}');

  return lines.join('\n');
}

export function buildTailwindConfig(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  return `// Tailwind CSS v4 @theme extension for ${project.brief.name}
// Generated for platforms: ${project.manifest.platforms.join(', ')}

@theme {
  --font-heading: '${project.brand.headingFont}', system-ui, sans-serif;
  --font-sans: '${project.brand.bodyFont}', system-ui, sans-serif;

  --color-brand-primary: ${tokens.semantic.light['color/action/primary']};
  --color-brand-hover: ${tokens.semantic.light['color/action/primary/hover']};
  --color-brand-subtle: ${tokens.semantic.light['color/action/subtle']};
  --color-brand-focus: ${tokens.semantic.light['color/focus/ring']};

  --radius-control: ${tokens.primitives.radius.md}px;
  --radius-card: ${tokens.primitives.radius.lg}px;
  --radius-dialog: ${tokens.primitives.radius.xl}px;
}
`;
}

export function buildReactTheme(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  return `// Typed React theme object for ${project.brief.name}
export const projectTheme = {
  meta: {
    name: ${JSON.stringify(project.brief.name)},
    productType: ${JSON.stringify(project.manifest.productType)},
    platforms: ${JSON.stringify(project.manifest.platforms)},
    mobileOS: ${JSON.stringify(project.manifest.mobileOS)},
    hash: ${JSON.stringify(project.manifest.deterministicHash)},
  },
  fonts: {
    heading: ${JSON.stringify(project.brand.headingFont)},
    body: ${JSON.stringify(project.brand.bodyFont)},
  },
  radius: ${JSON.stringify(tokens.primitives.radius, null, 2)},
  density: ${JSON.stringify(project.brand.density)},
  colors: {
    light: ${JSON.stringify(tokens.semantic.light, null, 2)},
    dark: ${JSON.stringify(tokens.semantic.dark, null, 2)},
  },
} as const;
`;
}

export function buildMarkdownReport(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  const activeVersion = project.versions.find((v) => v.id === project.activeVersionId);

  const includedRows = project.manifest.included
    .map(
      (c) =>
        `| ${c.name} | ${c.category} | ${c.platforms.join(', ')} | ${c.reasons.map((r) => r.detail).join('; ')} |`
    )
    .join('\n');

  const contrastRows = [...tokens.contrastReport.light, ...tokens.contrastReport.dark]
    .map(
      (chk) =>
        `| ${chk.theme} | ${chk.label} | ${chk.ratio}:1 | >= ${chk.required}:1 | ${chk.passed ? 'PASS' : 'FAIL'} |`
    )
    .join('\n');

  return `# ${project.brief.name} — Design System Documentation & Accessibility Report

- **Client:** ${project.brief.client || 'Internal'}
- **Product Type:** ${project.manifest.productType}
- **Target Platforms:** ${project.manifest.platforms.join(', ')}${project.manifest.mobileOS ? ` (${project.manifest.mobileOS})` : ''}
- **Active Version:** ${activeVersion?.versionNumber ?? '1.0.0'} (Revision ${project.revision})
- **Registry Version:** ${project.manifest.registryVersion}
- **Deterministic Manifest Hash:** \`${project.manifest.deterministicHash}\`
- **Brand Primary:** \`${project.brand.primaryHex}\` · Typography: ${project.brand.headingFont} / ${project.brand.bodyFont}
- **WCAG 2.2 AA Semantic Contrast Pass Rate:** ${tokens.meta.passRate}%

## Included Component Inventory (${project.manifest.countsByPlatform.total})

| Component | Category | Platforms | Inclusion Reason |
|---|---|---|---|
${includedRows}

## Excluded Count
- **Excluded components:** ${project.manifest.countsByPlatform.excluded} (strictly isolated to prevent platform leakage)

## Semantic Contrast Verification

| Theme | Token Pair | Ratio | Target | Result |
|---|---|---|---|---|
${contrastRows}

## Known Limits
- Automated checks cover semantic color token pairs and deterministic scope rules.
- Real-device touch, keyboard navigation, and screen reader audits remain manual QA gates.
- JSON exports are interchange manifests, not native Figma \`.fig\` files.
`;
}

export function generateExportContent(
  project: Project,
  format: ExportFormat,
  scope: ExportScope,
  category?: LibraryCategory,
  componentId?: string
): { content: string; filename: string; mime: string } {
  const safeName = project.brief.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
  const suffix = scope === 'project' ? '' : `-${scope}`;

  switch (format) {
    case 'figma-handoff-json':
      return {
        content: JSON.stringify(buildFigmaHandoffManifest(project, scope, category, componentId), null, 2),
        filename: `${safeName}${suffix}.figma-handoff.json`,
        mime: 'application/json',
      };
    case 'dtcg-tokens-json':
      return {
        content: buildDtcgTokens(project),
        filename: `${safeName}.tokens.dtcg.json`,
        mime: 'application/json',
      };
    case 'css-variables':
      return {
        content: buildCssVariables(project),
        filename: `${safeName}.tokens.css`,
        mime: 'text/css',
      };
    case 'tailwind-config':
      return {
        content: buildTailwindConfig(project),
        filename: `${safeName}.tailwind.css`,
        mime: 'text/css',
      };
    case 'react-theme':
      return {
        content: buildReactTheme(project),
        filename: `${safeName}.theme.ts`,
        mime: 'text/typescript',
      };
    case 'markdown-report':
      return {
        content: buildMarkdownReport(project),
        filename: `${safeName}.documentation-report.md`,
        mime: 'text/markdown',
      };
  }
}

export function downloadTextFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
