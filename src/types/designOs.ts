import type { ComponentDefinition } from './system';

export type AppearanceMode = 'light' | 'dark' | 'system';

export type AccentPresetId = 'neutral' | 'slate' | 'blue' | 'indigo' | 'emerald';

export type OsDensity = 'comfortable' | 'compact';

export type PngBackgroundMode = 'surface' | 'transparent';

export interface DesignOsPreferences {
  appearance: AppearanceMode;
  accent: AccentPresetId;
  sidebarCollapsed: boolean;
  density: OsDensity;
  pngBackground: PngBackgroundMode;
  ownerName: string;
  ownerRole: string;
  ownerAvatarDataUrl?: string;
}

export interface AccentPreset {
  id: AccentPresetId;
  label: string;
  lightBg: string;
  lightFg: string;
  darkBg: string;
  darkFg: string;
  swatch: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'neutral',
    label: 'Neutral',
    lightBg: '#171717',
    lightFg: '#FFFFFF',
    darkBg: '#F5F5F5',
    darkFg: '#141414',
    swatch: '#171717',
  },
  {
    id: 'slate',
    label: 'Slate',
    lightBg: '#334155',
    lightFg: '#FFFFFF',
    darkBg: '#CBD5E1',
    darkFg: '#0F172A',
    swatch: '#334155',
  },
  {
    id: 'blue',
    label: 'Blue',
    lightBg: '#1D4ED8',
    lightFg: '#FFFFFF',
    darkBg: '#93C5FD',
    darkFg: '#0F172A',
    swatch: '#1D4ED8',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    lightBg: '#4338CA',
    lightFg: '#FFFFFF',
    darkBg: '#A5B4FC',
    darkFg: '#0F172A',
    swatch: '#4338CA',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    lightBg: '#047857',
    lightFg: '#FFFFFF',
    darkBg: '#6EE7B7',
    darkFg: '#052E16',
    swatch: '#047857',
  },
];

export function getAccentPreset(id: AccentPresetId): AccentPreset {
  return ACCENT_PRESETS.find((p) => p.id === id) ?? ACCENT_PRESETS[0];
}

export type TopModuleId =
  | 'overview'
  | 'design-system'
  | 'ai-studio'
  | 'skills'
  | 'workflows'
  | 'projects'
  | 'knowledge'
  | 'resources'
  | 'activity'
  | 'access'
  | 'settings';

export type DesignSystemSection = 'library' | 'create';

export type MasterLibraryTab =
  | 'foundations'
  | 'components'
  | 'patterns'
  | 'tokens'
  | 'styles'
  | 'icons'
  | 'guidelines'
  | 'favorites';

export interface NavItemConfig {
  id: TopModuleId;
  label: string;
  path: string;
  icon: string;
  group: 'workspace' | 'management';
  description: string;
}

/** Exact top-level sidebar labels per Design OS Master Specification Section 3 */
export const TOP_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/overview',
    icon: 'home',
    group: 'workspace',
    description: 'Professional and workspace summary',
  },
  {
    id: 'design-system',
    label: 'Design System',
    path: '/design-system',
    icon: 'layers',
    group: 'workspace',
    description: 'Master Library and project-specific Design System Generator',
  },
  {
    id: 'ai-studio',
    label: 'AI Studio',
    path: '/ai-studio',
    icon: 'auto_awesome',
    group: 'workspace',
    description: 'Owner-built AI tools, agents, and live demonstrations',
  },
  {
    id: 'skills',
    label: 'Tools & Skills',
    path: '/skills',
    icon: 'build',
    group: 'workspace',
    description: 'Tools used and concrete evidence of proficiency',
  },
  {
    id: 'workflows',
    label: 'Workflows',
    path: '/workflows',
    icon: 'account_tree',
    group: 'workspace',
    description: 'Repeatable design and AI-assisted processes',
  },
  {
    id: 'projects',
    label: 'Projects',
    path: '/projects',
    icon: 'folder_open',
    group: 'workspace',
    description: 'Product projects and case studies',
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    path: '/knowledge',
    icon: 'menu_book',
    group: 'workspace',
    description: 'UX principles, practical lessons, and interaction notes',
  },
  {
    id: 'resources',
    label: 'Resources',
    path: '/resources',
    icon: 'bookmarks',
    group: 'workspace',
    description: 'Reference links, repositories, and external tools',
  },
  {
    id: 'activity',
    label: 'Activity',
    path: '/activity',
    icon: 'history',
    group: 'workspace',
    description: 'Creation timeline, updates, and learning history',
  },
  {
    id: 'access',
    label: 'Access',
    path: '/access',
    icon: 'lock',
    group: 'management',
    description: 'Owner-only access controls and employer permissions',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: 'settings',
    group: 'management',
    description: 'Appearance, preferences, backup, and storage status',
  },
];

