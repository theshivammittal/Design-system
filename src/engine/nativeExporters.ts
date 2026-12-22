import JSZip from 'jszip';
import { generateTokenBundle, getDensityMetrics } from './colorEngine';
import {
  buildCssVariables,
  buildDtcgTokens,
  buildFigmaHandoffManifest,
  buildMarkdownReport,
  buildReactTheme,
  buildTailwindConfig,
  downloadTextFile,
} from './exporters';
import { getRegistryById } from './registry';
import type { Project } from '../types/system';

function hexToSwiftColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 'Color.primary';
  const r = (parseInt(clean.slice(0, 2), 16) / 255).toFixed(3);
  const g = (parseInt(clean.slice(2, 4), 16) / 255).toFixed(3);
  const b = (parseInt(clean.slice(4, 6), 16) / 255).toFixed(3);
  return `Color(red: ${r}, green: ${g}, blue: ${b})`;
}

function hexToKotlinColor(hex: string): string {
  const clean = hex.replace('#', '').toUpperCase();
  if (clean.length !== 6) return 'Color(0xFF2563EB)';
  return `Color(0xFF${clean})`;
}

export function buildSwiftUITheme(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  const light = tokens.semantic.light;
  const dark = tokens.semantic.dark;
  const r = tokens.primitives.radius;
  const d = getDensityMetrics(project.brand.density);

  return `// SwiftUI Theme Tokens — ${project.brief.name}
// Platforms: ${project.manifest.platforms.join(', ')} (${project.manifest.mobileOS ?? 'ios'})
// Registry: v${project.manifest.registryVersion} | Hash: ${project.manifest.deterministicHash}

import SwiftUI

public enum UDSTheme {
  public enum ColorToken {
    public static let lightPage = ${hexToSwiftColor(light['color/bg/page'])}
    public static let lightSurface = ${hexToSwiftColor(light['color/bg/surface'])}
    public static let lightTextPrimary = ${hexToSwiftColor(light['color/text/primary'])}
    public static let lightActionPrimary = ${hexToSwiftColor(light['color/action/primary'])}
    public static let lightActionText = ${hexToSwiftColor(light['color/action/primary/text'])}
    public static let lightFocusRing = ${hexToSwiftColor(light['color/focus/ring'])}

    public static let darkPage = ${hexToSwiftColor(dark['color/bg/page'])}
    public static let darkSurface = ${hexToSwiftColor(dark['color/bg/surface'])}
    public static let darkTextPrimary = ${hexToSwiftColor(dark['color/text/primary'])}
    public static let darkActionPrimary = ${hexToSwiftColor(dark['color/action/primary'])}
    public static let darkActionText = ${hexToSwiftColor(dark['color/action/primary/text'])}
    public static let darkFocusRing = ${hexToSwiftColor(dark['color/focus/ring'])}
  }

  public enum Metrics {
    public static let minTouchTarget: CGFloat = 44
    public static let controlHeight: CGFloat = ${Math.max(44, d.baseHeight)}
    public static let radiusControl: CGFloat = ${r.md}
    public static let radiusCard: CGFloat = ${r.lg}
    public static let radiusDialog: CGFloat = ${r.xl}
    public static let headingFontName = "${project.brand.headingFont}"
    public static let bodyFontName = "${project.brand.bodyFont}"
  }
}
`;
}

export function buildComposeTheme(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  const light = tokens.semantic.light;
  const dark = tokens.semantic.dark;
  const r = tokens.primitives.radius;
  const d = getDensityMetrics(project.brand.density);

  return `// Jetpack Compose Material 3 Theme — ${project.brief.name}
// Platforms: ${project.manifest.platforms.join(', ')} (${project.manifest.mobileOS ?? 'android'})
// Registry: v${project.manifest.registryVersion} | Hash: ${project.manifest.deterministicHash}

package com.uds.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

val UdsLightColorScheme = lightColorScheme(
    primary = ${hexToKotlinColor(light['color/action/primary'])},
    onPrimary = ${hexToKotlinColor(light['color/action/primary/text'])},
    background = ${hexToKotlinColor(light['color/bg/page'])},
    surface = ${hexToKotlinColor(light['color/bg/surface'])},
    onSurface = ${hexToKotlinColor(light['color/text/primary'])},
    outline = ${hexToKotlinColor(light['color/border/control'])},
    error = ${hexToKotlinColor(light['color/status/error/text'])}
)

val UdsDarkColorScheme = darkColorScheme(
    primary = ${hexToKotlinColor(dark['color/action/primary'])},
    onPrimary = ${hexToKotlinColor(dark['color/action/primary/text'])},
    background = ${hexToKotlinColor(dark['color/bg/page'])},
    surface = ${hexToKotlinColor(dark['color/bg/surface'])},
    onSurface = ${hexToKotlinColor(dark['color/text/primary'])},
    outline = ${hexToKotlinColor(dark['color/border/control'])},
    error = ${hexToKotlinColor(dark['color/status/error/text'])}
)

val UdsShapes = Shapes(
    small = RoundedCornerShape(${r.sm}.dp),
    medium = RoundedCornerShape(${r.md}.dp),
    large = RoundedCornerShape(${r.lg}.dp)
)

object UdsMetrics {
    val MinTouchTarget = 48.dp
    val ControlHeight = ${Math.max(48, d.baseHeight)}.dp
    const val HeadingFont = "${project.brand.headingFont}"
    const val BodyFont = "${project.brand.bodyFont}"
}
`;
}

