/**
 * Shared 2x PNG export & clipboard utility for Design OS previews.
 * Exports ONLY the target preview element (excluding elements with
 * data-export-ignore="true"), resolving computed styles so CSS custom
 * properties and theme modes are faithfully preserved.
 */

export interface PngExportOptions {
  /** Output pixel scale multiplier. Defaults to 2x. */
  scale?: number;
  /** 'transparent' leaves background alpha untouched; 'surface' fills computed/explicit background. */
  background?: 'surface' | 'transparent' | string;
  /** Padding around the captured element in CSS px. */
  padding?: number;
}

export interface PngExportResult {
  ok: boolean;
  filename: string;
  width?: number;
  height?: number;
  error?: string;
  blob?: Blob;
}

function slugifySegment(value: string | undefined | null): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildPngFilename(parts: {
  component: string;
  variant?: string;
  state?: string;
  theme?: string;
}): string {
  const segments = [
    slugifySegment(parts.component) || 'preview',
    slugifySegment(parts.variant),
    slugifySegment(parts.state),
    slugifySegment(parts.theme),
  ].filter(Boolean);
  return `${segments.join('-')}.png`;
}

const STYLE_PROPS_TO_INLINE: string[] = [
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'z-index',
  'box-sizing',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'flex',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-items',
  'align-self',
  'align-content',
  'justify-content',
  'justify-items',
  'justify-self',
  'gap',
  'row-gap',
  'column-gap',
  'grid-template-columns',
  'grid-template-rows',
  'grid-column',
  'grid-row',
  'overflow',
  'overflow-x',
  'overflow-y',
  'color',
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'box-shadow',
  'opacity',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-variant-numeric',
  'font-variation-settings',
  'font-feature-settings',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration',
  'text-decoration-line',
  'text-decoration-color',
  'text-transform',
  'white-space',
  'word-break',
  'vertical-align',
  'list-style-type',
  'transform',
  'transform-origin',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'accent-color',
  'appearance',
  'outline',
];

function copyComputedStylesRecursive(source: Element, clone: Element) {
  if (!(source instanceof HTMLElement || source instanceof SVGElement)) return;
  if (!(clone instanceof HTMLElement || clone instanceof SVGElement)) return;

  const cs = window.getComputedStyle(source);
  for (const prop of STYLE_PROPS_TO_INLINE) {
    const val = cs.getPropertyValue(prop);
    if (val) {
      clone.style.setProperty(prop, val);
    }
  }

  // Ensure crisp form field values render inside foreignObject
  if (source instanceof HTMLInputElement && clone instanceof HTMLInputElement) {
    if (source.type === 'checkbox' || source.type === 'radio') {
      if (source.checked) clone.setAttribute('checked', 'checked');
      else clone.removeAttribute('checked');
    } else {
      clone.setAttribute('value', source.value);
    }
  } else if (source instanceof HTMLTextAreaElement && clone instanceof HTMLTextAreaElement) {
    clone.textContent = source.value;
  } else if (source instanceof HTMLSelectElement && clone instanceof HTMLSelectElement) {
    const selectedIdx = source.selectedIndex;
    Array.from(clone.options).forEach((opt, i) => {
      if (i === selectedIdx) opt.setAttribute('selected', 'selected');
      else opt.removeAttribute('selected');
    });
  }

  const sourceChildren = Array.from(source.children);
  const cloneChildren = Array.from(clone.children);
  for (let i = 0; i < sourceChildren.length; i++) {
    const sc = sourceChildren[i];
    if (sc.getAttribute('data-export-ignore') === 'true') {
      continue;
    }
    const cc = cloneChildren[i];
    if (cc) {
      copyComputedStylesRecursive(sc, cc);
    }
  }
}

function stripIgnoredNodes(node: Element) {
  const ignored = Array.from(node.querySelectorAll('[data-export-ignore="true"]'));
  for (const el of ignored) {
    el.remove();
  }
}

async function waitForAssets(element: HTMLElement): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 1500);
        })
    )
  );
}

function findEffectiveBackground(el: HTMLElement): string {
  let curr: HTMLElement | null = el;
  while (curr) {
    const bg = window.getComputedStyle(curr).backgroundColor;
    if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
      return bg;
    }
    curr = curr.parentElement;
  }
  return document.documentElement.classList.contains('dark') ? '#1C1C1E' : '#FFFFFF';
}

