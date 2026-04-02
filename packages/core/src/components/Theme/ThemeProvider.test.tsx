import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ThemeProvider, useTheme, useThemeContext } from './ThemeProvider';
import type { FdeTheme } from '../../interfaces/IThemeProvider';

describe('ThemeProvider', () => {
  describe('default values', () => {
    it('should provide light theme by default', () => {
      let capturedTheme: FdeTheme | undefined;

      const ThemeCapture = (): null => {
        capturedTheme = useTheme();
        return null;
      };

      render(
        <ThemeProvider>
          <ThemeCapture />
        </ThemeProvider>,
      );

      expect(capturedTheme!.mode).toBe('light');
      expect(capturedTheme!.colors.accent).toBe('#339af0');
    });

    it('should use initialMode when provided', () => {
      let capturedTheme: FdeTheme | undefined;

      const ThemeCapture = (): null => {
        capturedTheme = useTheme();
        return null;
      };

      render(
        <ThemeProvider initialMode="dark">
          <ThemeCapture />
        </ThemeProvider>,
      );

      expect(capturedTheme!.mode).toBe('dark');
      expect(capturedTheme!.colors.accent).toBe('#4dabf7');
    });
  });

  describe('theme merging', () => {
    it('should merge partial theme with defaults', () => {
      let capturedTheme: FdeTheme | undefined;

      const ThemeCapture = (): null => {
        capturedTheme = useTheme();
        return null;
      };

      render(
        <ThemeProvider
          theme={{
            colors: { accent: '#ff0000' },
          }}
        >
          <ThemeCapture />
        </ThemeProvider>,
      );

      expect(capturedTheme!.colors.accent).toBe('#ff0000');
      expect(capturedTheme!.window.borderRadius).toBe('8px');
    });

    it('should merge nested objects correctly', () => {
      let capturedTheme: FdeTheme | undefined;

      const ThemeCapture = (): null => {
        capturedTheme = useTheme();
        return null;
      };

      render(
        <ThemeProvider
          theme={{
            window: {
              borderRadius: '16px',
              headerHeight: 60,
            },
          }}
        >
          <ThemeCapture />
        </ThemeProvider>,
      );

      expect(capturedTheme!.window.borderRadius).toBe('16px');
      expect(capturedTheme!.window.headerHeight).toBe(60);
      expect(capturedTheme!.window.minWidth).toBe(400);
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
      let themeContext: ReturnType<typeof useThemeContext> | undefined;

      const ThemeCapture = (): null => {
        themeContext = useThemeContext();
        return null;
      };

      render(
        <ThemeProvider>
          <ThemeCapture />
        </ThemeProvider>,
      );

      expect(themeContext!.getTheme().mode).toBe('light');

      act(() => {
        themeContext!.setMode('dark');
      });

      expect(themeContext!.getTheme().mode).toBe('dark');
    });
  });

  describe('rendering', () => {
    it('should render children', () => {
      render(
        <ThemeProvider>
          <div data-testid="child">Test Child</div>
        </ThemeProvider>,
      );

      expect(screen.getByTestId('child')).toBeInTheDocument();
      expect(screen.getByText('Test Child')).toBeInTheDocument();
    });
  });
});
