import type { CustomThemeColors } from './ISettingsState';

export type ThemeMode = 'light' | 'dark';

// =============================================================================
// Skin System Types
// =============================================================================

/**
 * Props for window control render functions.
 * Used by skins to provide custom window button implementations.
 */
export interface WindowControlProps {
  onClick: () => void;
}

/**
 * Props for maximize/restore control render function.
 * Includes isMaximized state for conditional icon rendering.
 */
export interface MaximizeControlProps extends WindowControlProps {
  isMaximized: boolean;
}

/**
 * Available window control button styles.
 * Each style provides a different visual appearance.
 */
export type WindowControlStyle = 'classic' | 'macos' | 'win93' | 'winxd';

/**
 * Window controls override configuration.
 * Allows skins to replace default window buttons with custom implementations.
 * All fields are optional - undefined means use default button.
 */
export interface WindowControlsOverride {
  /** Custom minimize button render function */
  minimize?: (props: WindowControlProps) => React.ReactNode;
  /** Custom maximize/restore button render function */
  maximize?: (props: MaximizeControlProps) => React.ReactNode;
  /** Custom close button render function */
  close?: (props: WindowControlProps) => React.ReactNode;
}

/**
 * Skin definition for FDE Desktop.
 * A skin can override colors, CSS variables, and window controls.
 * Priority: base theme < skin < customThemeColors
 */
export interface FdeSkin {
  /** Unique identifier for the skin (e.g., 'dracula', 'nord') */
  id: string;
  /** Human-readable display name */
  name: string;
  /** Which theme mode this skin is designed for */
  mode: ThemeMode;
  /** Color overrides for FdeTheme.colors */
  colors?: Partial<FdeTheme['colors']>;
  /** Window theme overrides */
  window?: Partial<WindowTheme>;
  /** Taskbar theme overrides */
  taskbar?: Partial<TaskbarTheme>;
  /** Desktop theme overrides */
  desktop?: Partial<DesktopTheme>;
  /** CSS variables to inject into :root (e.g., --radius-sm: 4px) */
  cssVars?: Record<string, string>;
  /** Custom window control buttons (render functions) */
  windowControls?: WindowControlsOverride;
  /** Predefined window control button style (used if windowControls undefined) */
  windowControlStyle?: WindowControlStyle;
}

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
