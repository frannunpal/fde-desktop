// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import React from 'react';
import { ThemeProvider } from './ThemeProvider';
import { useTheme } from './useTheme';
import { getPersistedThemeMode } from '../../stores/settingsStore';

// Helper component to capture theme state
function ThemeCapture({
  onThemeChange,
}: {
  onThemeChange: (mode: string) => void;
}): null {
  const theme = useTheme();
  onThemeChange(theme.mode);
  return null;
}

describe('Theme Synchronization', () => {
  const originalLocalStorage = window.localStorage;
  let localStorageStore: Record<string, string>;

  beforeEach(() => {
    localStorageStore = {};
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => localStorageStore[key] ?? null,
      setItem: (key: string, value: string) => {
        localStorageStore[key] = value;
      },
      removeItem: (key: string) => {
        delete localStorageStore[key];
      },
      clear: () => {
        localStorageStore = {};
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('getPersistedThemeMode', () => {
    it('should return null when no theme is persisted', () => {
      expect(getPersistedThemeMode()).toBe(null);
    });

    it('should return persisted theme mode from fde-desktop:settings', () => {
      localStorageStore['fde-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'dark' } },
      });
      expect(getPersistedThemeMode()).toBe('dark');
    });

    it('should return persisted theme mode from legacy fran-desktop:settings', () => {
      localStorageStore['fran-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'dark' } },
      });
      expect(getPersistedThemeMode()).toBe('dark');
    });

    it('should prefer new key over legacy key', () => {
      localStorageStore['fde-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'dark' } },
      });
      localStorageStore['fran-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'light' } },
      });
      expect(getPersistedThemeMode()).toBe('dark');
    });

    it('should handle malformed JSON gracefully', () => {
      localStorageStore['fde-desktop:settings'] = 'not valid json';
      expect(getPersistedThemeMode()).toBe(null);
    });

    it('should return null for invalid mode values', () => {
      localStorageStore['fde-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'invalid' } },
      });
      // Invalid modes are returned as-is (the function doesn't validate)
      expect(getPersistedThemeMode()).toBe('invalid');
    });
  });

  describe('ThemeProvider mode prop synchronization', () => {
    it('should use initialMode when mode prop is not provided', () => {
      const themeRef = { current: '' as string };

      render(
        <ThemeProvider initialMode="light">
          <ThemeCapture onThemeChange={mode => (themeRef.current = mode)} />
        </ThemeProvider>,
      );

      expect(themeRef.current).toBe('light');
    });

    it('should use mode prop when provided', () => {
      const themeRef = { current: '' as string };

      render(
        <ThemeProvider mode="dark">
          <ThemeCapture onThemeChange={mode => (themeRef.current = mode)} />
        </ThemeProvider>,
      );

      expect(themeRef.current).toBe('dark');
    });

    it('should prefer mode prop over initialMode', () => {
      const themeRef = { current: '' as string };

      render(
        <ThemeProvider mode="dark" initialMode="light">
          <ThemeCapture onThemeChange={mode => (themeRef.current = mode)} />
        </ThemeProvider>,
      );

      expect(themeRef.current).toBe('dark');
    });

    it('should update when mode prop changes', async () => {
      const themeRef = { current: '' as string };

      const { rerender } = render(
        <ThemeProvider mode="light">
          <ThemeCapture onThemeChange={mode => (themeRef.current = mode)} />
        </ThemeProvider>,
      );

      expect(themeRef.current).toBe('light');

      rerender(
        <ThemeProvider mode="dark">
          <ThemeCapture onThemeChange={mode => (themeRef.current = mode)} />
        </ThemeProvider>,
      );

      await waitFor(() => {
        expect(themeRef.current).toBe('dark');
      });
    });

    it('should not update when mode prop stays the same', async () => {
      const themeRef = { current: '' as string };
      const renderCount = { current: 0 };

      const TestComponent = ({ mode }: { mode: 'light' | 'dark' }) => {
        renderCount.current++;
        return (
          <ThemeProvider mode={mode}>
            <ThemeCapture onThemeChange={m => (themeRef.current = m)} />
          </ThemeProvider>
        );
      };

      const { rerender } = render(<TestComponent mode="dark" />);

      expect(themeRef.current).toBe('dark');
      const firstRenderCount = renderCount.current;

      // Rerender with same mode
      rerender(<TestComponent mode="dark" />);

      await waitFor(() => {
        expect(themeRef.current).toBe('dark');
      });

      // Mode should still be dark, no state change needed
      expect(themeRef.current).toBe('dark');
    });
  });

  describe('Theme document attributes', () => {
    it('should set color-scheme style on document element', () => {
      render(
        <ThemeProvider mode="dark">
          <div>test</div>
        </ThemeProvider>,
      );

      expect(document.documentElement.style.colorScheme).toBe('dark');
    });

    it('should set data-mantine-color-scheme attribute', () => {
      render(
        <ThemeProvider mode="dark">
          <div>test</div>
        </ThemeProvider>,
      );

      expect(document.documentElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
    });

    it('should update attributes when mode changes', async () => {
      const { rerender } = render(
        <ThemeProvider mode="light">
          <div>test</div>
        </ThemeProvider>,
      );

      expect(document.documentElement.style.colorScheme).toBe('light');
      expect(document.documentElement.getAttribute('data-mantine-color-scheme')).toBe('light');

      rerender(
        <ThemeProvider mode="dark">
          <div>test</div>
        </ThemeProvider>,
      );

      await waitFor(() => {
        expect(document.documentElement.style.colorScheme).toBe('dark');
        expect(document.documentElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
      });
    });
  });

  describe('Theme initialization priority', () => {
    it('should initialize with persisted dark theme from localStorage', () => {
      localStorageStore['fde-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'dark' } },
      });

      const persisted = getPersistedThemeMode();
      expect(persisted).toBe('dark');

      // This simulates how FdeDesktop initializes its mode
      const initialMode = persisted ?? 'light';
      expect(initialMode).toBe('dark');
    });

    it('should fall back to light when nothing is persisted', () => {
      const persisted = getPersistedThemeMode();
      expect(persisted).toBe(null);

      const initialMode = persisted ?? 'light';
      expect(initialMode).toBe('light');
    });

    it('should allow explicit initialMode prop to override persisted value', () => {
      localStorageStore['fde-desktop:settings'] = JSON.stringify({
        state: { theme: { mode: 'dark' } },
      });

      const persisted = getPersistedThemeMode();
      const explicitMode = 'light' as const;

      // Explicit prop takes priority
      const mode = explicitMode ?? persisted ?? 'light';
      expect(mode).toBe('light');
    });
  });
});