import type { IThemeProvider, FdeTheme, ThemeMode } from '../../interfaces';
import type { CustomThemeColors } from '../../interfaces/ISettingsState';
import { DEFAULT_FDE_THEME } from '../../components/Theme/defaultTheme';

export class DefaultThemeProvider implements IThemeProvider {
  private mode: ThemeMode;
  private customColors: CustomThemeColors | null = null;

  constructor(initialMode: ThemeMode = 'light') {
    this.mode = initialMode;
  }

  getTheme(): FdeTheme {
    const base = DEFAULT_FDE_THEME[this.mode];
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
