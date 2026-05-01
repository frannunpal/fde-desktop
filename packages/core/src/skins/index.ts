import type { FdeSkin } from '../interfaces';

// =============================================================================
// Skin Factory - DRY pattern for skin definitions
// =============================================================================

const DEFAULT_SHADDS = {
  dark: '0 8px 32px rgba(0, 0, 0, 0.5)',
  light: '0 8px 32px rgba(0, 0, 0, 0.15)',
} as const;

const TITLEBAR_TEXT_DEFAULTS = {
  dark: 'rgba(255, 255, 255, 0.9)',
  light: 'rgba(0, 0, 0, 0.85)',
} as const;

const WIN93_RADIUS_VARS = {
  '--mantine-radius-xs': '0px',
  '--mantine-radius-sm': '0px',
  '--mantine-radius-md': '0px',
  '--mantine-radius-lg': '0px',
  '--mantine-radius-xl': '0px',
} as const;

const WINXD_RADIUS_VARS = {
  '--mantine-radius-xs': '2px',
  '--mantine-radius-sm': '3px',
  '--mantine-radius-md': '4px',
  '--mantine-radius-lg': '6px',
  '--mantine-radius-xl': '8px',
} as const;

type SkinConfig = Pick<FdeSkin, 'id' | 'name' | 'mode' | 'colors'> &
  Partial<Pick<FdeSkin, 'windowControlStyle' | 'cssVars'>> & {
    borderRadius?: string;
  };

/**
 * Factory to create skin definitions with sensible defaults.
 * Reduces boilerplate by auto-filling shadow and window config.
 */
function createSkin(config: SkinConfig): FdeSkin {
  const { id, name, mode, colors, borderRadius = '8px', windowControlStyle, cssVars } = config;

  const shadow = DEFAULT_SHADDS[mode];

  const window: FdeSkin['window'] = {
    borderRadius,
    shadow,
  };

  const taskbar = colors ? ({ background: colors.taskbar } as FdeSkin['taskbar']) : undefined;

  const mergedCssVars = {
    '--color-title-bar-text': TITLEBAR_TEXT_DEFAULTS[mode],
    ...cssVars,
  };

  return {
    id,
    name,
    mode,
    ...(colors && { colors }),
    window,
    ...(taskbar && { taskbar }),
    cssVars: mergedCssVars,
    ...(windowControlStyle && { windowControlStyle }),
  };
}

// =============================================================================
// Skin Definitions
// =============================================================================

const defaultSkin: FdeSkin = {
  id: 'default',
  name: 'Default',
  mode: 'dark',
  // No overrides - uses base FdeTheme colors
};

const draculaSkin = createSkin({
  id: 'dracula',
  name: 'Dracula',
  mode: 'dark',
  colors: {
    desktop: '#282a36',
    taskbar: '#21222c',
    window: '#44475a',
    accent: '#bd93f9',
  },
  borderRadius: '8px',
  cssVars: {
    '--mantine-radius-sm': '4px',
    '--mantine-radius-md': '6px',
  },
});

const nordSkin = createSkin({
  id: 'nord',
  name: 'Nord',
  mode: 'dark',
  colors: {
    desktop: '#2e3440',
    taskbar: '#242933',
    window: '#3b4252',
    accent: '#88c0d0',
  },
  borderRadius: '12px',
  cssVars: {
    '--mantine-radius-sm': '8px',
    '--mantine-radius-md': '12px',
  },
});

const monokaiSkin = createSkin({
  id: 'monokai',
  name: 'Monokai',
  mode: 'dark',
  colors: {
    desktop: '#272822',
    taskbar: '#1e1f1a',
    window: '#3e3d32',
    accent: '#f92672',
  },
  borderRadius: '6px',
  cssVars: {
    '--radius-sm': '4px',
    '--radius-md': '6px',
  },
});

const monokaiLightSkin = createSkin({
  id: 'monokai-light',
  name: 'Monokai Light',
  mode: 'light',
  colors: {
    desktop: '#f5f5f0',
    taskbar: '#e8e8e0',
    window: '#ffffff',
    accent: '#f92672',
  },
  borderRadius: '6px',
  cssVars: {
    '--radius-sm': '4px',
    '--radius-md': '6px',
  },
});

const solarizedDarkSkin = createSkin({
  id: 'solarized-dark',
  name: 'Solarized Dark',
  mode: 'dark',
  colors: {
    desktop: '#002b36',
    taskbar: '#073642',
    window: '#094451',
    accent: '#2aa198',
  },
  borderRadius: '8px',
  cssVars: {
    '--radius-sm': '4px',
    '--radius-md': '8px',
  },
});