export type LibraryFamily =
  | 'Buttons'
  | 'Inputs'
  | 'Selection Controls'
  | 'Search & Filters'
  | 'Cards'
  | 'Navigation'
  | 'Overlays'
  | 'Data Display'
  | 'Feedback'
  | 'Pickers'
  | 'Charts'
  | 'Layout'
  | 'Patterns';

export const LIBRARY_FAMILIES: LibraryFamily[] = [
  'Buttons',
  'Inputs',
  'Selection Controls',
  'Search & Filters',
  'Cards',
  'Navigation',
  'Overlays',
  'Data Display',
  'Feedback',
  'Pickers',
  'Charts',
  'Layout',
  'Patterns',
];

/** Maps any Master Library or Registry component to exactly one family (zero duplicates) */
export function resolveLibraryFamily(def: ComponentDefinition): LibraryFamily {
  const id = def.id;
  const g = def.group.toLowerCase();
  const n = def.name.toLowerCase();

  // Patterns always live in Patterns tab (excluded from Components tab)
  if (id.startsWith('pat-') || g.includes('pattern')) return 'Patterns';

  // Dedicated Charts family
  if (
    id.includes('chart') ||
    id.includes('sparkline') ||
    id.includes('gauge') ||
    g.includes('chart') ||
    n.includes('chart')
  ) {
    return 'Charts';
  }

  // Search & Filters
  if (
    id.includes('search') ||
    id.includes('filter') ||
    id.includes('command-palette') ||
    g.includes('discovery')
  ) {
    return 'Search & Filters';
  }

  // Pickers
  if (
    id.includes('date') ||
    id.includes('time-picker') ||
    id.includes('color-picker') ||
    n.includes('picker') ||
    n.includes('calendar')
  ) {
    return 'Pickers';
  }

  // Buttons & Actions
  if (id.includes('button') || id.includes('fab') || id === 'ctrl-link' || g === 'actions') {
    return 'Buttons';
  }

  // Selection Controls
  if (
    id.includes('switch') ||
    id.includes('checkbox') ||
    id.includes('radio') ||
    id.includes('selection') ||
    id.includes('select') ||
    id.includes('combobox') ||
    id.includes('slider') ||
    id.includes('segmented') ||
    id.includes('chip') ||
    id.includes('transfer') ||
    id.includes('rating') ||
    id.includes('toggle')
  ) {
    return 'Selection Controls';
  }

  // Cards
  if (id.includes('card') || id.includes('kpi')) {
    return 'Cards';
  }

  // Layout
  if (
    id.includes('divider') ||
    id.includes('carousel') ||
    id.includes('reorder') ||
    id.includes('split-pane') ||
    id.includes('section-header') ||
    id.includes('accordion') ||
    g.includes('layout')
  ) {
    return 'Layout';
  }

  // Overlays
  if (
    id.includes('dialog') ||
    id.includes('drawer') ||
    id.includes('sheet') ||
    id.includes('menu') ||
    id.includes('popover') ||
    id.includes('tooltip') ||
    id.includes('modal') ||
    g.includes('overlay')
  ) {
    return 'Overlays';
  }

  // Feedback
  if (
    id.includes('alert') ||
    id.includes('banner') ||
    id.includes('toast') ||
    id.includes('snackbar') ||
    id.includes('progress') ||
    id.includes('spinner') ||
    id.includes('skeleton') ||
    id.includes('states') ||
    id.includes('empty') ||
    id.includes('badge') ||
    id.includes('status')
  ) {
    return 'Feedback';
  }

  // Data Display
  if (
    id.includes('table') ||
    id.includes('list') ||
    id.includes('tree') ||
    id.includes('timeline') ||
    id.includes('avatar') ||
    id.includes('feed') ||
    id.includes('desc-list') ||
    def.category === 'Feedback & Data'
  ) {
    return 'Data Display';
  }

  // Inputs
  if (
    id.includes('text-field') ||
    id.includes('password') ||
    id.includes('otp') ||
    id.includes('textarea') ||
    id.includes('number') ||
    id.includes('upload') ||
    id.includes('rich-text') ||
    g.includes('input')
  ) {
    return 'Inputs';
  }

  // Navigation
  if (def.category === 'Navigation') return 'Navigation';

  return 'Inputs';
}
