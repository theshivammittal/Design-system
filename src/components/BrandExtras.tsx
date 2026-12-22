import React, { useRef, useState } from 'react';
import {
  extractPaletteFromImage,
  ExtractedPaletteResult,
  fileToCustomFont,
  registerCustomFont,
} from '../engine/brandUtils';
import { AppIcon } from './ui/AppIcon';
import type {
  BrandConfig,
  CustomFontAsset,
  SavedStylePreset,
} from '../types/system';

/* =========================================================================
   1. LOGO UPLOAD + CANVAS DOMINANT COLOR EXTRACTOR + CUSTOM FONT UPLOAD
   ========================================================================= */
export const LogoAndFontsPanel: React.FC<{
  brand: BrandConfig;
  onChangeBrand: (next: BrandConfig) => void;
}> = ({ brand, onChangeBrand }) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const fontInputRef = useRef<HTMLInputElement | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [extractResult, setExtractResult] = useState<ExtractedPaletteResult | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  const [licenseConfirmed, setLicenseConfirmed] = useState(false);
  const [fontError, setFontError] = useState<string | null>(null);
  const [fontStatus, setFontStatus] = useState<string | null>(null);

  const customFonts = brand.customFonts ?? [];

  const handleLogoFile = async (file?: File | null) => {
    if (!file) return;
    setLogoError(null);
    if (!file.type.startsWith('image/')) {
      setLogoError('Upload a PNG, JPG, SVG, or WEBP image file.');
      return;
    }
    setExtracting(true);
    try {
      const res = await extractPaletteFromImage(file);
      setExtractResult(res);
      onChangeBrand({
        ...brand,
        logoDataUrl: res.imageDataUrl,
        logoName: file.name,
      });
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to extract colors from image.');
    } finally {
      setExtracting(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = () => {
    setExtractResult(null);
    onChangeBrand({ ...brand, logoDataUrl: undefined, logoName: undefined });
  };

  const handleFontFile = async (file?: File | null) => {
    if (!file) return;
    setFontError(null);
    setFontStatus(null);
    if (!licenseConfirmed) {
      setFontError('Confirm that you hold a license to embed this font before uploading.');
      if (fontInputRef.current) fontInputRef.current.value = '';
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setFontError('Keep font files under 1.5 MB so project drafts fit cleanly inside local storage.');
      if (fontInputRef.current) fontInputRef.current.value = '';
      return;
    }
    try {
      const asset: CustomFontAsset = await fileToCustomFont(file, true);
      await registerCustomFont(asset);
      const nextFonts = [...customFonts.filter((f) => f.name !== asset.name), asset];
      onChangeBrand({
        ...brand,
        customFonts: nextFonts,
        headingFont: asset.name,
      });
      setFontStatus(`Loaded "${asset.name}" (.${asset.format}) and assigned as heading font.`);
    } catch (err) {
      setFontError(err instanceof Error ? err.message : 'Failed to load font file.');
    } finally {
      if (fontInputRef.current) fontInputRef.current.value = '';
    }
  };

  const handleDeleteFont = (name: string) => {
    const nextFonts = customFonts.filter((f) => f.name !== name);
    onChangeBrand({
      ...brand,
      customFonts: nextFonts,
      headingFont: brand.headingFont === name ? 'DM Sans' : brand.headingFont,
      bodyFont: brand.bodyFont === name ? 'DM Sans' : brand.bodyFont,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Logo Upload & Palette Extraction */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Logo & dominant color extraction</h2>
            <p className="text-xs text-[var(--shell-text-secondary)] mt-1">
              Upload a client logo to update the Logo & Brand Assets foundation and sample brand swatches directly via HTML5 Canvas.
            </p>
          </div>
          {brand.logoDataUrl && (
            <button
              type="button"
              onClick={handleRemoveLogo}
              className="shell-focus h-8 px-2.5 inline-flex items-center gap-1 text-xs rounded-md border border-[var(--shell-border)] text-[var(--shell-text-muted)] hover:text-red-600 dark:hover:text-red-400"
            >
              <AppIcon name="delete" size={16} />
              Remove
            </button>
          )}
        </div>

        <label className="flex flex-col items-center justify-center p-6 rounded-lg border border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)]/40 hover:bg-[var(--shell-surface-subtle)]/70 transition-colors cursor-pointer text-center">
          {brand.logoDataUrl ? (
            <div className="space-y-2 flex flex-col items-center">
              <img
                src={brand.logoDataUrl}
                alt={brand.logoName || 'Uploaded brand logo'}
                className="max-h-16 max-w-[180px] object-contain"
              />
              <span className="text-xs text-[var(--shell-text-secondary)]">{brand.logoName || 'Brand logo'}</span>
              <span className="text-[11px] text-[var(--shell-text-muted)]">Click to replace logo</span>
            </div>
          ) : (
            <div className="space-y-1.5 flex flex-col items-center">
              <AppIcon name="add_photo_alternate" size={24} className="text-[var(--shell-text-muted)]" />
              <span className="text-xs font-medium">{extracting ? 'Sampling pixels…' : 'Upload logo (PNG, JPG, SVG, WEBP)'}</span>
              <span className="text-[11px] text-[var(--shell-text-muted)]">Processed locally in your browser — never leaves the device</span>
            </div>
          )}
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleLogoFile(e.target.files?.[0])}
          />
        </label>

        {logoError && <p className="text-xs text-red-600 dark:text-red-400">{logoError}</p>}

        {extractResult && (
          <div className="space-y-3 pt-2 border-t border-[var(--shell-border)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Extracted swatches</span>
              <span className="text-[var(--shell-text-muted)]">
                Mood: {extractResult.brightnessMood} · Suggested preset: {extractResult.suggestedPreset}
              </span>
            </div>
            <div className="space-y-2">
              {extractResult.swatches.map((sw) => (
                <div
                  key={sw.hex}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[var(--shell-border)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded shrink-0 border border-black/15"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-mono-tabular font-semibold">{sw.hex}</p>
                      <p className="text-[11px] text-[var(--shell-text-muted)]">
                        {sw.label} · {sw.weight}% coverage
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeBrand({ ...brand, primaryHex: sw.hex })}
                      className="shell-focus h-7 px-2.5 text-[11px] font-medium rounded border border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)]"
                    >
                      Set primary
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeBrand({
                          ...brand,
                          secondaryAuto: false,
                          secondaryHex: sw.hex,
                        })
                      }
                      className="shell-focus h-7 px-2.5 text-[11px] font-medium rounded border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:bg-[var(--shell-surface-subtle)]"
                    >
                      Secondary
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Custom Font Upload */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold">Custom brand fonts</h2>
          <p className="text-xs text-[var(--shell-text-secondary)] mt-1">
            Register self-hosted WOFF2, WOFF, TTF, or OTF files via the browser FontFace API. Uploaded fonts appear immediately in Heading and Body pickers.
          </p>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[var(--shell-text-secondary)] cursor-pointer p-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)]/40">
          <input
            type="checkbox"
            checked={licenseConfirmed}
            onChange={(e) => setLicenseConfirmed(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-zinc-900 dark:accent-zinc-100 shrink-0"
          />
          <span>I confirm this workspace has valid licensing rights to embed and preview the uploaded font file locally.</span>
        </label>

        <label className="flex items-center justify-center gap-2 h-11 px-4 rounded-lg border border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)]/30 hover:bg-[var(--shell-surface-subtle)]/60 transition-colors cursor-pointer text-xs font-medium">
          <AppIcon name="upload" size={16} className="text-[var(--shell-text-muted)]" />
          Upload font file (.woff2, .woff, .ttf, .otf)
          <input
            ref={fontInputRef}
            type="file"
            accept=".woff2,.woff,.ttf,.otf"
            className="hidden"
            onChange={(e) => handleFontFile(e.target.files?.[0])}
          />
        </label>

        {fontError && <p className="text-xs text-red-600 dark:text-red-400">{fontError}</p>}
        {fontStatus && <p className="text-xs text-emerald-700 dark:text-emerald-400">{fontStatus}</p>}

        <div className="space-y-2 pt-2 border-t border-[var(--shell-border)]">
          <p className="text-xs font-medium text-[var(--shell-text-muted)]">
            Registered custom fonts ({customFonts.length})
          </p>
          {customFonts.length === 0 ? (
            <p className="text-xs text-[var(--shell-text-muted)] py-3">
              No custom fonts uploaded yet. Curated system fonts remain active.
            </p>
          ) : (
            customFonts.map((f) => (
              <div
                key={f.name}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[var(--shell-border)]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate flex items-center gap-1.5">
                    <AppIcon name="text_fields" size={16} className="text-[var(--shell-text-muted)]" />
                    {f.name}
                  </p>
                  <p className="text-[11px] text-[var(--shell-text-muted)] mt-0.5">
                    .{f.format.toUpperCase()} · License confirmed
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeBrand({ ...brand, headingFont: f.name })}
                    className="shell-focus h-7 px-2 text-[11px] rounded border border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)]"
                  >
                    Heading
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBrand({ ...brand, bodyFont: f.name })}
                    className="shell-focus h-7 px-2 text-[11px] rounded border border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)]"
                  >
                    Body
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${f.name}`}
                    onClick={() => handleDeleteFont(f.name)}
                    className="shell-focus h-7 w-7 inline-flex items-center justify-center rounded border border-[var(--shell-border)] text-[var(--shell-text-muted)] hover:text-red-600"
                  >
                    <AppIcon name="delete" size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

/* =========================================================================
   2. §16A DESIGN TREND INTAKE ANALYZER (Explicit Approval — Never Silent!)
   ========================================================================= */
export const TrendIntakePanel: React.FC<{
  brand: BrandConfig;
  onChangeBrand: (next: BrandConfig) => void;
}> = ({ brand, onChangeBrand }) => {
  const refInputRef = useRef<HTMLInputElement | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<{
    result: ExtractedPaletteResult;
    presetName: string;
    sourceNote: string;
    cornerStyle: BrandConfig['cornerStyle'];
    density: BrandConfig['density'];
    neutralTint: number;
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const savedPresets = brand.savedPresets ?? [];

  const handleAnalyze = async (file?: File | null) => {
    if (!file) return;
    setError(null);
    setSavedNotice(null);
    if (!file.type.startsWith('image/')) {
      setError('Upload a UI screenshot, moodboard, or brand reference image.');
      return;
    }
    setAnalyzing(true);
    try {
      const result = await extractPaletteFromImage(file);
      const suggestedCorner: BrandConfig['cornerStyle'] =
        result.suggestedPreset === 'bold'
          ? 'rounded'
          : result.suggestedPreset === 'minimal'
          ? 'sharp'
          : 'soft';
      const suggestedDensity: BrandConfig['density'] =
        result.brightnessMood === 'dark' ? 'compact' : 'regular';

      setProposal({
        result,
        presetName: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 32) || 'Trend Preset',
        sourceNote: `Analyzed locally from ${file.name} (${result.brightnessMood} mood)`,
        cornerStyle: suggestedCorner,
        density: suggestedDensity,
        neutralTint: result.suggestedPreset === 'minimal' ? 0.004 : 0.014,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze reference image.');
    } finally {
      setAnalyzing(false);
      if (refInputRef.current) refInputRef.current.value = '';
    }
  };

  const handleApproveAndSave = () => {
    if (!proposal) return;
    const preset: SavedStylePreset = {
      id: `preset-${Date.now()}`,
      name: proposal.presetName.trim() || 'Approved Trend Preset',
      primaryHex: proposal.result.suggestedPrimary,
      cornerStyle: proposal.cornerStyle,
      density: proposal.density,
      stylePreset: proposal.result.suggestedPreset,
      neutralTint: proposal.neutralTint,
      sourceNote: proposal.sourceNote,
      createdAt: new Date().toISOString(),
    };
    onChangeBrand({
      ...brand,
      savedPresets: [preset, ...savedPresets],
    });
    setSavedNotice(`Saved "${preset.name}". Default theme remains untouched until you click Apply.`);
    setProposal(null);
  };

  const handleApplyPreset = (preset: SavedStylePreset) => {
    onChangeBrand({
      ...brand,
      primaryHex: preset.primaryHex,
      cornerStyle: preset.cornerStyle,
      density: preset.density,
      stylePreset: preset.stylePreset,
      neutralTint: preset.neutralTint,
    });
    setSavedNotice(`Applied preset "${preset.name}" to this project's active draft.`);
  };

  const handleDeletePreset = (id: string) => {
    onChangeBrand({
      ...brand,
      savedPresets: savedPresets.filter((p) => p.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <AppIcon name="auto_awesome" size={16} className="text-[var(--shell-text-muted)]" />
            Design trend intake analyzer (§16A)
          </h2>
          <p className="text-xs text-[var(--shell-text-secondary)] mt-1 max-w-2xl">
            Upload any UI screenshot or visual reference to propose a structured style preset. Proposals never overwrite your active brand tokens automatically — inspect the Before vs. After comparison and explicitly approve to save.
          </p>
        </div>

        <label className="flex flex-col items-center justify-center p-6 rounded-lg border border-dashed border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)]/35 hover:bg-[var(--shell-surface-subtle)]/65 transition-colors cursor-pointer text-center">
          <AppIcon name="upload" size={20} className="text-[var(--shell-text-muted)] mb-1.5" />
          <span className="text-xs font-medium">
            {analyzing ? 'Extracting palette & mood…' : 'Upload reference screenshot or brand board'}
          </span>
          <span className="text-[11px] text-[var(--shell-text-muted)] mt-0.5">
            Local Canvas analysis · No external upload
          </span>
          <input
            ref={refInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleAnalyze(e.target.files?.[0])}
          />
        </label>

        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        {savedNotice && <p className="text-xs text-emerald-700 dark:text-emerald-400">{savedNotice}</p>}

        {proposal && (
          <div className="p-5 rounded-xl border border-[var(--shell-border-strong)] bg-[var(--shell-surface-subtle)]/40 space-y-5">
            <div className="flex flex-col md:flex-row gap-5">
              <img
                src={proposal.result.imageDataUrl}
                alt="Uploaded style reference"
                className="w-full md:w-48 h-32 object-cover rounded-lg border border-[var(--shell-border)] shrink-0"
              />
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-surface)]">
                    <p className="text-[11px] text-[var(--shell-text-muted)] mb-1.5">Current (Before)</p>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded border border-black/15" style={{ backgroundColor: brand.primaryHex }} />
                      <span className="font-mono-tabular font-semibold">{brand.primaryHex}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[var(--shell-text-secondary)]">
                      {brand.stylePreset} · {brand.cornerStyle} · {brand.density}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]">
                    <p className="text-[11px] text-[var(--shell-text-muted)] mb-1.5">Proposed (After)</p>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded border border-black/15" style={{ backgroundColor: proposal.result.suggestedPrimary }} />
                      <span className="font-mono-tabular font-semibold">{proposal.result.suggestedPrimary}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[var(--shell-text-secondary)]">
                      {proposal.result.suggestedPreset} · {proposal.cornerStyle} · {proposal.density}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[var(--shell-text-muted)]">Pick primary from reference:</span>
                  {proposal.result.swatches.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={`Use ${sw.hex}`}
                      onClick={() =>
                        setProposal({
                          ...proposal,
                          result: { ...proposal.result, suggestedPrimary: sw.hex },
                        })
                      }
                      className="w-6 h-6 rounded border cursor-pointer"
                      style={{
                        backgroundColor: sw.hex,
                        borderColor: proposal.result.suggestedPrimary === sw.hex ? '#111' : 'rgba(128,128,128,0.35)',
                        outline: proposal.result.suggestedPrimary === sw.hex ? '2px solid currentColor' : 'none',
                      }}
                    />
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                  <input
                    type="text"
                    value={proposal.presetName}
                    onChange={(e) => setProposal({ ...proposal, presetName: e.target.value })}
                    placeholder="Preset name"
                    className="shell-focus flex-1 h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
                  />
                  <button
                    type="button"
                    onClick={() => setProposal(null)}
                    className="shell-focus h-9 px-3 text-xs rounded-md border border-[var(--shell-border-strong)] bg-[var(--shell-surface)]"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveAndSave}
                    className="shell-focus h-9 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]"
                  >
                    <AppIcon name="check" size={16} />
                    Approve & save as style preset
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Saved Approved Presets */}
      <section className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Saved style presets</h3>
          <span className="text-xs font-mono-tabular text-[var(--shell-text-muted)]">{savedPresets.length}</span>
        </div>

        {savedPresets.length === 0 ? (
          <p className="text-xs text-[var(--shell-text-muted)]">
            No approved trend presets saved yet. Upload a screenshot above to propose one.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedPresets.map((p) => (
              <div key={p.id} className="p-4 rounded-lg border border-[var(--shell-border)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 rounded-md shrink-0 border border-black/15"
                    style={{ backgroundColor: p.primaryHex }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{p.name}</p>
                    <p className="text-[11px] font-mono-tabular text-[var(--shell-text-muted)] truncate">
                      {p.primaryHex} · {p.stylePreset} · {p.cornerStyle} · {p.density}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="shell-focus h-8 px-3 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] hover:bg-[var(--shell-surface-subtle)]"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => handleDeletePreset(p.id)}
                    className="shell-focus h-8 w-8 inline-flex items-center justify-center rounded-md border border-[var(--shell-border)] text-[var(--shell-text-muted)] hover:text-red-600"
                  >
                    <AppIcon name="delete" size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
