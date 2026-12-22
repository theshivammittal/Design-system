import React from 'react';

export type IconSize = 16 | 20 | 24;

/** Maps any legacy alias to its canonical Google Material Symbols Rounded name. */
const MATERIAL_ALIAS: Record<string, string> = {
  panel_left_close: 'left_panel_close',
  panel_left_open: 'left_panel_open',
  monitor: 'desktop_windows',
  file_text: 'description',
  file_json: 'data_object',
  file_code: 'code',
  file_archive: 'folder_zip',
  image_plus: 'add_photo_alternate',
  rotate_ccw: 'restart_alt',
  sparkles: 'auto_awesome',
  message_square: 'chat_bubble',
  loader: 'progress_activity',
  sliders: 'tune',
};

export interface AppIconProps {
  /** Canonical Google Material Symbols Rounded ligature name. */
  name: string;
  /** Strictly standardized icon sizes per Design OS Global Design Guidelines. */
  size?: IconSize;
  /** Outlined (FILL 0) by default; Filled (FILL 1) for active/selected states. */
  filled?: boolean;
  /** Variable font weight axis (default 400). */
  weight?: 300 | 400 | 500 | 600 | 700;
  className?: string;
  'aria-hidden'?: boolean;
  'aria-label'?: string;
}

/**
 * Exclusive Google Material Symbols Rounded icon component for Design OS.
 * No third-party icon libraries or emoji icons are used anywhere in the app.
 */
export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  filled = false,
  weight = 400,
  className = '',
  'aria-hidden': ariaHidden = true,
  'aria-label': ariaLabel,
}) => {
  const glyph = MATERIAL_ALIAS[name] ?? name;
  const fillAxis = filled ? 1 : 0;

  return (
    <span
      className={`material-symbols-rounded shrink-0 select-none ${className}`}
      data-icon-name={glyph}
      aria-hidden={ariaLabel ? undefined : ariaHidden}
      aria-label={ariaLabel}
      role={ariaLabel ? 'img' : undefined}
      style={{
        fontSize: `${size}px`,
        width: `${size}px`,
        height: `${size}px`,
        lineHeight: 1,
        fontVariationSettings: `'FILL' ${fillAxis}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${size}`,
      }}
    >
      {glyph}
    </span>
  );
};
