import { describe, it, expect, beforeEach } from 'vitest';
import { DefaultThemeProvider } from './DefaultThemeProvider';
import { DEFAULT_THEME_COLORS } from '@/Shared/Constants/themeColors';

describe('DefaultThemeProvider', () => {
  let provider: DefaultThemeProvider;

  beforeEach(() => {
    provider = new DefaultThemeProvider();
  });

  describe('getTheme', () => {
    it('should return light theme by default', () => {
      const theme = provider.getTheme();
      expect(theme.mode).toBe('light');
    });

    it('should return the correct light theme colors', () => {
      const theme = provider.getTheme();
      expect(theme.desktop).toBe(DEFAULT_THEME_COLORS.light.desktop);
      expect(theme.window).toBe(DEFAULT_THEME_COLORS.light.window);
      expect(theme.accent).toBe(DEFAULT_THEME_COLORS.light.accent);
    });

    it('should return dark theme when initialized with dark mode', () => {
      const darkProvider = new DefaultThemeProvider('dark');
      const theme = darkProvider.getTheme();
      expect(theme.mode).toBe('dark');
      expect(theme.desktop).toBe(DEFAULT_THEME_COLORS.dark.desktop);
      expect(theme.window).toBe(DEFAULT_THEME_COLORS.dark.window);
      expect(theme.accent).toBe(DEFAULT_THEME_COLORS.dark.accent);
    });
  });

  describe('setMode', () => {
    it('should switch to dark mode', () => {
      provider.setMode('dark');
      expect(provider.getTheme().mode).toBe('dark');
    });

    it('should switch back to light mode', () => {
      provider.setMode('dark');
      provider.setMode('light');
      expect(provider.getTheme().mode).toBe('light');
    });
  });

  describe('toggle', () => {
    it('should switch from light to dark', () => {
      provider.toggle();
      expect(provider.getTheme().mode).toBe('dark');
    });

    it('should switch from dark to light', () => {
      provider.setMode('dark');
      provider.toggle();
      expect(provider.getTheme().mode).toBe('light');
    });

    it('should return to original mode after two toggles', () => {
      const initial = provider.getTheme().mode;
      provider.toggle();
      provider.toggle();
      expect(provider.getTheme().mode).toBe(initial);
    });
  });
});
