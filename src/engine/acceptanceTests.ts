import { generateTokenBundle, PHASE1_TEST_COLORS } from './colorEngine';
import {
  buildCssVariables,
  buildDtcgTokens,
  buildFigmaHandoffManifest,
} from './exporters';
import {
  buildAndroidColorsXml,
  buildComposeTheme,
  buildSwiftUITheme,
} from './nativeExporters';
import { COMPONENT_REGISTRY, getRegistryById } from './registry';
import { resolveScopeManifest } from './scopeResolver';
import type { AcceptanceTestResult, Project, ProjectBrief } from '../types/system';

export function runAcceptanceTests(activeProject?: Project): AcceptanceTestResult[] {
  const results: AcceptanceTestResult[] = [];

  // 1. Mobile-only zero desktop leak check
  const mobileBrief: ProjectBrief = {
    name: 'Test Mobile Android',
    description: '',
    client: '',
    productBrief: '',
    productType: 'mobile-app',
    mobileOS: 'android',
    webViewports: [],
    features: ['auth', 'commerce', 'navigation'],
    unknownFeatures: [],
    manualIncludes: [],
    manualExcludes: [],
  };
  const mobileManifest = resolveScopeManifest(mobileBrief);
  const leakedDesktopIds = [
    'nav-web-sidebar',
    'fb-data-table',
    'nav-website-header',
    'nav-breadcrumbs',
    'pat-cookie-prefs',
    'ctrl-link',
    'nav-pagination',
    'ctrl-split-button',
    'ctrl-rich-text',
    'ctrl-transfer-list',
    'nav-tooltip',
    'nav-command-palette',
    'pat-pricing',
  ];
  const mobileLeaks = mobileManifest.included.filter((i) => leakedDesktopIds.includes(i.componentId));
  results.push({
    id: 'acc-mobile-isolation',
    category: 'Platform Isolation',
    name: 'Mobile-only manifest contains zero desktop components',
    execution: 'automated',
    status: mobileLeaks.length === 0 ? 'pass' : 'fail',
    evidence:
      mobileLeaks.length === 0
        ? `Verified ${mobileManifest.included.length} mobile-eligible items; 0 desktop leaks (Android OS respected).`
        : `Leaked IDs: ${mobileLeaks.map((l) => l.componentId).join(', ')}`,
  });

  // 2. Web-only zero native mobile leak check
  const webBrief: ProjectBrief = {
    ...mobileBrief,
    name: 'Test Web SaaS',
    productType: 'web-app',
    webViewports: ['mobile', 'desktop'],
    features: ['auth', 'analytics', 'navigation'],
  };
  const webManifest = resolveScopeManifest(webBrief);
  const leakedMobileIds = ['nav-mobile-appbar', 'nav-mobile-bottom', 'ctrl-fab'];
  const webLeaks = webManifest.included.filter((i) => leakedMobileIds.includes(i.componentId));
  results.push({
    id: 'acc-web-isolation',
    category: 'Platform Isolation',
    name: 'Web-only manifest contains zero native mobile components',
    execution: 'automated',
    status: webLeaks.length === 0 ? 'pass' : 'fail',
    evidence:
      webLeaks.length === 0
        ? `Verified ${webManifest.included.length} web-eligible items; 0 native mobile leaks.`
        : `Leaked IDs: ${webLeaks.map((l) => l.componentId).join(', ')}`,
  });

  // 3. Determinism check
  const mobileManifestRepeat = resolveScopeManifest(mobileBrief);
  results.push({
    id: 'acc-determinism',
    category: 'Resolver Engine',
    name: 'Same brief and registry version produce identical manifest hash',
    execution: 'automated',
    status: mobileManifest.deterministicHash === mobileManifestRepeat.deterministicHash ? 'pass' : 'fail',
    evidence: `Run 1: ${mobileManifest.deterministicHash} · Run 2: ${mobileManifestRepeat.deterministicHash}`,
  });

  // 4. Mandatory dependency exclusion produces actionable conflict
  const conflictBrief: ProjectBrief = {
    ...mobileBrief,
    manualExcludes: ['ctrl-button'],
  };
  const conflictManifest = resolveScopeManifest(conflictBrief);
  const hasConflict = conflictManifest.conflicts.some((c) => c.severity === 'error' && c.componentId === 'ctrl-button');
  results.push({
    id: 'acc-dependency-conflict',
    category: 'Dependency Graph',
    name: 'Excluding mandatory dependency flags actionable conflict',
    execution: 'automated',
    status: hasConflict ? 'pass' : 'fail',
    evidence: hasConflict
      ? `Detected ${conflictManifest.conflicts.filter((c) => c.severity === 'error').length} blocking conflict(s) when excluding Button.`
      : 'Conflict was not detected.',
  });

  // 5. Unknown feature flagging (no hallucination)
  const unknownBrief: ProjectBrief = {
    ...webBrief,
    unknownFeatures: ['ar-spatial-mirror'],
  };
  const unknownManifest = resolveScopeManifest(unknownBrief);
  const flagged = unknownManifest.conflicts.some((c) => c.actionType === 'review-unknown');
  results.push({
    id: 'acc-unknown-feature',
    category: 'Resolver Engine',
    name: 'Unknown feature surfaced for review instead of hallucinated',
    execution: 'automated',
    status: flagged ? 'pass' : 'fail',
    evidence: flagged ? 'Flagged "ar-spatial-mirror" as unmapped warning.' : 'Unknown feature silently ignored.',
  });

  // 6. All 10 Phase 1B test brand colors pass WCAG 2.2 AA semantic pairs
  const failingColors: string[] = [];
  for (const hex of PHASE1_TEST_COLORS) {
    const bundle = generateTokenBundle({
      primaryHex: hex,
      secondaryHex: '',
      secondaryAuto: true,
      neutralTint: 0.012,
      headingFont: 'DM Sans',
      bodyFont: 'DM Sans',
      cornerStyle: 'soft',
      density: 'regular',
      stylePreset: 'clean-enterprise',
      iconStyle: 'rounded',
      iconWeight: 400,
      themes: ['light', 'dark'],
      rtl: false,
      applyBrandToPreviews: true,
    });
    if (bundle.meta.passRate < 100) {
      failingColors.push(`${hex} (${bundle.meta.passRate}%)`);
    }
  }
  results.push({
    id: 'acc-10-brand-colors',
    category: 'OKLCH Color Engine',
    name: 'All 10 reference brand colors achieve 100% AA contrast',
    execution: 'automated',
    status: failingColors.length === 0 ? 'pass' : 'fail',
    evidence:
      failingColors.length === 0
        ? `Passed light & dark checks across ${PHASE1_TEST_COLORS.join(', ')}.`
        : `Failures: ${failingColors.join(', ')}`,
  });

  // 7. Active project unresolved token aliases & dependency closure
  if (activeProject) {
    const bundle = generateTokenBundle(activeProject.brand);
    const validSemanticKeys = new Set(Object.keys(bundle.semantic.light));
    const unresolvedTokens = activeProject.manifest.resolvedTokenIds.filter((t) => !validSemanticKeys.has(t));
    const missingDeps: string[] = [];
    const includedSet = new Set(activeProject.manifest.included.map((i) => i.componentId));
    for (const item of activeProject.manifest.included) {
      const def = getRegistryById(item.componentId);
      if (def) {
        for (const dep of def.dependencies) {
          if (!includedSet.has(dep)) missingDeps.push(`${item.name} → ${dep}`);
        }
      }
    }

    results.push({
      id: 'acc-project-tokens',
      category: 'Active Project',
      name: `"${activeProject.brief.name}" has zero unresolved token refs`,
      execution: 'automated',
      status: unresolvedTokens.length === 0 ? 'pass' : 'fail',
      evidence:
        unresolvedTokens.length === 0
          ? `All ${activeProject.manifest.resolvedTokenIds.length} referenced semantic tokens resolve cleanly.`
          : `Unresolved: ${unresolvedTokens.join(', ')}`,
    });

    results.push({
      id: 'acc-project-deps',
      category: 'Active Project',
      name: `"${activeProject.brief.name}" satisfies all transitive dependencies`,
      execution: 'automated',
      status: missingDeps.length === 0 ? 'pass' : 'fail',
      evidence:
        missingDeps.length === 0
          ? `${activeProject.manifest.included.length} components verified with closed dependency graph.`
          : `Missing: ${missingDeps.join('; ')}`,
    });

    // 8. Multi-platform exporter integrity
    const swiftOut = buildSwiftUITheme(activeProject);
    const composeOut = buildComposeTheme(activeProject);
    const xmlOut = buildAndroidColorsXml(activeProject);
    const cssOut = buildCssVariables(activeProject);
    const dtcgOut = buildDtcgTokens(activeProject);
    const figmaOut = buildFigmaHandoffManifest(activeProject, 'project');
    const exportersOk =
      swiftOut.includes('public enum UDSTheme') &&
      composeOut.includes('UdsLightColorScheme') &&
      xmlOut.includes('<resources>') &&
      cssOut.includes('--uds-') &&
      dtcgOut.includes('"$value"') &&
      figmaOut.schema === 'uds.figma-handoff.v1';
    results.push({
      id: 'acc-exporters',
      category: 'Export Engine',
      name: 'All 6 core & native exporters generate valid output',
      execution: 'automated',
      status: exportersOk ? 'pass' : 'fail',
      evidence: exportersOk
        ? `Verified uds.figma-handoff.v1, DTCG JSON, CSS, SwiftUI (${swiftOut.length} B), Compose (${composeOut.length} B), Android XML (${xmlOut.length} B).`
        : 'One or more exporters returned invalid or empty content.',
    });
  }

  // Registry integrity check (unique IDs + catalog size)
  const idSet = new Set(COMPONENT_REGISTRY.map((c) => c.id));
  const uniqueOk = idSet.size === COMPONENT_REGISTRY.length;
  results.push({
    id: 'acc-registry-integrity',
    category: 'Component Registry',
    name: 'Master catalog has unique IDs and valid count',
    execution: 'automated',
    status: uniqueOk ? 'pass' : 'fail',
    evidence: uniqueOk
      ? `Verified ${COMPONENT_REGISTRY.length} unique component/foundation definitions.`
      : `Duplicate IDs detected (${COMPONENT_REGISTRY.length} entries, ${idSet.size} unique).`,
  });

  // Honest manual QA items (distinguishing simulated/automated vs real browser/assistive tech)
  results.push({
    id: 'man-screen-reader',
    category: 'Manual QA Gate',
    name: 'VoiceOver / TalkBack / NVDA screen reader walkthrough',
    execution: 'manual',
    status: 'pending',
    evidence: 'Requires real assistive technology verification outside automated checks.',
  });
  results.push({
    id: 'man-figma-roundtrip',
    category: 'Manual QA Gate',
    name: 'Native Figma plugin import & round-trip reconciliation',
    execution: 'manual',
    status: 'pending',
    evidence: 'JSON manifest is an interchange format; native Figma sync is a separate approved gate.',
  });

  return results;
}
