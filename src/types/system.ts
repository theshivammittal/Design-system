export type ProductType =
  | 'website'
  | 'web-app'
  | 'mobile-app'
  | 'web-mobile'
  | 'custom';

export type Platform = 'web' | 'mobile';
export type MobileOS = 'ios' | 'android' | 'cross-platform';
export type ViewportRange = 'mobile' | 'tablet' | 'desktop';
export type ThemeMode = 'light' | 'dark' | 'high-contrast';
export type DensityMode = 'compact' | 'regular' | 'spacious';
export type CornerStyle = 'none' | 'sharp' | 'soft' | 'rounded' | 'full';
export type IconStyle = 'rounded' | 'outlined' | 'sharp';
export type StylePreset =
  | 'clean-enterprise'
  | 'material'
  | 'liquid-glass'
  | 'minimal'
  | 'bold';

export type FeatureKey =
  | 'auth'
  | 'commerce'
  | 'analytics'
  | 'messaging'
  | 'forms'
  | 'navigation'
  | 'content'
  | 'payments'
  | 'ai'
  | 'uploads'
  | 'notifications'
  | 'settings'
  | 'search';

export type LibraryCategory =
  | 'Foundations'
  | 'Controls'
  | 'Navigation'
  | 'Feedback & Data';

export type DeviceContext = 'desktop' | 'tablet' | 'mobile';

export interface ProjectBrief {
  name: string;
  description: string;
  client: string;
  productBrief: string;
  productType: ProductType;
  mobileOS: MobileOS;
  webViewports: ViewportRange[];
  features: FeatureKey[];
  unknownFeatures: string[];
  manualIncludes: string[];
  manualExcludes: string[];
}

export interface CustomFontAsset {
  name: string;
  format: string;
  dataUrl: string;
  licenseConfirmed: boolean;
}

export interface SavedStylePreset {
  id: string;
  name: string;
  primaryHex: string;
  cornerStyle: CornerStyle;
  density: DensityMode;
  stylePreset: StylePreset;
  neutralTint: number;
  sourceNote: string;
  createdAt: string;
}

export interface ReviewComment {
  id: string;
  author: string;
  role: 'Owner' | 'Stakeholder' | 'Developer';
  target: string;
  message: string;
  resolved: boolean;
  createdAt: string;
}

export interface BrandConfig {
  primaryHex: string;
  secondaryHex: string;
  secondaryAuto: boolean;
  neutralTint: number; // 0 to 0.025 OKLCH chroma
  headingFont: string;
  bodyFont: string;
  cornerStyle: CornerStyle;
  density: DensityMode;
  stylePreset: StylePreset;
  iconStyle: IconStyle;
  iconWeight: number;
  themes: ThemeMode[];
  rtl: boolean;
  applyBrandToPreviews: boolean;
  logoDataUrl?: string;
  logoName?: string;
  customFonts?: CustomFontAsset[];
  savedPresets?: SavedStylePreset[];
}

export interface PropertyOption {
  key: string;
  label: string;
  type: 'select' | 'boolean' | 'text';
  options?: { value: string; label: string }[];
  defaultValue: string | boolean;
  /** Only show this property when another prop satisfies condition */
  when?: { key: string; notEquals?: string | boolean; equals?: string | boolean };
  /** Platform guard */
  platforms?: Platform[];
}

export interface ComponentDefinition {
  id: string;
  name: string;
  category: LibraryCategory;
  group: string;
  summary: string;
  /** True for intrinsic foundations like Color, Motion, Accessibility, Iconography */
  deviceIndependent: boolean;
  /** True if hover states apply (never mobile-only) */
  supportsHover: boolean;
  supportedPlatforms: Platform[];
  mobileOS?: ('ios' | 'android')[];
  productTypes: ProductType[];
  featureTags: FeatureKey[];
  baseline?: boolean;
  dependencies: string[];
  /** Components incompatible with this definition on the same platform */
  incompatibleWith?: string[];
  tokenRefs: string[];
  states: string[];
  properties: PropertyOption[];
  adapters: {
    web?: string;
    ios?: string;
    android?: string;
  };
  anatomy: string[];
  usageDo: string[];
  usageDont: string[];
  keyboardBehavior: string[];
  testCases: string[];
  codeTemplate: {
    html: string;
    react: string;
  };
  icon: string;
}

export type InclusionReasonType =
  | 'baseline'
  | 'feature'
  | 'dependency'
  | 'manual-include'
  | 'foundation';

export interface ResolvedComponentEntry {
  componentId: string;
  name: string;
  category: LibraryCategory;
  group: string;
  platforms: Platform[];
  adapters: string[];
  reasons: { type: InclusionReasonType; detail: string }[];
  requiredBy: string[];
  dependencies: string[];
}

export interface ExcludedComponentEntry {
  componentId: string;
  name: string;
  category: LibraryCategory;
  reason: string;
}

