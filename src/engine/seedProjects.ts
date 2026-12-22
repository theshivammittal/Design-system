import { generateTokenBundle } from './colorEngine';
import { resolveScopeManifest } from './scopeResolver';
import type { BrandConfig, Project, ProjectBrief, ProjectVersion } from '../types/system';

function buildSeedProject(
  id: string,
  brief: ProjectBrief,
  brand: BrandConfig,
  updatedDaysAgo: number,
  note: string
): Project {
  const manifest = resolveScopeManifest(brief);
  const tokens = generateTokenBundle(brand);
  const now = new Date();
  const updated = new Date(now.getTime() - updatedDaysAgo * 86400_000).toISOString();
  const created = new Date(now.getTime() - (updatedDaysAgo + 5) * 86400_000).toISOString();

  const version: ProjectVersion = {
    id: `${id}-v1`,
    versionNumber: '1.0.0',
    revision: 1,
    createdAt: updated,
    note,
    status: 'approved',
    brief,
    brand,
    manifest,
    componentCount: manifest.countsByPlatform.total,
    tokenCount: manifest.resolvedTokenIds.length,
    passRate: tokens.meta.passRate,
  };

  return {
    id,
    owner: 'Himani Gupta',
    workspaceId: 'ws-personal',
    createdAt: created,
    updatedAt: updated,
    revision: 1,
    archived: false,
    hasUnsavedDraft: false,
    brief,
    brand,
    manifest,
    versions: [version],
    activeVersionId: version.id,
    qualityReviews: {},
  };
}

export function createSeedProjects(): Project[] {
  return [
    buildSeedProject(
      'proj-pulsepay-mobile',
      {
        name: 'PulsePay Mobile',
        description: 'Android consumer commerce and instant checkout app with strict native mobile scoping.',
        client: 'PulsePay Retail',
        productBrief: 'Fast mobile shopping experience targeting Android devices with OTP sign-in, product discovery, cart checkout, and order alerts.',
        productType: 'mobile-app',
        mobileOS: 'android',
        webViewports: [],
        features: ['auth', 'commerce', 'payments', 'navigation', 'notifications'],
        unknownFeatures: [],
        manualIncludes: [],
        manualExcludes: [],
      },
      {
        primaryHex: '#2563EB',
        secondaryHex: '',
        secondaryAuto: true,
        neutralTint: 0.012,
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'DM Sans',
        cornerStyle: 'rounded',
        density: 'regular',
        stylePreset: 'material',
        iconStyle: 'rounded',
        iconWeight: 400,
        themes: ['light', 'dark'],
        rtl: false,
        applyBrandToPreviews: true,
      },
      1,
      'Initial approved Android mobile scope (zero desktop components).'
    ),
    buildSeedProject(
      'proj-orbit-saas',
      {
        name: 'Orbit Analytics',
        description: 'Enterprise B2B SaaS analytics console with sortable data tables, charts, and theme modes.',
        client: 'Orbit Systems',
        productBrief: 'Desktop-first responsive web platform for revenue and product metrics, role-based filtering, and automated reporting.',
        productType: 'web-app',
        mobileOS: 'cross-platform',
        webViewports: ['mobile', 'tablet', 'desktop'],
        features: ['auth', 'analytics', 'forms', 'navigation', 'search', 'settings'],
        unknownFeatures: [],
        manualIncludes: [],
        manualExcludes: [],
      },
      {
        primaryHex: '#7C3AED',
        secondaryHex: '',
        secondaryAuto: true,
        neutralTint: 0.01,
        headingFont: 'Manrope',
        bodyFont: 'DM Sans',
        cornerStyle: 'soft',
        density: 'compact',
        stylePreset: 'clean-enterprise',
        iconStyle: 'rounded',
        iconWeight: 400,
        themes: ['light', 'dark'],
        rtl: false,
        applyBrandToPreviews: true,
      },
      2,
      'Approved web SaaS workspace snapshot with tables and charts.'
    ),
    buildSeedProject(
      'proj-relay-dual',
      {
        name: 'Relay Workspace',
        description: 'Dual-platform Web + Mobile collaboration suite with shared semantic tokens and OS-specific navigation.',
        client: 'Relay Labs',
        productBrief: 'Unified messaging, file upload, and AI-assisted research platform across responsive web, iOS, and Android apps.',
        productType: 'web-mobile',
        mobileOS: 'cross-platform',
        webViewports: ['mobile', 'desktop'],
        features: ['auth', 'messaging', 'uploads', 'notifications', 'ai', 'navigation'],
        unknownFeatures: [],
        manualIncludes: [],
        manualExcludes: [],
      },
      {
        primaryHex: '#0F172A',
        secondaryHex: '#2563EB',
        secondaryAuto: false,
        neutralTint: 0.008,
        headingFont: 'DM Sans',
        bodyFont: 'DM Sans',
        cornerStyle: 'sharp',
        density: 'regular',
        stylePreset: 'minimal',
        iconStyle: 'outlined',
        iconWeight: 400,
        themes: ['light', 'dark', 'high-contrast'],
        rtl: false,
        applyBrandToPreviews: true,
      },
      4,
      'Dual-platform baseline with shared foundations and separate nav adapters.'
    ),
  ];
}
