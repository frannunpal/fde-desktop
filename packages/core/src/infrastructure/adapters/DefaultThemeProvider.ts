import type { IThemeProvider, FdeTheme, ThemeMode } from '../../interfaces';
import type { CustomThemeColors } from '../../interfaces/ISettingsState';

const DEFAULT_FDE_THEME_LIGHT: FdeTheme = {
  mode: 'light',
  colors: {
    desktop: '#f0f4f8',
    taskbar: 'rgba(255, 255, 255, 0.9)',
    window: '#ffffff',
    accent: '#339af0',
  },
  window: {
    borderRadius: '8px',
    headerHeight: 40,
    minWidth: 400,
    minHeight: 300,
    defaultWidth: 800,
    defaultHeight: 600,
    shadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
  },
  taskbar: {
    height: 48,
    position: 'bottom',
    background: 'rgba(0, 0, 0, 0.8)',
    blur: true,
  },
  desktop: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    iconSize: 64,
    iconSpacing: 16,
  },
};

const DEFAULT_FDE_THEME_DARK: FdeTheme = {
  mode: 'dark',
  colors: {
    desktop: '#1a1b1e',
    taskbar: 'rgba(26, 27, 30, 0.9)',
    window: '#25262b',
    accent: '#4dabf7',
  },
  window: {
    borderRadius: '8px',
    headerHeight: 40,
    minWidth: 400,
    minHeight: 300,
    defaultWidth: 800,
    defaultHeight: 600,
    shadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
  },
  taskbar: {
    height: 48,
    position: 'bottom',
    background: 'rgba(0, 0, 0, 0.8)',
    blur: true,
  },
  desktop: {
    background: 'linear-gradient(135deg, #1a1b1e 0%, #2d1f3d 100%)',
    iconSize: 64,
    iconSpacing: 16,
  },
};

export class DefaultThemeProvider implements IThemeProvider {
  private mode: ThemeMode;
  private customColors: CustomThemeColors | null = null;

  constructor(initialMode: ThemeMode = 'light') {
    this.mode = initialMode;
  }

  getTheme(): FdeTheme {
    const base = this.mode === 'light' ? DEFAULT_FDE_THEME_LIGHT : DEFAULT_FDE_THEME_DARK;
    if (!this.customColors) return base;

    return {
      ...base,
      colors: {
        ...base.colors,
        taskbar: this.customColors.taskbar,
        window: this.customColors.window,
        accent: this.customColors.accent,
      },
    };
  }

  setMode(mode: ThemeMode): void {
    this.mode = mode;
  }

  setCustomColors(colors: CustomThemeColors | null): void {
    this.customColors = colors;
  }

  toggle(): void {
    this.mode = this.mode === 'light' ? 'dark' : 'light';
  }
}
