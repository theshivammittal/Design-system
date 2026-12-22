import { COMPONENT_REGISTRY, getRegistryById, REGISTRY_VERSION } from './registry';
import type {
  ComponentDefinition,
  ExcludedComponentEntry,
  InclusionReasonType,
  ManifestConflict,
  Platform,
  ProjectBrief,
  ResolvedComponentEntry,
  ScopeManifest,
} from '../types/system';

export function derivePlatforms(brief: ProjectBrief): Platform[] {
  if (brief.productType === 'mobile-app') return ['mobile'];
  if (brief.productType === 'website' || brief.productType === 'web-app') return ['web'];
  if (brief.productType === 'web-mobile') return ['web', 'mobile'];
  // Custom defaults to web + mobile if features include native items, else web
  return brief.mobileOS ? ['web', 'mobile'] : ['web'];
}

function stableHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `uds-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function isEligibleForPlatform(def: ComponentDefinition, platforms: Platform[], brief: ProjectBrief): boolean {
  const supportsAny = def.supportedPlatforms.some((p) => platforms.includes(p));
  if (!supportsAny) return false;
  if (brief.productType === 'custom') return true;

  // Enforce strict mobile-only / web-only product type filtering
  if (!def.productTypes.includes(brief.productType)) return false;

  // Respect mobileOS filtering when strictly mobile
  if (platforms.length === 1 && platforms[0] === 'mobile' && def.mobileOS) {
    if (brief.mobileOS === 'ios' && !def.mobileOS.includes('ios')) return false;
    if (brief.mobileOS === 'android' && !def.mobileOS.includes('android')) return false;
  }

  return true;
}

export function resolveScopeManifest(brief: ProjectBrief): ScopeManifest {
  const platforms = derivePlatforms(brief);
  const includedMap = new Map<
    string,
    { def: ComponentDefinition; reasons: { type: InclusionReasonType; detail: string }[]; requiredBy: Set<string> }
  >();
  const excluded: ExcludedComponentEntry[] = [];
  const conflicts: ManifestConflict[] = [];

  const manualIncludeSet = new Set(brief.manualIncludes);
  const manualExcludeSet = new Set(brief.manualExcludes);

  // 1. Flag unknown/custom features for review (never hallucinate components)
  for (const rawFeature of brief.unknownFeatures) {
    const clean = rawFeature.trim();
    if (!clean) continue;
    conflicts.push({
      id: `unknown-${clean}`,
      severity: 'warning',
      title: `Unmapped feature: "${clean}"`,
      detail: 'No verified component definition matches this feature in registry v' + REGISTRY_VERSION + '. Review manually or map to custom components.',
      suggestedAction: 'Keep for stakeholder review or map manually in Scope Review.',
      actionType: 'review-unknown',
    });
  }

  // 2. Evaluate registry eligibility & baseline / feature matches
  for (const def of COMPONENT_REGISTRY) {
    const eligible = isEligibleForPlatform(def, platforms, brief);

    if (!eligible) {
      if (manualIncludeSet.has(def.id)) {
        conflicts.push({
          id: `ineligible-${def.id}`,
          severity: 'error',
          title: `${def.name} is incompatible with ${brief.productType}`,
          detail: `${def.name} supports [${def.supportedPlatforms.join(', ')}] and is excluded by default for ${brief.productType}.`,
          componentId: def.id,
          suggestedAction: 'Remove manual inclusion or switch product type to Web + Mobile.',
        });
      }
      excluded.push({
        componentId: def.id,
        name: def.name,
        category: def.category,
        reason:
          platforms.length === 1 && platforms[0] === 'mobile'
            ? 'Web/desktop-only component excluded from mobile-only project'
            : platforms.length === 1 && platforms[0] === 'web'
            ? 'Native mobile component excluded from web-only project'
            : `Not applicable to ${brief.productType}`,
      });
      continue;
    }

    const isFoundation = def.category === 'Foundations';
    const featureMatches = def.featureTags.filter((tag) => brief.features.includes(tag));
    const isBaseline = brief.productType !== 'custom' && Boolean(def.baseline);
    const isManuallyIncluded = manualIncludeSet.has(def.id);

    const reasons: { type: InclusionReasonType; detail: string }[] = [];
    if (isFoundation && (brief.productType !== 'custom' || isManuallyIncluded)) {
      reasons.push({ type: 'foundation', detail: 'Required shared foundation' });
    } else if (isBaseline) {
      reasons.push({ type: 'baseline', detail: `Baseline for ${brief.productType}` });
    }
    if (featureMatches.length > 0 && brief.productType !== 'custom') {
      reasons.push({ type: 'feature', detail: `Matched features: ${featureMatches.join(', ')}` });
    }
    if (isManuallyIncluded) {
      reasons.push({ type: 'manual-include', detail: 'Manually approved in scope review' });
    }

    const wantsInclude = reasons.length > 0;
    if (wantsInclude && !manualExcludeSet.has(def.id)) {
      includedMap.set(def.id, { def, reasons, requiredBy: new Set() });
    } else if (manualExcludeSet.has(def.id)) {
      excluded.push({
        componentId: def.id,
        name: def.name,
        category: def.category,
        reason: 'Manually excluded by designer',
      });
    } else {
      excluded.push({
        componentId: def.id,
        name: def.name,
        category: def.category,
        reason:
          brief.productType === 'custom'
            ? 'Custom scope requires explicit approval'
            : `No matching feature selected (${def.featureTags.join(', ') || 'optional'})`,
      });
    }
  }

  // 3. Resolve transitive dependencies & detect mandatory exclusion conflicts
  const queue = Array.from(includedMap.keys());
  const visitedDeps = new Set<string>();

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const current = includedMap.get(currentId);
    if (!current) continue;

    for (const depId of current.def.dependencies) {
      const depDef = getRegistryById(depId);
      if (!depDef) continue;

      if (manualExcludeSet.has(depId)) {
        // Explicit exclusion of a mandatory dependency -> ACTIONABLE CONFLICT
        const conflictKey = `dep-conflict-${depId}-for-${currentId}`;
        if (!conflicts.some((c) => c.id === conflictKey)) {
          conflicts.push({
            id: conflictKey,
            severity: 'error',
            title: `Missing required dependency: ${depDef.name}`,
            detail: `${current.def.name} requires ${depDef.name}, which is currently excluded. Generating without it would break token and interaction contracts.`,
            componentId: depId,
            suggestedAction: `Restore ${depDef.name} or exclude ${current.def.name}.`,
            actionType: 'include-dependency',
          });
        }
        continue;
      }

      if (!includedMap.has(depId)) {
        includedMap.set(depId, {
          def: depDef,
          reasons: [{ type: 'dependency', detail: `Required by ${current.def.name}` }],
          requiredBy: new Set([current.def.name]),
        });
        // Remove from excluded if auto-added as dependency
        const exIdx = excluded.findIndex((e) => e.componentId === depId);
        if (exIdx >= 0) excluded.splice(exIdx, 1);
      } else {
        includedMap.get(depId)!.requiredBy.add(current.def.name);
      }

      if (!visitedDeps.has(depId)) {
        visitedDeps.add(depId);
        queue.push(depId);
      }
    }
  }

  // 4. Warn if zero components approved
  if (includedMap.size === 0) {
    conflicts.push({
      id: 'empty-manifest',
      severity: 'error',
      title: 'No components in scope',
      detail: 'Select at least one component or feature before generating the project design system.',
      suggestedAction: 'Add features or manually approve foundations in the inventory.',
    });
  }

  // 5. Build sorted, deterministic included entries, dependency graph, and resolved token IDs
  const included: ResolvedComponentEntry[] = Array.from(includedMap.values())
    .sort((a, b) => a.def.id.localeCompare(b.def.id))
    .map(({ def, reasons, requiredBy }) => {
      const activePlatforms = def.supportedPlatforms.filter((p) => platforms.includes(p));
      const adapters: string[] = [];
      if (activePlatforms.includes('web') && def.adapters.web) adapters.push(`Web: ${def.adapters.web}`);
      if (activePlatforms.includes('mobile')) {
        if ((brief.mobileOS === 'ios' || brief.mobileOS === 'cross-platform') && def.adapters.ios) {
          adapters.push(`iOS: ${def.adapters.ios}`);
        }
        if ((brief.mobileOS === 'android' || brief.mobileOS === 'cross-platform') && def.adapters.android) {
          adapters.push(`Android: ${def.adapters.android}`);
        }
      }

      return {
        componentId: def.id,
        name: def.name,
        category: def.category,
        group: def.group,
        platforms: activePlatforms,
        adapters,
        reasons,
        requiredBy: Array.from(requiredBy).sort(),
        dependencies: [...def.dependencies].sort(),
      };
    });

  const dependencyGraph: Record<string, string[]> = {};
  const tokenSet = new Set<string>();

  let shared = 0;
  let webOnly = 0;
  let mobileOnly = 0;
  let iosSpecific = 0;
  let androidSpecific = 0;

  for (const item of included) {
    dependencyGraph[item.componentId] = item.dependencies;
    const def = getRegistryById(item.componentId);
    if (def) {
      def.tokenRefs.forEach((t) => tokenSet.add(t));
      if (def.mobileOS?.includes('ios') && !def.mobileOS?.includes('android')) iosSpecific++;
      if (def.mobileOS?.includes('android') && !def.mobileOS?.includes('ios')) androidSpecific++;
    }
    if (item.platforms.length === 2) shared++;
    else if (item.platforms[0] === 'web') webOnly++;
    else if (item.platforms[0] === 'mobile') mobileOnly++;
  }

  const resolvedTokenIds = Array.from(tokenSet).sort();

  const deterministicInput = JSON.stringify({
    v: REGISTRY_VERSION,
    pt: brief.productType,
    p: platforms,
    os: platforms.includes('mobile') ? brief.mobileOS : null,
    f: [...brief.features].sort(),
    inc: included.map((i) => i.componentId),
    exc: excluded.map((e) => e.componentId).sort(),
  });

  return {
    registryVersion: REGISTRY_VERSION,
    generatedAt: new Date().toISOString(),
    productType: brief.productType,
    platforms,
    mobileOS: platforms.includes('mobile') ? brief.mobileOS : null,
    webViewports: platforms.includes('web') ? brief.webViewports : [],
    features: [...brief.features].sort(),
    unknownFeatures: [...brief.unknownFeatures].filter(Boolean),
    included,
    excluded: excluded.sort((a, b) => a.componentId.localeCompare(b.componentId)),
    conflicts,
    dependencyGraph,
    resolvedTokenIds,
    countsByPlatform: {
      shared,
      webOnly,
      mobileOnly,
      iosSpecific,
      androidSpecific,
      total: included.length,
      excluded: excluded.length,
    },
    deterministicHash: stableHash(deterministicInput),
  };
}

export interface ManifestDiff {
  added: ResolvedComponentEntry[];
  removed: ResolvedComponentEntry[];
  unchangedCount: number;
}

export function diffManifests(prev: ScopeManifest | null | undefined, next: ScopeManifest): ManifestDiff {
  if (!prev) {
    return { added: next.included, removed: [], unchangedCount: 0 };
  }
  const prevIds = new Set(prev.included.map((i) => i.componentId));
  const nextIds = new Set(next.included.map((i) => i.componentId));

  const added = next.included.filter((i) => !prevIds.has(i.componentId));
  const removed = prev.included.filter((i) => !nextIds.has(i.componentId));
  const unchangedCount = next.included.length - added.length;

  return { added, removed, unchangedCount };
}
