import type {
  BrandConfig,
  ColorScale,
  ContrastCheck,
  CornerStyle,
  DensityMode,
  ScaleStep,
  SemanticTokenSet,
  ThemeMode,
  TokenBundle,
} from '../types/system';

export const SCALE_STEPS: ScaleStep[] = [
  '50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950',
];

const LIGHTNESS_TARGETS: Record<ScaleStep, number> = {
  '50': 0.975,
  '100': 0.945,
  '200': 0.895,
  '300': 0.825,
  '400': 0.73,
  '500': 0.63,
  '600': 0.55,
  '700': 0.48,
  '800': 0.41,
  '900': 0.34,
  '950': 0.25,
};

const NEUTRAL_LIGHTNESS_TARGETS: Record<ScaleStep, number> = {
  '50': 0.975,
  '100': 0.945,
  '200': 0.895,
  '300': 0.825,
  '400': 0.73,
  '500': 0.63,
  '600': 0.53,
  '700': 0.43,
  '800': 0.32,
  '900': 0.24,
  '950': 0.18,
};

export const PHASE1_TEST_COLORS = [
  '#2563EB',
  '#F25C42',
  '#FFD600',
  '#00E676',
  '#7C3AED',
  '#E11D48',
  '#000000',
  '#FFFFFF',
  '#808080',
  '#0F172A',
];

export const CURATED_FONTS = [
  { name: 'DM Sans', stack: "'DM Sans', system-ui, -apple-system, sans-serif", note: 'Default system typeface' },
  { name: 'Plus Jakarta Sans', stack: "'Plus Jakarta Sans', system-ui, sans-serif", note: 'Geometric & modern' },
  { name: 'Manrope', stack: "'Manrope', system-ui, sans-serif", note: 'Crisp enterprise clarity' },
  { name: 'Outfit', stack: "'Outfit', system-ui, sans-serif", note: 'Expressive display sans' },
  { name: 'Poppins', stack: "'Poppins', system-ui, sans-serif", note: 'Friendly rounded geometry' },
  { name: 'Roboto', stack: "'Roboto', system-ui, sans-serif", note: 'Android / Material native' },
];

export function normalizeHex(hex: string): string | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeHex(hex) ?? '#2563EB';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055;
}

// OKLab / OKLCH conversion matrices (Björn Ottosson)
export function hexToOklch(hex: string): { l: number; c: number; h: number } {
  const [sr, sg, sb] = hexToRgb(hex);
  const r = srgbToLinear(sr);
  const g = srgbToLinear(sg);
  const b = srgbToLinear(sb);

  const l_ = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m_ = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s_ = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const lRoot = Math.cbrt(l_);
  const mRoot = Math.cbrt(m_);
  const sRoot = Math.cbrt(s_);

  const L = 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot;
  const a = 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot;
  const bLab = 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot;

  const C = Math.sqrt(a * a + bLab * bLab);
  let H = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: Number.isNaN(H) ? 0 : H };
}

function oklchToLinearRgb(l: number, c: number, h: number): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const r = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bl = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;
  return [r, g, bl];
}

