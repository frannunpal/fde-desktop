import type {
  FdeTheme,
  WindowTheme,
  TaskbarTheme,
  DesktopTheme,
  ThemeMode,
} from '../../interfaces/IThemeProvider';

export const DEFAULT_WINDOW_THEME: WindowTheme = {
  borderRadius: '8px',
  headerHeight: 40,
  minWidth: 400,
  minHeight: 300,
  defaultWidth: 800,
  defaultHeight: 600,
  shadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
};

export const DEFAULT_TASKBAR_THEME: TaskbarTheme = {
  height: 48,
  position: 'bottom',
  background: 'rgba(0, 0, 0, 0.8)',
  blur: true,
};

export const DEFAULT_DESKTOP_THEME_LIGHT: DesktopTheme = {
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  iconSize: 64,
  iconSpacing: 16,
};

export const DEFAULT_DESKTOP_THEME_DARK: DesktopTheme = {
  background: 'linear-gradient(135deg, #1a1b1e 0%, #2d1f3d 100%)',
  iconSize: 64,
  iconSpacing: 16,
};

export const DEFAULT_FDE_THEME: Record<ThemeMode, FdeTheme> = {
  light: {
    mode: 'light',
    colors: {
      desktop: '#f0f4f8',
      taskbar: 'rgba(255, 255, 255, 0.9)',
      window: '#ffffff',
      accent: 'rgb(5, 118, 210)',
    },
    window: DEFAULT_WINDOW_THEME,
    taskbar: DEFAULT_TASKBAR_THEME,
    desktop: DEFAULT_DESKTOP_THEME_LIGHT,
  },
  dark: {
    mode: 'dark',
    colors: {
      desktop: '#1a1b1e',
      taskbar: 'rgba(26, 27, 30, 0.9)',
      window: '#25262b',
      accent: 'rgb(5, 118, 210)',
    },
    window: DEFAULT_WINDOW_THEME,
    taskbar: DEFAULT_TASKBAR_THEME,
    desktop: DEFAULT_DESKTOP_THEME_DARK,
  },
};