export async function renderElementToPngBlob(
  element: HTMLElement,
  options: PngExportOptions = {}
): Promise<{ blob: Blob; width: number; height: number }> {
  const scale = options.scale ?? 2;
  const padding = options.padding ?? 0;

  await waitForAssets(element);

  const rect = element.getBoundingClientRect();
  const isHtml = element instanceof HTMLElement;
  const baseWidth = Math.max(
    isHtml && element.offsetWidth > 0 ? element.offsetWidth : Math.ceil(rect.width),
    element.scrollWidth,
    1
  );
  const baseHeight = Math.max(
    isHtml && element.offsetHeight > 0 ? element.offsetHeight : Math.ceil(rect.height),
    element.scrollHeight,
    1
  );
  const totalWidth = baseWidth + padding * 2;
  const totalHeight = baseHeight + padding * 2;

  // Clone element first, inline styles from matching non-ignored source nodes, then strip ignored nodes
  const clone = element.cloneNode(true) as HTMLElement;

  // Walk matching elements before removing ignored nodes so indices match 1:1
  const inlineWithMatching = (src: Element, dst: Element) => {
    if (src instanceof HTMLElement || src instanceof SVGElement) {
      if (dst instanceof HTMLElement || dst instanceof SVGElement) {
        const cs = window.getComputedStyle(src);
        for (const prop of STYLE_PROPS_TO_INLINE) {
          const val = cs.getPropertyValue(prop);
          if (val) dst.style.setProperty(prop, val);
        }
        if (src instanceof HTMLInputElement && dst instanceof HTMLInputElement) {
          if (src.type === 'checkbox' || src.type === 'radio') {
            if (src.checked) dst.setAttribute('checked', 'checked');
            else dst.removeAttribute('checked');
          } else {
            dst.setAttribute('value', src.value);
          }
        } else if (src instanceof HTMLTextAreaElement && dst instanceof HTMLTextAreaElement) {
          dst.textContent = src.value;
        }
      }
    }
    const scs = Array.from(src.children);
    const dcs = Array.from(dst.children);
    for (let i = 0; i < scs.length; i++) {
      if (scs[i] && dcs[i]) {
        inlineWithMatching(scs[i], dcs[i]);
      }
    }
  };

  inlineWithMatching(element, clone);
  stripIgnoredNodes(clone);

  // Clean outer positioning on root clone
  clone.style.margin = '0';
  clone.style.transform = 'none';
  clone.style.boxSizing = 'border-box';
  clone.style.width = `${baseWidth}px`;
  clone.style.height = 'auto';
  clone.style.minHeight = `${baseHeight}px`;

  if (options.background === 'transparent') {
    clone.style.backgroundColor = 'transparent';
    clone.style.backgroundImage = 'none';
  }

  const serializer = new XMLSerializer();
  const wrapper = document.createElement('div');
  wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.width = `${totalWidth}px`;
  wrapper.style.height = `${totalHeight}px`;
  wrapper.style.padding = `${padding}px`;
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.justifyContent = 'center';
  wrapper.style.fontFamily = window.getComputedStyle(element).fontFamily || "'DM Sans', sans-serif";
  wrapper.style.background =
    options.background === 'transparent'
      ? 'transparent'
      : options.background && options.background !== 'surface'
      ? options.background
      : findEffectiveBackground(element);
  wrapper.appendChild(clone);

  const serialized = serializer.serializeToString(wrapper);
  const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth * scale}" height="${totalHeight * scale}" viewBox="0 0 ${totalWidth} ${totalHeight}">
  <foreignObject x="0" y="0" width="${totalWidth}" height="${totalHeight}">
    ${serialized}
  </foreignObject>
</svg>`;

  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalWidth * scale);
  canvas.height = Math.round(totalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not rasterize preview. External fonts or cross-origin assets may have blocked SVG rendering.'));
    img.src = svgDataUrl;
  });

  if (options.background !== 'transparent') {
    ctx.fillStyle =
      options.background && options.background !== 'surface'
        ? options.background
        : findEffectiveBackground(element);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((b) => {
        if (b && b.size > 0) resolve(b);
        else reject(new Error('Export produced an empty PNG buffer.'));
      }, 'image/png');
    } catch {
      reject(new Error('Canvas export blocked by cross-origin security policy.'));
    }
  });

  return { blob, width: canvas.width, height: canvas.height };
}

export async function downloadElementPng(
  element: HTMLElement | null,
  filename: string,
  options: PngExportOptions = {}
): Promise<PngExportResult> {
  if (!element) {
    return { ok: false, filename, error: 'Preview element is not mounted yet.' };
  }
  try {
    const { blob, width, height } = await renderElementToPngBlob(element, options);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, filename, width, height, blob };
  } catch (err) {
    return {
      ok: false,
      filename,
      error: err instanceof Error ? err.message : 'Failed to generate PNG file.',
    };
  }
}

export async function copyElementPngToClipboard(
  element: HTMLElement | null,
  filename: string,
  options: PngExportOptions = {}
): Promise<PngExportResult> {
  if (!element) {
    return { ok: false, filename, error: 'Preview element is not mounted yet.' };
  }
  if (!window.isSecureContext || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return {
      ok: false,
      filename,
      error: 'Clipboard image copy is unavailable in this browser context. Use Download PNG instead.',
    };
  }
  try {
    const { blob, width, height } = await renderElementToPngBlob(element, options);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return { ok: true, filename, width, height, blob };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Clipboard write permission was denied.';
    return {
      ok: false,
      filename,
      error: `Could not copy PNG to clipboard (${message}). Use Download PNG instead.`,
    };
  }
}

export { copyComputedStylesRecursive };
