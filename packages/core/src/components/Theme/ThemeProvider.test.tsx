// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ThemeProvider } from './ThemeProvider';
import { useTheme, useThemeContext } from './useTheme';
import type { FdeTheme } from '../../interfaces/IThemeProvider';

function ThemeCapture({ onCapture }: { onCapture: (theme: FdeTheme) => void }): null {
  const theme = useTheme();
  onCapture(theme);
  return null;
}

function ThemeContextCapture({
  onCapture,
}: {
  onCapture: (ctx: ReturnType<typeof useThemeContext>) => void;
}): null {
  const ctx = useThemeContext();
  onCapture(ctx);
  return null;
}

describe('ThemeProvider', () => {
  describe('default values', () => {
    it('should provide light theme by default', () => {
      const themeRef = { current: null as FdeTheme | null };

      render(
        <ThemeProvider>
          <ThemeCapture onCapture={theme => (themeRef.current = theme)} />
        </ThemeProvider>,
      );

      expect(themeRef.current!.mode).toBe('light');
      expect(themeRef.current!.colors.accent).toBe('rgb(5, 118, 210)');
    });

    it('should use initialMode when provided', () => {
      const themeRef = { current: null as FdeTheme | null };

      render(
        <ThemeProvider initialMode="dark">
          <ThemeCapture onCapture={theme => (themeRef.current = theme)} />
        </ThemeProvider>,
      );

      expect(themeRef.current!.mode).toBe('dark');
      expect(themeRef.current!.colors.accent).toBe('rgb(5, 118, 210)');
    });
  });

  describe('theme merging', () => {
    it('should merge partial theme with defaults', () => {
      const themeRef = { current: null as FdeTheme | null };

      render(
        <ThemeProvider
          theme={{
            colors: { accent: '#ff0000' },
          }}
        >
          <ThemeCapture onCapture={theme => (themeRef.current = theme)} />
        </ThemeProvider>,
      );

      expect(themeRef.current!.colors.accent).toBe('#ff0000');
      expect(themeRef.current!.window.borderRadius).toBe('8px');
    });

    it('should merge nested objects correctly', () => {
      const themeRef = { current: null as FdeTheme | null };

      render(
        <ThemeProvider
          theme={{
            window: {
              borderRadius: '16px',
              headerHeight: 60,
            },
          }}
        >
          <ThemeCapture onCapture={theme => (themeRef.current = theme)} />
        </ThemeProvider>,
      );

      expect(themeRef.current!.window.borderRadius).toBe('16px');
      expect(themeRef.current!.window.headerHeight).toBe(60);
      expect(themeRef.current!.window.minWidth).toBe(400);
    });
  });

  describe('hooks', () => {
    it('should throw error when useTheme is used outside provider', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      const ThemeCapture = (): null => {
        useTheme();
        return null;
      };

      expect(() => render(<ThemeCapture />)).toThrow(
        'useTheme must be used within a ThemeProvider',
      );

      consoleError.mockRestore();
    });

    it('should throw error when useThemeContext is used outside provider', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      const ThemeCapture = (): null => {
        useThemeContext();
        return null;
      };

      expect(() => render(<ThemeCapture />)).toThrow(
        'useThemeContext must be used within a ThemeProvider',
      );

      consoleError.mockRestore();
    });

    it('should call setMode through useThemeContext', () => {
      const ctxRef = { current: null as ReturnType<typeof useThemeContext> | null };

      render(
        <ThemeProvider>
          <ThemeContextCapture onCapture={ctx => (ctxRef.current = ctx)} />
        </ThemeProvider>,
      );

      expect(ctxRef.current!.getTheme().mode).toBe('light');

      act(() => {
        ctxRef.current!.setMode('dark');
      });

      expect(ctxRef.current!.getTheme().mode).toBe('dark');
    });
  });

  describe('rendering', () => {
    it('should render children', () => {
      render(
        <ThemeProvider>
          <div data-testid="child">Test Child</div>
        </ThemeProvider>,
      );

      expect(screen.getByTestId('child')).toBeDefined();
      expect(screen.getByText('Test Child')).toBeDefined();
    });
  });
});
