import type { IThemeProvider, Theme, ThemeMode } from '@/Shared/Interfaces/IThemeProvider';
import { DEFAULT_THEME_COLORS } from '@/Shared/Constants/themeColors';

export class DefaultThemeProvider implements IThemeProvider {
  private mode: ThemeMode;
  private customColors: Partial<Theme> = {};

  constructor(initialMode: ThemeMode = 'light') {
    this.mode = initialMode;
  }

  getTheme(): Theme {
    const baseTheme = DEFAULT_THEME_COLORS[this.mode];
    return {
      ...baseTheme,
      ...this.customColors,
    };
  }

  setMode(mode: ThemeMode): void {
    this.mode = mode;
  }

  toggle(): void {
    this.mode = this.mode === 'light' ? 'dark' : 'light';
  }

  setCustomColors(colors: Partial<Theme>): void {
    this.customColors = { ...this.customColors, ...colors };
  }

  clearCustomColors(): void {
    this.customColors = {};
  }
}