export interface ManifestConflict {
  id: string;
  severity: 'error' | 'warning';
  title: string;
  detail: string;
  componentId?: string;
  suggestedAction: string;
  actionType?: 'include-dependency' | 'remove-feature' | 'review-unknown';
}

export interface ScopeManifest {
  registryVersion: string;
  generatedAt: string;
  productType: ProductType;
  platforms: Platform[];
  mobileOS: MobileOS | null;
  webViewports: ViewportRange[];
  features: FeatureKey[];
  unknownFeatures: string[];
  included: ResolvedComponentEntry[];
  excluded: ExcludedComponentEntry[];
  conflicts: ManifestConflict[];
  dependencyGraph: Record<string, string[]>;
  resolvedTokenIds: string[];
  countsByPlatform: {
    shared: number;
    webOnly: number;
    mobileOnly: number;
    iosSpecific: number;
    androidSpecific: number;
    total: number;
    excluded: number;
  };
  deterministicHash: string;
}

export type ScaleStep =
  | '50'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900'
  | '950';

export type ColorScale = Record<ScaleStep, string>;

export interface SemanticTokenSet {
  'color/bg/page': string;
  'color/bg/surface': string;
  'color/bg/raised': string;
  'color/bg/subtle': string;
  'color/text/primary': string;
  'color/text/secondary': string;
  'color/text/muted': string;
  'color/text/inverse': string;
  'color/border/subtle': string;
  'color/border/control': string;
  'color/action/primary': string;
  'color/action/primary/hover': string;
  'color/action/primary/text': string;
  'color/action/subtle': string;
  'color/action/subtle/text': string;
  'color/action/secondary': string;
  'color/action/secondary/text': string;
  'color/focus/ring': string;
  'color/link': string;
  'color/status/success/bg': string;
  'color/status/success/text': string;
  'color/status/success/border': string;
  'color/status/warning/bg': string;
  'color/status/warning/text': string;
  'color/status/warning/border': string;
  'color/status/error/bg': string;
  'color/status/error/text': string;
  'color/status/error/border': string;
  'color/status/info/bg': string;
  'color/status/info/text': string;
  'color/status/info/border': string;
  'color/overlay/scrim': string;
}

export interface ContrastCheck {
  id: string;
  label: string;
  foregroundToken: string;
  backgroundToken: string;
  foregroundHex: string;
  backgroundHex: string;
  ratio: number;
  required: number;
  level: 'AA Normal' | 'AA Large / UI';
  passed: boolean;
  theme: ThemeMode;
}

export interface TokenBundle {
  primitives: {
    primary: ColorScale;
    secondary: ColorScale;
    neutral: ColorScale;
    success: ColorScale;
    warning: ColorScale;
    error: ColorScale;
    info: ColorScale;
    dataViz: string[];
    space: Record<string, number>;
    radius: Record<string, number>;
    border: Record<string, number>;
    motion: { fast: number; normal: number; slow: number; easingStandard: string; easingEnter: string; easingExit: string };
  };
  semantic: {
    light: SemanticTokenSet;
    dark: SemanticTokenSet;
    'high-contrast': SemanticTokenSet;
  };
  semanticAliases: Record<'light' | 'dark' | 'high-contrast', Record<string, string>>;
  componentTokens: Record<string, string>;
  contrastReport: {
    light: ContrastCheck[];
    dark: ContrastCheck[];
    'high-contrast': ContrastCheck[];
  };
  meta: {
    lockedPrimaryStep: ScaleStep;
    lockedSecondaryStep: ScaleStep;
    primaryWarning?: string;
    isNeutralBrand: boolean;
    suggestedAccentHex?: string;
    passRate: number;
  };
}

export interface QualityChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface ProjectVersion {
  id: string;
  versionNumber: string;
  revision: number;
  createdAt: string;
  note: string;
  status: 'approved' | 'draft';
  brief: ProjectBrief;
  brand: BrandConfig;
  manifest: ScopeManifest;
  componentCount: number;
  tokenCount: number;
  passRate: number;
}

export interface Project {
  id: string;
  owner: string;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  archived: boolean;
  hasUnsavedDraft: boolean;
  brief: ProjectBrief;
  brand: BrandConfig;
  manifest: ScopeManifest;
  versions: ProjectVersion[];
  activeVersionId: string;
  qualityReviews: Record<string, QualityChecklistItem[]>;
  reviewStatus?: 'in-review' | 'approved' | 'changes-requested';
  reviewComments?: ReviewComment[];
}

export interface GenerationStage {
  id: 'foundations' | 'tokens' | 'components' | 'variants' | 'documentation' | 'qa';
  label: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  detail: string;
}

export interface AcceptanceTestResult {
  id: string;
  category: string;
  name: string;
  execution: 'automated' | 'manual';
  status: 'pass' | 'fail' | 'pending';
  evidence: string;
}
