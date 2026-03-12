import type { ThemeMode, Theme } from '@/Shared/Interfaces/IThemeProvider';

export const DEFAULT_THEME_COLORS: Record<ThemeMode, Theme> = {
  light: {
    mode: 'light',
    desktop: '#f0f4f8',
    taskbar: 'rgba(255, 255, 255, 0.9)',
    window: '#ffffff',
    accent: '#339af0',
  },
  dark: {
    mode: 'dark',
    desktop: '#1a1b1e',
    taskbar: 'rgba(26, 27, 30, 0.9)',
    window: '#25262b',
    accent: '#4dabf7',
  },
};

export const DEFAULT_ICON_COLOR = '#228be6';