const solarizedLightSkin = createSkin({
  id: 'solarized-light',
  name: 'Solarized Light',
  mode: 'light',
  colors: {
    desktop: '#fdf6e3',
    taskbar: '#eee8d5',
    window: '#fefcf5',
    accent: '#2aa198',
  },
  borderRadius: '8px',
});

const breezeDarkSkin = createSkin({
  id: 'breeze-dark',
  name: 'Breeze Dark',
  mode: 'dark',
  colors: {
    desktop: '#1b1b1f',
    taskbar: '#1f1f26',
    window: '#2a2a32',
    accent: '#3daee9',
  },
  borderRadius: '6px',
  cssVars: {
    '--radius-sm': '3px',
    '--radius-md': '6px',
  },
});

const breezeLightSkin = createSkin({
  id: 'breeze-light',
  name: 'Breeze Light',
  mode: 'light',
  colors: {
    desktop: '#fcfcfc',
    taskbar: '#eff0f1',
    window: '#ffffff',
    accent: '#3daee9',
  },
  borderRadius: '6px',
  cssVars: {
    '--radius-sm': '3px',
    '--radius-md': '6px',
  },
});

const win93Skin = createSkin({
  id: 'win93',
  name: 'Win93',
  mode: 'light',
  colors: {
    desktop: '#008080',
    taskbar: '#c0c0c0',
    window: '#c0c0c0',
    accent: '#000080',
  },
  borderRadius: '0px',
  cssVars: {
    ...WIN93_RADIUS_VARS,
    '--color-surface-subtle': '#000080',
    '--color-title-bar-text': '#ffffff',
  },
});

const win93DarkSkin = createSkin({
  id: 'win93-dark',
  name: 'Win93 Dark',
  mode: 'dark',
  colors: {
    desktop: '#004040',
    taskbar: '#2a2a2a',
    window: '#383838',
    accent: '#4040a0',
  },
  borderRadius: '0px',
  cssVars: {
    ...WIN93_RADIUS_VARS,
    '--color-surface-subtle': '#000080',
    '--color-title-bar-text': '#ffffff',
  },
});

const winXDSkin = createSkin({
  id: 'winxd',
  name: 'WinXD',
  mode: 'light',
  colors: {
    desktop: '#3a6e41',
    taskbar: '#1f3a8a',
    window: '#ece9d8',
    accent: '#e67822',
  },
  borderRadius: '4px',
  cssVars: {
    ...WINXD_RADIUS_VARS,
    '--color-surface-subtle': '#0058e1',
    '--color-title-bar-text': '#ffffff',
  },
});

const winXDDarkSkin = createSkin({
  id: 'winxd-dark',
  name: 'WinXD Dark',
  mode: 'dark',
  colors: {
    desktop: '#1a3a1e',
    taskbar: '#0f1f4a',
    window: '#2d2b24',
    accent: '#c4591a',
  },
  borderRadius: '4px',
  cssVars: {
    ...WINXD_RADIUS_VARS,
    '--color-surface-subtle': '#0a246a',
    '--color-title-bar-text': '#ffffff',
  },
});

// =============================================================================
// Registry & Exports
// =============================================================================

export const SKINS_REGISTRY: Record<string, FdeSkin> = {
  default: defaultSkin,
  dracula: draculaSkin,
  nord: nordSkin,
  monokai: monokaiSkin,
  'monokai-light': monokaiLightSkin,
  'solarized-dark': solarizedDarkSkin,
  'solarized-light': solarizedLightSkin,
  'breeze-dark': breezeDarkSkin,
  'breeze-light': breezeLightSkin,
  win93: win93Skin,
  'win93-dark': win93DarkSkin,
  winxd: winXDSkin,
  'winxd-dark': winXDDarkSkin,
};

export const getAllSkins = (): FdeSkin[] => Object.values(SKINS_REGISTRY);

export const getSkinById = (id: string | null): FdeSkin | null => {
  if (id === null) return null;
  return SKINS_REGISTRY[id] ?? null;
};

export {
  defaultSkin,
  draculaSkin,
  nordSkin,
  monokaiSkin,
  monokaiLightSkin,
  solarizedDarkSkin,
  solarizedLightSkin,
  breezeDarkSkin,
  breezeLightSkin,
  win93Skin,
  win93DarkSkin,
  winXDSkin,
  winXDDarkSkin,
};
