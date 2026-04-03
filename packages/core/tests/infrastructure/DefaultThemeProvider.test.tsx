import { describe, it, expect, beforeEach } from 'vitest';
import { DefaultThemeProvider } from '../../src/infrastructure/adapters/DefaultThemeProvider';
import { DEFAULT_FDE_THEME } from '../../src/index';

describe.skip('DefaultThemeProvider', () => {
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
      const defaults = DEFAULT_FDE_THEME.light;
      expect(theme.colors.desktop).toBe(defaults.colors.desktop);
      expect(theme.colors.window).toBe(defaults.colors.window);
      expect(theme.colors.accent).toBe(defaults.colors.accent);
    });

    it('should return dark theme when initialized with dark mode', () => {
      const darkProvider = new DefaultThemeProvider('dark');
      const theme = darkProvider.getTheme();
      expect(theme.mode).toBe('dark');
      const defaults = DEFAULT_FDE_THEME.dark;
      expect(theme.colors.desktop).toBe(defaults.colors.desktop);
      expect(theme.colors.window).toBe(defaults.colors.window);
      expect(theme.colors.accent).toBe(defaults.colors.accent);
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
