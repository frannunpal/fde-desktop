import type { CustomThemeColors } from './ISettingsState';

export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  desktop: string;
  taskbar: string;
  window: string;
  accent: string;
}

export interface WindowTheme {
  borderRadius: string;
  headerHeight: number;
  minWidth: number;
  minHeight: number;
  defaultWidth: number;
  defaultHeight: number;
  shadow: string;
}

export interface TaskbarTheme {
  height: number;
  position: 'bottom' | 'top';
  background: string;
  blur: boolean;
}

export interface DesktopTheme {
  background: string;
  iconSize: number;
  iconSpacing: number;
}

export interface FdeTheme {
  mode: ThemeMode;
  colors: {
    desktop: string;
    taskbar: string;
    window: string;
    accent: string;
  };
  window: WindowTheme;
  taskbar: TaskbarTheme;
  desktop: DesktopTheme;
}

export interface PartialFdeTheme {
  mode?: ThemeMode;
  colors?: Partial<FdeTheme['colors']>;
  window?: Partial<WindowTheme>;
  taskbar?: Partial<TaskbarTheme>;
  desktop?: Partial<DesktopTheme>;
}

export interface IThemeProvider {
  getTheme(): FdeTheme;
  setMode(mode: ThemeMode): void;
  toggle(): void;
  setCustomColors(colors: CustomThemeColors | null): void;
}
