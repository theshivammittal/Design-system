import { hexToOklch } from './colorEngine';
import type { CustomFontAsset } from '../types/system';

export interface ExtractedPaletteResult {
  swatches: { hex: string; weight: number; label: string }[];
  brightnessMood: 'light' | 'dark' | 'balanced';
  suggestedPrimary: string;
  suggestedPreset: 'clean-enterprise' | 'minimal' | 'bold' | 'material';
  imageDataUrl: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/**
 * Extracts dominant brand-relevant HEX swatches from an uploaded logo or UI screenshot
 * using real HTML5 Canvas pixel sampling and quantized hue/bucket clustering.
 */
export function extractPaletteFromImage(file: File): Promise<ExtractedPaletteResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        // Resize safely for fast analysis + tiny localStorage footprint
        const maxDim = 240;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 120) * scale));
        const h = Math.max(1, Math.round((img.height || 120) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        let data: Uint8ClampedArray;
        try {
          data = ctx.getImageData(0, 0, w, h).data;
        } catch {
          reject(new Error('Browser prevented reading pixel data from this image.'));
          return;
        }

        const buckets = new Map<string, { r: number; g: number; b: number; count: number; chromaSum: number }>();
        let lumSum = 0;
        let opaqueCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 140) continue;

          opaqueCount++;
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          lumSum += lum;

          // Quantize to 24-unit grid to cluster similar brand shades cleanly
          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;

          const hex = rgbToHex(r, g, b);
          const { c } = hexToOklch(hex);
          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count += 1;
            existing.chromaSum += c;
          } else {
            buckets.set(key, { r, g, b, count: 1, chromaSum: c });
          }
        }

        if (opaqueCount === 0) {
          reject(new Error('Image appears completely transparent.'));
          return;
        }

        const avgLum = lumSum / opaqueCount;
        const brightnessMood: 'light' | 'dark' | 'balanced' =
          avgLum > 0.72 ? 'light' : avgLum < 0.34 ? 'dark' : 'balanced';

        // Prefer colorful mid-tone buckets for primary suggestion while keeping top neutrals
        const ranked = Array.from(buckets.values())
          .map((bk) => {
            const avgR = bk.r / bk.count;
            const avgG = bk.g / bk.count;
            const avgB = bk.b / bk.count;
            const hex = rgbToHex(avgR, avgG, avgB);
            const avgChroma = bk.chromaSum / bk.count;
            const { l } = hexToOklch(hex);
            // Boost chromatic brand pixels over pure white/black backgrounds
            const brandScore = bk.count * (1 + avgChroma * 14) * (l > 0.12 && l < 0.94 ? 1.5 : 0.4);
            return { hex, count: bk.count, avgChroma, l, brandScore };
          })
          .sort((a, b) => b.brandScore - a.brandScore);

        // Deduplicate closely spaced shades
        const swatches: { hex: string; weight: number; label: string }[] = [];
        for (const item of ranked) {
          if (swatches.length >= 5) break;
          const tooClose = swatches.some((s) => {
            const o1 = hexToOklch(s.hex);
            const o2 = hexToOklch(item.hex);
            return Math.abs(o1.l - o2.l) < 0.08 && Math.abs(o1.h - o2.h) < 22 && Math.abs(o1.c - o2.c) < 0.05;
          });
          if (!tooClose) {
            swatches.push({
              hex: item.hex,
              weight: Math.max(1, Math.round((item.count / opaqueCount) * 100)),
              label:
                swatches.length === 0
                  ? 'Primary candidate'
                  : item.avgChroma > 0.08
                  ? 'Accent candidate'
                  : item.l < 0.35
                  ? 'Dark neutral'
                  : 'Light surface',
            });
          }
        }

        const topChroma = ranked[0]?.avgChroma ?? 0;
        const suggestedPreset: ExtractedPaletteResult['suggestedPreset'] =
          topChroma > 0.16 ? 'bold' : topChroma > 0.08 ? 'material' : brightnessMood === 'light' ? 'minimal' : 'clean-enterprise';

        const logoDataUrl = canvas.toDataURL('image/png');

        resolve({
          swatches,
          brightnessMood,
          suggestedPrimary: swatches[0]?.hex ?? '#2563EB',
          suggestedPreset,
          imageDataUrl: logoDataUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/** Loads a user-uploaded font file (WOFF2/WOFF/TTF/OTF) live via browser FontFace API */
export async function registerCustomFont(asset: CustomFontAsset): Promise<void> {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  const familyName = asset.name.replace(/['"]/g, '');
  const existing = Array.from(document.fonts).find((f) => f.family === familyName);
  if (existing) return;
  const face = new FontFace(familyName, `url(${asset.dataUrl})`);
  const loaded = await face.load();
  document.fonts.add(loaded);
}

export function fileToCustomFont(file: File, licenseConfirmed: boolean): Promise<CustomFontAsset> {
  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['woff2', 'woff', 'ttf', 'otf'].includes(ext)) {
      reject(new Error('Supported font formats: WOFF2, WOFF, TTF, OTF.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read font file.'));
    reader.onload = () => {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Custom Font';
      resolve({
        name: baseName,
        format: ext,
        dataUrl: String(reader.result),
        licenseConfirmed,
      });
    };
    reader.readAsDataURL(file);
  });
}
