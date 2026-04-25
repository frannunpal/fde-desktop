import type { FdeSkin } from '../interfaces';

// =============================================================================
// Skin Factory - DRY pattern for skin definitions
// =============================================================================

const DEFAULT_SHADDS = {
  dark: '0 8px 32px rgba(0, 0, 0, 0.5)',
  light: '0 8px 32px rgba(0, 0, 0, 0.15)',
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

  return {
    id,
    name,
    mode,
    ...(colors && { colors }),
    window,
    ...(taskbar && { taskbar }),
    ...(cssVars && { cssVars }),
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
  windowControlStyle: 'macos',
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
};
