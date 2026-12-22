import { jsPDF } from 'jspdf';
import { generateTokenBundle, getDensityMetrics, SCALE_STEPS } from './colorEngine';
import type { ColorScale, Project } from '../types/system';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length !== 6) return [120, 120, 120];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function truncateText(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

/**
 * Generates a real, multi-page A4 vector PDF specification document
 * containing project metadata, OKLCH tonal ramps, typography/spacing specs,
 * scoped component inventory, and WCAG 2.2 AA contrast audit results.
 */
export function buildDesignSystemPdfBlob(project: Project): { blob: Blob; filename: string } {
  const tokens = generateTokenBundle(project.brand);
  const density = getDensityMetrics(project.brand.density);
  const activeVersion = project.versions.find((v) => v.id === project.activeVersionId);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionHeader = (title: string, subtitle?: string) => {
    ensureSpace(16);
    doc.setDrawColor(220, 220, 224);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageW - margin, y);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(24, 24, 27);
    doc.text(title, margin, y);
    y += 5;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 100, 108);
      doc.text(subtitle, margin, y);
      y += 5;
    } else {
      y += 1.5;
    }
  };

  // --- COVER BAND ---
  doc.setFillColor(20, 20, 22);
  doc.rect(0, 0, pageW, 48, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(161, 161, 170);
  doc.text('UNIVERSAL SMART DESIGN SYSTEM  ·  SPECIFICATION DOCUMENT', margin, 14);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text(truncateText(project.brief.name, 42), margin, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(212, 212, 216);
  const metaLine = [
    project.brief.client || 'Internal Project',
    `Version ${activeVersion?.versionNumber ?? '1.0.0'} (Rev ${project.revision})`,
    `Registry v${project.manifest.registryVersion}`,
    `Hash ${project.manifest.deterministicHash}`,
  ].join('   ·   ');
  doc.text(metaLine, margin, 35);

  const scopeLine = `Platforms: ${project.manifest.platforms.join(' + ')}${
    project.manifest.mobileOS ? ` (${project.manifest.mobileOS})` : ''
  }   ·   ${project.manifest.countsByPlatform.total} Approved Components (${project.manifest.countsByPlatform.excluded} Excluded)   ·   AA Contrast Pass: ${tokens.meta.passRate}%`;
  doc.setFontSize(8.2);
  doc.setTextColor(161, 161, 170);
  doc.text(scopeLine, margin, 42);

  y = 58;

  // --- KEY METRICS CARDS ---
  const metrics = [
    { label: 'PRIMARY BRAND', value: project.brand.primaryHex, sub: `Locked at step ${tokens.meta.lockedPrimaryStep}` },
    { label: 'TYPOGRAPHY', value: truncateText(project.brand.headingFont, 15), sub: `Body: ${truncateText(project.brand.bodyFont, 14)}` },
    { label: 'GEOMETRY', value: `${project.brand.cornerStyle} / ${project.brand.density}`, sub: `Base ctrl: ${density.baseHeight}px` },
    { label: 'STYLE PRESET', value: project.brand.stylePreset, sub: `${project.brand.themes.join(', ')}` },
  ];
  const cardGap = 3.5;
  const cardW = (contentW - cardGap * 3) / 4;
  metrics.forEach((m, idx) => {
    const cx = margin + idx * (cardW + cardGap);
    doc.setDrawColor(228, 228, 231);
    doc.setFillColor(250, 250, 251);
    doc.roundedRect(cx, y, cardW, 19, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(113, 113, 122);
    doc.text(m.label, cx + 3, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 24, 27);
    doc.text(m.value, cx + 3, y + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(113, 113, 122);
    doc.text(m.sub, cx + 3, y + 16);
  });

  // Draw small primary swatch dot inside card 1
  const [pr, pg, pb] = hexToRgb(project.brand.primaryHex);
  doc.setFillColor(pr, pg, pb);
  doc.setDrawColor(200, 200, 205);
  doc.rect(margin + cardW - 9, y + 4.5, 6, 6, 'FD');

  y += 28;

  // --- OKLCH TONAL SCALES ---
  addSectionHeader(
    '1. OKLCH Color Palettes (50–950 Tonal Scales)',
    'Exact brand HEX is locked at its natural perceptual lightness step. All ramps are gamut-clamped.'
  );

  const drawColorRamp = (name: string, scale: ColorScale, lockedStep?: string) => {
    ensureSpace(21);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(24, 24, 27);
    doc.text(lockedStep ? `${name} (locked @ ${lockedStep})` : name, margin, y);
    y += 2.5;

    const gap = 1.2;
    const swW = (contentW - gap * (SCALE_STEPS.length - 1)) / SCALE_STEPS.length;
    SCALE_STEPS.forEach((step, idx) => {
      const hex = scale[step];
      const [r, g, b] = hexToRgb(hex);
      const sx = margin + idx * (swW + gap);
      doc.setFillColor(r, g, b);
      doc.setDrawColor(220, 220, 224);
      doc.setLineWidth(0.2);
      doc.rect(sx, y, swW, 9, 'FD');

      doc.setFont('helvetica', lockedStep === step ? 'bold' : 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(39, 39, 42);
      doc.text(lockedStep === step ? `${step}*` : step, sx, y + 12.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.4);
      doc.setTextColor(113, 113, 122);
      doc.text(hex.toUpperCase(), sx, y + 14.8);
    });
    y += 19;
  };

  drawColorRamp('Primary', tokens.primitives.primary, tokens.meta.lockedPrimaryStep);
  drawColorRamp('Secondary (+30° auto)', tokens.primitives.secondary, tokens.meta.lockedSecondaryStep);
  drawColorRamp('Neutral (brand-tinted)', tokens.primitives.neutral);
  drawColorRamp('Success', tokens.primitives.success);
  drawColorRamp('Warning', tokens.primitives.warning);
  drawColorRamp('Error', tokens.primitives.error);
  drawColorRamp('Info', tokens.primitives.info);

  // --- SEMANTIC LIGHT VS DARK ---
  addSectionHeader(
    '2. Semantic Tokens (Light & Dark Modes)',
    'Role-based tokens consumed by components. Light and Dark values are independently contrast-verified.'
  );

  const semanticKeys = Object.keys(tokens.semantic.light) as (keyof typeof tokens.semantic.light)[];
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 100, 108);
  doc.text('Token Name', margin, y);
  doc.text('Light Mode', margin + 88, y);
  doc.text('Dark Mode', margin + 136, y);
  y += 2;
  doc.setDrawColor(212, 212, 216);
  doc.line(margin, y, pageW - margin, y);
  y += 3.5;

  semanticKeys.slice(0, 20).forEach((key, idx) => {
    ensureSpace(6);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 250);
      doc.rect(margin, y - 3.2, contentW, 5.2, 'F');
    }
    const lv = tokens.semantic.light[key];
    const dv = tokens.semantic.dark[key];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(39, 39, 42);
    doc.text(key, margin + 1, y);

    if (lv.startsWith('#')) {
      const [lr, lg, lb] = hexToRgb(lv);
      doc.setFillColor(lr, lg, lb);
      doc.setDrawColor(190, 190, 195);
      doc.rect(margin + 88, y - 2.6, 5, 3.6, 'FD');
    }
    doc.text(lv, margin + 95, y);

    if (dv.startsWith('#')) {
      const [dr, dg, db] = hexToRgb(dv);
      doc.setFillColor(dr, dg, db);
      doc.setDrawColor(190, 190, 195);
      doc.rect(margin + 136, y - 2.6, 5, 3.6, 'FD');
    }
    doc.text(dv, margin + 143, y);
    y += 5.2;
  });

  y += 5;

  // --- SPACING & RADIUS ---
  addSectionHeader('3. Spacing & Corner Radius Scale', 'Foundational layout units applied consistently across web and mobile.');
  ensureSpace(16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(39, 39, 42);
  const spaceLine = Object.entries(tokens.primitives.space)
    .map(([k, v]) => `${k}: ${v}px`)
    .join('   ·   ');
  doc.text(`Spacing: ${spaceLine}`, margin, y);
  y += 5;
  const radiusLine = Object.entries(tokens.primitives.radius)
    .map(([k, v]) => `${k}: ${v}px`)
    .join('   ·   ');
  doc.text(`Radius (${project.brand.cornerStyle}): ${radiusLine}`, margin, y);
  y += 9;

  // --- COMPONENT INVENTORY ---
  doc.addPage();
  y = 18;
  addSectionHeader(
    `4. Scoped Component Inventory (${project.manifest.countsByPlatform.total} Included · ${project.manifest.countsByPlatform.excluded} Excluded)`,
    'Strictly filtered for the active platform scope. Ineligible desktop/mobile items are omitted.'
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 100, 108);
  doc.text('Component', margin + 1, y);
  doc.text('Category', margin + 58, y);
  doc.text('Platforms', margin + 92, y);
  doc.text('Dependencies / Reason', margin + 118, y);
  y += 2;
  doc.setDrawColor(212, 212, 216);
  doc.line(margin, y, pageW - margin, y);
  y += 3.5;

  project.manifest.included.forEach((item, idx) => {
    ensureSpace(6);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 250);
      doc.rect(margin, y - 3.2, contentW, 5.2, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(24, 24, 27);
    doc.text(truncateText(item.name, 34), margin + 1, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(63, 63, 70);
    doc.text(item.category, margin + 58, y);
    doc.text(item.platforms.join(', '), margin + 92, y);
    const reasonText =
      item.dependencies.length > 0
        ? `Deps: ${item.dependencies.slice(0, 2).join(', ')}${item.dependencies.length > 2 ? '…' : ''}`
        : item.reasons[0]?.detail ?? 'Included';
    doc.setTextColor(113, 113, 122);
    doc.text(truncateText(reasonText, 42), margin + 118, y);
    y += 5.2;
  });

  y += 6;

  // --- WCAG 2.2 AA CONTRAST AUDIT ---
  addSectionHeader(
    `5. WCAG 2.2 AA Contrast Verification (${tokens.meta.passRate}% Pass Rate)`,
    'Automated contrast checks across Light and Dark semantic token pairs.'
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 100, 108);
  doc.text('Theme', margin + 1, y);
  doc.text('Token Pair', margin + 22, y);
  doc.text('FG / BG', margin + 104, y);
  doc.text('Ratio', margin + 144, y);
  doc.text('Target', margin + 158, y);
  doc.text('Result', margin + 172, y);
  y += 2;
  doc.setDrawColor(212, 212, 216);
  doc.line(margin, y, pageW - margin, y);
  y += 3.5;

  const allChecks = [...tokens.contrastReport.light, ...tokens.contrastReport.dark];
  allChecks.forEach((chk, idx) => {
    ensureSpace(5.8);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 250);
      doc.rect(margin, y - 3.1, contentW, 5, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(82, 82, 91);
    doc.text(chk.theme, margin + 1, y);
    doc.setTextColor(24, 24, 27);
    doc.text(truncateText(chk.label, 48), margin + 22, y);
    doc.setTextColor(113, 113, 122);
    doc.text(`${chk.foregroundHex} / ${chk.backgroundHex}`, margin + 104, y);
    doc.setTextColor(24, 24, 27);
    doc.text(`${chk.ratio}:1`, margin + 144, y);
    doc.setTextColor(113, 113, 122);
    doc.text(`>= ${chk.required}:1`, margin + 158, y);

    doc.setFont('helvetica', 'bold');
    if (chk.passed) {
      doc.setTextColor(5, 150, 105);
      doc.text('PASS', margin + 172, y);
    } else {
      doc.setTextColor(220, 38, 38);
      doc.text('FAIL', margin + 172, y);
    }
    y += 5;
  });

  // --- FOOTER ON ALL PAGES ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.2);
    doc.line(margin, pageH - 11, pageW - margin, pageH - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(140, 140, 148);
    doc.text(
      `${project.brief.name} · Generated by Universal Smart Design System · JSON/SVG/Plugin used for Figma handoff`,
      margin,
      pageH - 6.5
    );
    doc.text(`Page ${p} of ${totalPages}`, pageW - margin - 18, pageH - 6.5);
  }

  const safeName =
    project.brief.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
  return { blob: doc.output('blob'), filename: `${safeName}-design-system.pdf` };
}

export function downloadDesignSystemPdf(project: Project): number {
  const { blob, filename } = buildDesignSystemPdfBlob(project);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return blob.size;
}