function inSrgbGamut(r: number, g: number, b: number): boolean {
  const eps = 0.0005;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

export function oklchToHex(l: number, c: number, h: number): string {
  const clampedL = Math.max(0, Math.min(1, l));
  let high = Math.max(0, c);
  let low = 0;
  let rgb = oklchToLinearRgb(clampedL, high, h);

  if (!inSrgbGamut(rgb[0], rgb[1], rgb[2])) {
    for (let i = 0; i < 14; i++) {
      const mid = (low + high) / 2;
      const test = oklchToLinearRgb(clampedL, mid, h);
      if (inSrgbGamut(test[0], test[1], test[2])) {
        low = mid;
        rgb = test;
      } else {
        high = mid;
      }
    }
    rgb = oklchToLinearRgb(clampedL, low, h);
  }

  return rgbToHex(linearToSrgb(rgb[0]), linearToSrgb(rgb[1]), linearToSrgb(rgb[2]));
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}

export function pickOnColor(bgHex: string, darkCandidate = '#111113', lightCandidate = '#FFFFFF'): string {
  return contrastRatio(bgHex, lightCandidate) >= contrastRatio(bgHex, darkCandidate)
    ? lightCandidate
    : darkCandidate;
}

function buildScaleFromOklch(
  hue: number,
  baseChroma: number,
  targets: Record<ScaleStep, number>,
  lockHex?: string
): { scale: ColorScale; lockedStep: ScaleStep } {
  const result = {} as ColorScale;
  const maxC = Math.max(0, baseChroma);

  for (const step of SCALE_STEPS) {
    const l = targets[step];
    // Taper chroma cleanly at light & dark extremes
    const distFromMid = Math.abs(l - 0.58) / 0.58;
    const taper = Math.max(0.18, 1 - Math.pow(distFromMid, 1.55) * 0.78);
    result[step] = oklchToHex(l, maxC * taper, hue);
  }

  let lockedStep: ScaleStep = '500';
  if (lockHex) {
    const norm = normalizeHex(lockHex);
    if (norm) {
      const { l } = hexToOklch(norm);
      let bestDist = Infinity;
      for (const step of SCALE_STEPS) {
        const d = Math.abs(targets[step] - l);
        if (d < bestDist) {
          bestDist = d;
          lockedStep = step;
        }
      }
      result[lockedStep] = norm;
    }
  }

  return { scale: result, lockedStep };
}

function findPassingStep(
  scale: ColorScale,
  surfaceHex: string,
  minContrast: number,
  preferDarker: boolean
): ScaleStep {
  const ordered = preferDarker ? [...SCALE_STEPS].reverse() : [...SCALE_STEPS];
  // Start closer to middle for balanced hue saturation
  const candidates = preferDarker
    ? (['600', '700', '800', '900', '950', '500', '400', '300', '200', '100', '50'] as ScaleStep[])
    : (['400', '300', '200', '100', '50', '500', '600', '700', '800', '900', '950'] as ScaleStep[]);

  for (const step of candidates) {
    if (contrastRatio(scale[step], surfaceHex) >= minContrast) {
      return step;
    }
  }
  return ordered[0];
}

function findPassingTextStep(scale: ColorScale, surfaceHex: string, minContrast: number, preferDarker: boolean): ScaleStep {
  const candidates = preferDarker
    ? (['600', '700', '800', '900', '950'] as ScaleStep[])
    : (['300', '200', '100', '50', '400'] as ScaleStep[]);
  for (const step of candidates) {
    if (contrastRatio(scale[step], surfaceHex) >= minContrast) {
      return step;
    }
  }
  return preferDarker ? '950' : '50';
}

function buildActionColors(
  scale: ColorScale,
  lockedStep: ScaleStep,
  surfaceHex: string,
  darkText: string,
  isDarkTheme: boolean
): { bg: string; hover: string; fg: string; step: ScaleStep; hoverStep: ScaleStep } {
  const brandHex = scale[lockedStep];
  const onBrand = pickOnColor(brandHex, darkText, '#FFFFFF');
  const brandOnRatio = contrastRatio(brandHex, onBrand);
  const brandVsSurface = contrastRatio(brandHex, surfaceHex);

  // Use exact brand step if legible with on-color and clearly visible against surface
  if (!isDarkTheme && brandOnRatio >= 4.5 && brandVsSurface >= 1.5) {
    const idx = SCALE_STEPS.indexOf(lockedStep);
    const hoverStep = SCALE_STEPS[Math.min(SCALE_STEPS.length - 1, idx + 1)] ?? lockedStep;
    const hoverHex = contrastRatio(scale[hoverStep], onBrand) >= 4.5 ? scale[hoverStep] : scale[Math.max(0, idx - 1) as unknown as ScaleStep] ?? brandHex;
    return { bg: brandHex, hover: hoverHex, fg: onBrand, step: lockedStep, hoverStep };
  }

  // Otherwise pick the highest-contrast balanced step
  const preferredOrder: ScaleStep[] = isDarkTheme
    ? ['400', '300', '200', '500', '100', '600', '50']
    : ['600', '700', '800', '500', '900', '950', '400', '300'];

  for (const step of preferredOrder) {
    const hex = scale[step];
    const fg = pickOnColor(hex, darkText, '#FFFFFF');
    if (contrastRatio(hex, fg) >= 4.5 && contrastRatio(hex, surfaceHex) >= 2.2) {
      const idx = SCALE_STEPS.indexOf(step);
      const hoverStep = isDarkTheme
        ? SCALE_STEPS[Math.max(0, idx - 1)]
        : SCALE_STEPS[Math.min(SCALE_STEPS.length - 1, idx + 1)];
      return { bg: hex, hover: scale[hoverStep], fg, step, hoverStep };
    }
  }

  const fallbackStep: ScaleStep = isDarkTheme ? '200' : '900';
  return {
    bg: scale[fallbackStep],
    hover: scale[isDarkTheme ? '100' : '800'],
    fg: pickOnColor(scale[fallbackStep], darkText, '#FFFFFF'),
    step: fallbackStep,
    hoverStep: isDarkTheme ? '100' : '800',
  };
}

export function getRadiusMap(style: CornerStyle): Record<string, number> {
  const presets: Record<CornerStyle, Record<string, number>> = {
    none: { none: 0, xs: 0, sm: 0, md: 0, lg: 0, xl: 0, full: 9999 },
    sharp: { none: 0, xs: 2, sm: 3, md: 4, lg: 6, xl: 8, full: 9999 },
    soft: { none: 0, xs: 4, sm: 6, md: 8, lg: 12, xl: 16, full: 9999 },
    rounded: { none: 0, xs: 6, sm: 10, md: 14, lg: 18, xl: 24, full: 9999 },
    full: { none: 0, xs: 8, sm: 12, md: 18, lg: 24, xl: 32, full: 9999 },
  };
  return presets[style];
}

export function getDensityMetrics(density: DensityMode) {
  const map = {
    compact: { baseHeight: 36, padX: 12, padY: 6, gap: 8, cardPad: 16 },
    regular: { baseHeight: 40, padX: 16, padY: 8, gap: 12, cardPad: 20 },
    spacious: { baseHeight: 48, padX: 20, padY: 12, gap: 16, cardPad: 24 },
  };
  return map[density];
}

export function generateContrastChecks(
  semantic: SemanticTokenSet,
  theme: ThemeMode
): ContrastCheck[] {
  const pairs: Array<{
    id: string;
    label: string;
    fg: keyof SemanticTokenSet;
    bg: keyof SemanticTokenSet;
    required: number;
    level: 'AA Normal' | 'AA Large / UI';
  }> = [
    { id: 'text-page', label: 'Primary text on page', fg: 'color/text/primary', bg: 'color/bg/page', required: 4.5, level: 'AA Normal' },
    { id: 'text-surface', label: 'Primary text on surface', fg: 'color/text/primary', bg: 'color/bg/surface', required: 4.5, level: 'AA Normal' },
    { id: 'text-sec-surface', label: 'Secondary text on surface', fg: 'color/text/secondary', bg: 'color/bg/surface', required: 4.5, level: 'AA Normal' },
    { id: 'text-muted-surface', label: 'Muted text on surface', fg: 'color/text/muted', bg: 'color/bg/surface', required: 4.5, level: 'AA Normal' },
    { id: 'action-primary', label: 'Primary button label', fg: 'color/action/primary/text', bg: 'color/action/primary', required: 4.5, level: 'AA Normal' },
    { id: 'action-subtle', label: 'Subtle action text', fg: 'color/action/subtle/text', bg: 'color/action/subtle', required: 4.5, level: 'AA Normal' },
    { id: 'link-surface', label: 'Link on surface', fg: 'color/link', bg: 'color/bg/surface', required: 4.5, level: 'AA Normal' },
    { id: 'focus-surface', label: 'Focus ring on surface', fg: 'color/focus/ring', bg: 'color/bg/surface', required: 3, level: 'AA Large / UI' },
    { id: 'border-control', label: 'Control border on surface', fg: 'color/border/control', bg: 'color/bg/surface', required: 3, level: 'AA Large / UI' },
    { id: 'status-success', label: 'Success message text', fg: 'color/status/success/text', bg: 'color/status/success/bg', required: 4.5, level: 'AA Normal' },
    { id: 'status-warning', label: 'Warning message text', fg: 'color/status/warning/text', bg: 'color/status/warning/bg', required: 4.5, level: 'AA Normal' },
    { id: 'status-error', label: 'Error message text', fg: 'color/status/error/text', bg: 'color/status/error/bg', required: 4.5, level: 'AA Normal' },
    { id: 'status-info', label: 'Info message text', fg: 'color/status/info/text', bg: 'color/status/info/bg', required: 4.5, level: 'AA Normal' },
    { id: 'action-surface-vis', label: 'Primary action vs surface', fg: 'color/action/primary', bg: 'color/bg/surface', required: 1.5, level: 'AA Large / UI' },
  ];

  return pairs.map((p) => {
    const fgHex = semantic[p.fg];
    const bgHex = semantic[p.bg];
    const ratio = contrastRatio(fgHex, bgHex);
    return {
      id: `${theme}-${p.id}`,
      label: p.label,
      foregroundToken: p.fg,
      backgroundToken: p.bg,
      foregroundHex: fgHex,
      backgroundHex: bgHex,
      ratio,
      required: p.required,
      level: p.level,
      passed: ratio >= p.required,
      theme,
    };
  });
}

export function generateTokenBundle(brand: BrandConfig): TokenBundle {
  const safePrimary = normalizeHex(brand.primaryHex) ?? '#2563EB';
  const primaryOklch = hexToOklch(safePrimary);
  const isNeutralBrand = primaryOklch.c < 0.03;

  const secondaryHex =
    !brand.secondaryAuto && normalizeHex(brand.secondaryHex)
      ? normalizeHex(brand.secondaryHex)!
      : oklchToHex(
          Math.max(0.38, Math.min(0.68, primaryOklch.l)),
          Math.max(0.11, primaryOklch.c),
          (primaryOklch.h + 30) % 360
        );
  const secondaryOklch = hexToOklch(secondaryHex);

  const primaryRes = buildScaleFromOklch(
    primaryOklch.h,
    Math.max(primaryOklch.c, isNeutralBrand ? 0.012 : 0.08),
    LIGHTNESS_TARGETS,
    safePrimary
  );
  const secondaryRes = buildScaleFromOklch(
    secondaryOklch.h,
    Math.max(secondaryOklch.c, 0.04),
    LIGHTNESS_TARGETS,
    secondaryHex
  );
  const neutralRes = buildScaleFromOklch(
    isNeutralBrand ? 260 : primaryOklch.h,
    Math.min(0.025, Math.max(0, brand.neutralTint)),
    NEUTRAL_LIGHTNESS_TARGETS
  );

  // Status scales per spec section 17 Phase 1B
  const successScale = buildScaleFromOklch(150, 0.16, LIGHTNESS_TARGETS).scale;
  const warningScale = buildScaleFromOklch(75, 0.16, LIGHTNESS_TARGETS).scale;
  const errorScale = buildScaleFromOklch(27, 0.19, LIGHTNESS_TARGETS).scale;
  const infoScale = buildScaleFromOklch(240, 0.16, LIGHTNESS_TARGETS).scale;

  // Color-blind conscious 8-color categorical data viz palette
  const dataViz = [
    oklchToHex(0.55, 0.17, 250), // Blue
    oklchToHex(0.66, 0.17, 55),  // Orange
    oklchToHex(0.62, 0.14, 175), // Teal
    oklchToHex(0.75, 0.15, 92),  // Ochre
    oklchToHex(0.54, 0.16, 305), // Violet
    oklchToHex(0.58, 0.19, 15),  // Crimson
    oklchToHex(0.68, 0.12, 215), // Sky
    oklchToHex(0.45, 0.03, 255), // Slate
  ];

  // Build Light Semantic Tokens
  const lightSurface = '#FFFFFF';
  const lightPage = neutralRes.scale['50'];
  const lightAction = buildActionColors(primaryRes.scale, primaryRes.lockedStep, lightSurface, neutralRes.scale['950'], false);
  const lightLinkStep = findPassingTextStep(primaryRes.scale, lightSurface, 4.5, true);
  const lightFocusStep = findPassingStep(primaryRes.scale, lightSurface, 3.0, true);
  const lightBorderControlStep = findPassingStep(neutralRes.scale, lightSurface, 3.0, true);
  const lightMutedStep = findPassingTextStep(neutralRes.scale, lightSurface, 4.5, true);
  const lightSubtleTextStep = findPassingTextStep(primaryRes.scale, primaryRes.scale['100'], 4.5, true);

  const lightSemantic: SemanticTokenSet = {
    'color/bg/page': lightPage,
    'color/bg/surface': lightSurface,
    'color/bg/raised': '#FFFFFF',
    'color/bg/subtle': neutralRes.scale['100'],
    'color/text/primary': neutralRes.scale['950'],
    'color/text/secondary': neutralRes.scale['700'],
    'color/text/muted': neutralRes.scale[lightMutedStep],
    'color/text/inverse': '#FFFFFF',
    'color/border/subtle': neutralRes.scale['200'],
    'color/border/control': neutralRes.scale[lightBorderControlStep],
    'color/action/primary': lightAction.bg,
    'color/action/primary/hover': lightAction.hover,
    'color/action/primary/text': lightAction.fg,
    'color/action/subtle': primaryRes.scale['100'],
    'color/action/subtle/text': primaryRes.scale[lightSubtleTextStep],
    'color/action/secondary': neutralRes.scale['100'],
    'color/action/secondary/text': neutralRes.scale['900'],
    'color/focus/ring': primaryRes.scale[lightFocusStep],
    'color/link': primaryRes.scale[lightLinkStep],
    'color/status/success/bg': successScale['50'],
    'color/status/success/text': successScale[findPassingTextStep(successScale, successScale['50'], 4.5, true)],
    'color/status/success/border': successScale['300'],
    'color/status/warning/bg': warningScale['50'],
    'color/status/warning/text': warningScale[findPassingTextStep(warningScale, warningScale['50'], 4.5, true)],
    'color/status/warning/border': warningScale['300'],
    'color/status/error/bg': errorScale['50'],
    'color/status/error/text': errorScale[findPassingTextStep(errorScale, errorScale['50'], 4.5, true)],
    'color/status/error/border': errorScale['300'],
    'color/status/info/bg': infoScale['50'],
    'color/status/info/text': infoScale[findPassingTextStep(infoScale, infoScale['50'], 4.5, true)],
    'color/status/info/border': infoScale['300'],
    'color/overlay/scrim': 'rgba(15, 15, 18, 0.48)',
  };

  // Build Dark Semantic Tokens
  const darkPage = '#0F1013';
  const darkSurface = neutralRes.scale['950'];
  const darkRaised = neutralRes.scale['900'];
  const darkAction = buildActionColors(primaryRes.scale, primaryRes.lockedStep, darkSurface, neutralRes.scale['950'], true);
  const darkLinkStep = findPassingTextStep(primaryRes.scale, darkSurface, 4.5, false);
  const darkFocusStep = findPassingStep(primaryRes.scale, darkSurface, 3.0, false);
  const darkBorderControlStep = findPassingStep(neutralRes.scale, darkSurface, 3.0, false);
  const darkMutedStep = findPassingTextStep(neutralRes.scale, darkSurface, 4.5, false);
  const darkSubtleTextStep = findPassingTextStep(primaryRes.scale, primaryRes.scale['900'], 4.5, false);

  const darkSemantic: SemanticTokenSet = {
    'color/bg/page': darkPage,
    'color/bg/surface': darkSurface,
    'color/bg/raised': darkRaised,
    'color/bg/subtle': neutralRes.scale['900'],
    'color/text/primary': neutralRes.scale['50'],
    'color/text/secondary': neutralRes.scale['200'],
    'color/text/muted': neutralRes.scale[darkMutedStep],
    'color/text/inverse': neutralRes.scale['950'],
    'color/border/subtle': neutralRes.scale['800'],
    'color/border/control': neutralRes.scale[darkBorderControlStep],
    'color/action/primary': darkAction.bg,
    'color/action/primary/hover': darkAction.hover,
    'color/action/primary/text': darkAction.fg,
    'color/action/subtle': primaryRes.scale['900'],
    'color/action/subtle/text': primaryRes.scale[darkSubtleTextStep],
    'color/action/secondary': neutralRes.scale['800'],
    'color/action/secondary/text': neutralRes.scale['50'],
    'color/focus/ring': primaryRes.scale[darkFocusStep],
    'color/link': primaryRes.scale[darkLinkStep],
    'color/status/success/bg': successScale['950'],
    'color/status/success/text': successScale[findPassingTextStep(successScale, successScale['950'], 4.5, false)],
    'color/status/success/border': successScale['700'],
    'color/status/warning/bg': warningScale['950'],
    'color/status/warning/text': warningScale[findPassingTextStep(warningScale, warningScale['950'], 4.5, false)],
    'color/status/warning/border': warningScale['700'],
    'color/status/error/bg': errorScale['950'],
    'color/status/error/text': errorScale[findPassingTextStep(errorScale, errorScale['950'], 4.5, false)],
    'color/status/error/border': errorScale['700'],
    'color/status/info/bg': infoScale['950'],
    'color/status/info/text': infoScale[findPassingTextStep(infoScale, infoScale['950'], 4.5, false)],
    'color/status/info/border': infoScale['700'],
    'color/overlay/scrim': 'rgba(0, 0, 0, 0.72)',
  };

  // High Contrast mode
  const hcSemantic: SemanticTokenSet = {
    ...lightSemantic,
    'color/bg/page': '#FFFFFF',
    'color/bg/surface': '#FFFFFF',
    'color/bg/raised': '#FFFFFF',
    'color/bg/subtle': '#F0F0F0',
    'color/text/primary': '#000000',
    'color/text/secondary': '#141414',
    'color/text/muted': '#2B2B2B',
    'color/border/subtle': '#595959',
    'color/border/control': '#000000',
    'color/action/primary': '#000000',
    'color/action/primary/hover': '#262626',
    'color/action/primary/text': '#FFFFFF',
    'color/focus/ring': '#0000CC',
    'color/link': '#0000CC',
  };

  const space = {
    '0': 0, '0.5': 2, '1': 4, '2': 8, '3': 12, '4': 16, '5': 20, '6': 24, '8': 32, '10': 40, '12': 48, '16': 64, '20': 80,
  };
  const radius = getRadiusMap(brand.cornerStyle);
  const border = { thin: 1, medium: 2, thick: 4 };
  const motion = {
    fast: 100,
    normal: 200,
    slow: 300,
    easingStandard: 'cubic-bezier(0.2, 0, 0, 1)',
    easingEnter: 'cubic-bezier(0.16, 1, 0.3, 1)',
    easingExit: 'cubic-bezier(0.4, 0, 1, 1)',
  };

  const semanticAliases = {
    light: {
      'color/bg/page': 'neutral.50',
      'color/bg/surface': 'white',
      'color/text/primary': 'neutral.950',
      'color/text/secondary': 'neutral.700',
      'color/text/muted': `neutral.${lightMutedStep}`,
      'color/border/subtle': 'neutral.200',
      'color/border/control': `neutral.${lightBorderControlStep}`,
      'color/action/primary': `primary.${lightAction.step}`,
      'color/action/primary/hover': `primary.${lightAction.hoverStep}`,
      'color/action/subtle': 'primary.100',
      'color/action/subtle/text': `primary.${lightSubtleTextStep}`,
      'color/focus/ring': `primary.${lightFocusStep}`,
      'color/link': `primary.${lightLinkStep}`,
    },
    dark: {
      'color/bg/page': 'neutral.950',
      'color/bg/surface': 'neutral.950',
      'color/text/primary': 'neutral.50',
      'color/text/secondary': 'neutral.200',
      'color/text/muted': `neutral.${darkMutedStep}`,
      'color/border/subtle': 'neutral.800',
      'color/border/control': `neutral.${darkBorderControlStep}`,
      'color/action/primary': `primary.${darkAction.step}`,
      'color/action/primary/hover': `primary.${darkAction.hoverStep}`,
      'color/action/subtle': 'primary.900',
      'color/action/subtle/text': `primary.${darkSubtleTextStep}`,
      'color/focus/ring': `primary.${darkFocusStep}`,
      'color/link': `primary.${darkLinkStep}`,
    },
    'high-contrast': {
      'color/bg/page': 'white',
      'color/text/primary': 'black',
      'color/border/control': 'black',
      'color/action/primary': 'black',
      'color/focus/ring': 'hc.focus',
      'color/link': 'hc.link',
    },
  };

  const densityM = getDensityMetrics(brand.density);
  const componentTokens: Record<string, string> = {
    'button/height/md': `${densityM.baseHeight}px`,
    'button/radius': `${radius.md}px`,
    'button/bg/primary': 'color/action/primary',
    'button/text/primary': 'color/action/primary/text',
    'input/height/md': `${densityM.baseHeight}px`,
    'input/radius': `${radius.md}px`,
    'input/border': 'color/border/control',
    'card/radius': `${radius.lg}px`,
    'card/padding': `${densityM.cardPad}px`,
    'card/bg': 'color/bg/surface',
    'card/border': 'color/border/subtle',
    'dialog/radius': `${radius.xl}px`,
    'focus/ring/width': '2px',
    'focus/ring/color': 'color/focus/ring',
  };

  const lightChecks = generateContrastChecks(lightSemantic, 'light');
  const darkChecks = generateContrastChecks(darkSemantic, 'dark');
  const hcChecks = generateContrastChecks(hcSemantic, 'high-contrast');
  const allActiveChecks = [...lightChecks, ...darkChecks];
  const passedCount = allActiveChecks.filter((c) => c.passed).length;
  const passRate = Math.round((passedCount / allActiveChecks.length) * 100);

  let primaryWarning: string | undefined;
  if (relativeLuminance(safePrimary) > 0.72) {
    primaryWarning = 'Light brand color detected — dark foreground text and subtle borders are automatically applied for WCAG AA contrast.';
  } else if (isNeutralBrand) {
    primaryWarning = 'Neutral brand color detected — consider pairing with an optional accent hue (#2563EB) for links and focus states.';
  }

  return {
    primitives: {
      primary: primaryRes.scale,
      secondary: secondaryRes.scale,
      neutral: neutralRes.scale,
      success: successScale,
      warning: warningScale,
      error: errorScale,
      info: infoScale,
      dataViz,
      space,
      radius,
      border,
      motion,
    },
    semantic: {
      light: lightSemantic,
      dark: darkSemantic,
      'high-contrast': hcSemantic,
    },
    semanticAliases,
    componentTokens,
    contrastReport: {
      light: lightChecks,
      dark: darkChecks,
      'high-contrast': hcChecks,
    },
    meta: {
      lockedPrimaryStep: primaryRes.lockedStep,
      lockedSecondaryStep: secondaryRes.lockedStep,
      primaryWarning,
      isNeutralBrand,
      suggestedAccentHex: isNeutralBrand ? '#2563EB' : undefined,
      passRate,
    },
  };
}

/** Converts a project's token bundle into scoped CSS custom properties for live specimen previews */
export function tokenBundleToCssVars(
  bundle: TokenBundle,
  brand: BrandConfig,
  theme: ThemeMode
): Record<string, string> {
  const s = bundle.semantic[theme];
  const r = bundle.primitives.radius;
  const d = getDensityMetrics(brand.density);
  const headingObj = CURATED_FONTS.find((f) => f.name === brand.headingFont);
  const bodyObj = CURATED_FONTS.find((f) => f.name === brand.bodyFont);

  // Visual style preset modifiers
  const isGlass = brand.stylePreset === 'liquid-glass';
  const isBold = brand.stylePreset === 'bold';
  const isMinimal = brand.stylePreset === 'minimal';
  const isMaterial = brand.stylePreset === 'material';

  return {
    '--ds-bg-page': s['color/bg/page'],
    '--ds-bg-surface': isGlass
      ? theme === 'dark'
        ? 'rgba(24, 24, 28, 0.72)'
        : 'rgba(255, 255, 255, 0.78)'
      : s['color/bg/surface'],
    '--ds-bg-raised': s['color/bg/raised'],
    '--ds-bg-subtle': s['color/bg/subtle'],
    '--ds-text-primary': s['color/text/primary'],
    '--ds-text-secondary': s['color/text/secondary'],
    '--ds-text-muted': s['color/text/muted'],
    '--ds-text-inverse': s['color/text/inverse'],
    '--ds-border-subtle': s['color/border/subtle'],
    '--ds-border-control': s['color/border/control'],
    '--ds-action-primary': s['color/action/primary'],
    '--ds-action-hover': s['color/action/primary/hover'],
    '--ds-action-fg': s['color/action/primary/text'],
    '--ds-action-subtle': s['color/action/subtle'],
    '--ds-action-subtle-text': s['color/action/subtle/text'],
    '--ds-action-secondary': s['color/action/secondary'],
    '--ds-action-secondary-text': s['color/action/secondary/text'],
    '--ds-focus-ring': s['color/focus/ring'],
    '--ds-link': s['color/link'],
    '--ds-success-bg': s['color/status/success/bg'],
    '--ds-success-text': s['color/status/success/text'],
    '--ds-success-border': s['color/status/success/border'],
    '--ds-warning-bg': s['color/status/warning/bg'],
    '--ds-warning-text': s['color/status/warning/text'],
    '--ds-warning-border': s['color/status/warning/border'],
    '--ds-error-bg': s['color/status/error/bg'],
    '--ds-error-text': s['color/status/error/text'],
    '--ds-error-border': s['color/status/error/border'],
    '--ds-info-bg': s['color/status/info/bg'],
    '--ds-info-text': s['color/status/info/text'],
    '--ds-info-border': s['color/status/info/border'],
    '--ds-font-heading': headingObj?.stack ?? `'${brand.headingFont}', system-ui, sans-serif`,
    '--ds-font-body': bodyObj?.stack ?? `'${brand.bodyFont}', system-ui, sans-serif`,
    '--ds-radius-xs': `${r.xs}px`,
    '--ds-radius-sm': `${r.sm}px`,
    '--ds-radius-md': `${isMaterial ? Math.max(r.md, 10) : r.md}px`,
    '--ds-radius-lg': `${isMaterial ? Math.max(r.lg, 16) : r.lg}px`,
    '--ds-radius-xl': `${r.xl}px`,
    '--ds-radius-btn': `${isMaterial || brand.cornerStyle === 'full' ? 9999 : r.md}px`,
    '--ds-control-h': `${d.baseHeight}px`,
    '--ds-card-pad': `${isMinimal ? d.cardPad + 8 : d.cardPad}px`,
    '--ds-border-w': isBold ? '2px' : '1px',
    '--ds-elevation': isMinimal
      ? 'none'
      : isGlass
      ? '0 8px 32px rgba(0, 0, 0, 0.12)'
      : isMaterial
      ? '0 2px 10px rgba(0, 0, 0, 0.1)'
      : '0 1px 2px rgba(0, 0, 0, 0.05)',
    '--ds-backdrop': isGlass ? 'blur(14px)' : 'none',
    '--ds-motion-fast': `${bundle.primitives.motion.fast}ms`,
    '--ds-motion-normal': `${bundle.primitives.motion.normal}ms`,
    '--ds-motion-slow': `${bundle.primitives.motion.slow}ms`,
  };
}