export function buildAndroidColorsXml(project: Project): string {
  const tokens = generateTokenBundle(project.brand);
  const light = tokens.semantic.light;
  const rows = Object.entries(light)
    .filter(([, v]) => v.startsWith('#'))
    .map(([k, v]) => `    <color name="uds_${k.replace(/\//g, '_')}">${v}</color>`)
    .join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${rows}\n</resources>\n`;
}

function buildStarterReactComponent(name: string, id: string, snippet: string): string {
  const cleanName = name.replace(/[^a-zA-Z0-9]/g, '') || 'Component';
  return `/**
 * Auto-generated starter component reference: ${name} (${id})
 * Binds exclusively to CSS variables defined in ./tokens/tokens.css
 */
import React from 'react';

export const ${cleanName}Example: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  return (
    <div data-uds-component="${id}">
      {children ?? (
        <>
          {/* Reference implementation */}
          ${snippet.split('\n').join('\n          ')}
        </>
      )}
    </div>
  );
};
`;
}

export async function downloadCompleteSystemZip(project: Project): Promise<number> {
  const zip = new JSZip();
  const safeName = project.brief.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'uds-project';

  const root = zip.folder(safeName)!;
  root.file(
    'README.md',
    `# ${project.brief.name} — Design System Package

Generated by **Universal Smart Design System** (Registry v${project.manifest.registryVersion}).
- **Platforms:** ${project.manifest.platforms.join(', ')}${project.manifest.mobileOS ? ` (${project.manifest.mobileOS})` : ''}
- **Scoped Components:** ${project.manifest.countsByPlatform.total} (${project.manifest.countsByPlatform.excluded} excluded)
- **Deterministic Hash:** \`${project.manifest.deterministicHash}\`

## Contents
- \`tokens/tokens.css\` — CSS Custom Properties (Light, Dark, Reduced Motion)
- \`tokens/tailwind.theme.css\` — Tailwind v4 \`@theme\` tokens
- \`tokens/tokens.dtcg.json\` — W3C DTCG JSON tokens
- \`tokens/figma-handoff.json\` — 5-collection Figma interchange manifest (\`uds.figma-handoff.v1\`)
- \`tokens/theme.ts\` — Typed React theme object
${project.manifest.platforms.includes('mobile') ? '- `native/Theme.swift` — SwiftUI tokens (44pt touch target)\n- `native/Theme.kt` — Jetpack Compose Material 3 tokens (48dp touch target)\n- `native/colors.xml` — Android XML color resources\n' : ''}- \`components/*.tsx\` — Scoped starter React component references
- \`docs/documentation-report.md\` — Full inventory & WCAG 2.2 AA contrast audit
`
  );

  // Tokens
  const tokensDir = root.folder('tokens')!;
  tokensDir.file('tokens.css', buildCssVariables(project));
  tokensDir.file('tailwind.theme.css', buildTailwindConfig(project));
  tokensDir.file('tokens.dtcg.json', buildDtcgTokens(project));
  tokensDir.file('theme.ts', buildReactTheme(project));
  tokensDir.file('figma-handoff.json', JSON.stringify(buildFigmaHandoffManifest(project, 'project'), null, 2));

  // Docs
  root.folder('docs')!.file('documentation-report.md', buildMarkdownReport(project));

  // Native mobile outputs ONLY when mobile is in project scope!
  if (project.manifest.platforms.includes('mobile')) {
    const nativeDir = root.folder('native')!;
    if (!project.manifest.mobileOS || project.manifest.mobileOS === 'ios' || project.manifest.mobileOS === 'cross-platform') {
      nativeDir.file('Theme.swift', buildSwiftUITheme(project));
    }
    if (!project.manifest.mobileOS || project.manifest.mobileOS === 'android' || project.manifest.mobileOS === 'cross-platform') {
      nativeDir.file('Theme.kt', buildComposeTheme(project));
      nativeDir.file('colors.xml', buildAndroidColorsXml(project));
    }
  }

  // Scoped React starter component references
  const compDir = root.folder('components')!;
  const indexLines: string[] = [];
  for (const item of project.manifest.included) {
    const def = getRegistryById(item.componentId);
    if (!def) continue;
    const fileName = `${item.name.replace(/[^a-zA-Z0-9]/g, '')}.tsx`;
    compDir.file(fileName, buildStarterReactComponent(def.name, def.id, def.codeTemplate.react));
    indexLines.push(`export * from './${fileName.replace('.tsx', '')}';`);
  }
  compDir.file('index.ts', indexLines.join('\n') + '\n');

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}-design-system.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return blob.size;
}

export function downloadMasterDocFile(markdown: string) {
  downloadTextFile(markdown, 'UNIVERSAL_SMART_DESIGN_SYSTEM_MASTER_DOC.md', 'text/markdown');
}
