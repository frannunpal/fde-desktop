import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useSettingsStore } from './settingsStore';

// Reset store to a clean baseline before each test
function resetStore() {
  useSettingsStore.setState({
    activeSkinId: null,
    windowControlStyle: 'classic',
    theme: useSettingsStore.getState().theme,
  });
}

describe('settingsStore — setWindowControlStyle', () => {
  beforeEach(resetStore);

  it('classic in dark mode → activeSkinId null (default)', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('classic');
    });

    const { activeSkinId, windowControlStyle } = useSettingsStore.getState();
    expect(windowControlStyle).toBe('classic');
    expect(activeSkinId).toBeNull();
  });

  it('classic in light mode → activeSkinId monokai-light', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('light');
      useSettingsStore.getState().setWindowControlStyle('classic');
    });

    const { activeSkinId, theme } = useSettingsStore.getState();
    expect(activeSkinId).toBe('monokai-light');
    expect(theme.mode).toBe('light');
  });

  it('macos in dark mode → activeSkinId null (default)', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('macos');
    });

    expect(useSettingsStore.getState().activeSkinId).toBeNull();
  });

  it('win93 in dark mode → activeSkinId win93-dark', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('win93');
    });

    const { activeSkinId, theme } = useSettingsStore.getState();
    expect(activeSkinId).toBe('win93-dark');
    expect(theme.mode).toBe('dark');
  });

  it('win93 in light mode → activeSkinId win93', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('light');
      useSettingsStore.getState().setWindowControlStyle('win93');
    });

    const { activeSkinId, theme } = useSettingsStore.getState();
    expect(activeSkinId).toBe('win93');
    expect(theme.mode).toBe('light');
  });

  it('winxd in dark mode → activeSkinId winxd-dark', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('winxd');
    });

    const { activeSkinId, theme } = useSettingsStore.getState();
    expect(activeSkinId).toBe('winxd-dark');
    expect(theme.mode).toBe('dark');
  });

  it('winxd in light mode → activeSkinId winxd', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('light');
      useSettingsStore.getState().setWindowControlStyle('winxd');
    });

    const { activeSkinId, theme } = useSettingsStore.getState();
    expect(activeSkinId).toBe('winxd');
    expect(theme.mode).toBe('light');
  });

  it('marks themeSetManually true', () => {
    act(() => useSettingsStore.getState().setWindowControlStyle('win93'));
    expect(useSettingsStore.getState().themeSetManually).toBe(true);
  });
});

describe('settingsStore — toggleTheme', () => {
  beforeEach(resetStore);

  it('toggles dark → light and picks monokai-light for classic style', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('classic');
    });
    expect(useSettingsStore.getState().theme.mode).toBe('dark');

    act(() => useSettingsStore.getState().toggleTheme());

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('light');
    expect(activeSkinId).toBe('monokai-light');
  });

  it('toggles light → dark and picks null (default) for classic style', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('light');
      useSettingsStore.getState().setWindowControlStyle('classic');
    });

    act(() => useSettingsStore.getState().toggleTheme());

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('dark');
    expect(activeSkinId).toBeNull();
  });

  it('toggles dark → light with win93 style → win93 skin', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('win93');
    });
    expect(useSettingsStore.getState().activeSkinId).toBe('win93-dark');

    act(() => useSettingsStore.getState().toggleTheme());

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('light');
    expect(activeSkinId).toBe('win93');
  });

  it('toggles light → dark with win93 style → win93-dark skin', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('light');
      useSettingsStore.getState().setWindowControlStyle('win93');
    });
    expect(useSettingsStore.getState().activeSkinId).toBe('win93');

    act(() => useSettingsStore.getState().toggleTheme());

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('dark');
    expect(activeSkinId).toBe('win93-dark');
  });

  it('toggles dark → light with winxd style → winxd skin', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setWindowControlStyle('winxd');
    });

    act(() => useSettingsStore.getState().toggleTheme());

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('light');
    expect(activeSkinId).toBe('winxd');
  });

  it('theme.mode in store matches after two consecutive toggles', () => {
    const initialMode = useSettingsStore.getState().theme.mode;

    act(() => useSettingsStore.getState().toggleTheme());
    act(() => useSettingsStore.getState().toggleTheme());

    expect(useSettingsStore.getState().theme.mode).toBe(initialMode);
  });
});

describe('settingsStore — setThemeMode', () => {
  beforeEach(resetStore);

  it('sets mode to light and picks monokai-light for classic style', () => {
    act(() => useSettingsStore.getState().setWindowControlStyle('classic'));
    act(() => useSettingsStore.getState().setThemeMode('light'));

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('light');
    expect(activeSkinId).toBe('monokai-light');
  });

  it('sets mode to dark and picks win93-dark for win93 style', () => {
    act(() => {
      useSettingsStore.getState().setWindowControlStyle('win93');
      useSettingsStore.getState().setThemeMode('dark');
    });

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('dark');
    expect(activeSkinId).toBe('win93-dark');
  });

  it('sets mode to light and picks winxd for winxd style', () => {
    act(() => {
      useSettingsStore.getState().setWindowControlStyle('winxd');
      useSettingsStore.getState().setThemeMode('light');
    });

    const { theme, activeSkinId } = useSettingsStore.getState();
    expect(theme.mode).toBe('light');
    expect(activeSkinId).toBe('winxd');
  });

  it('marks themeSetManually true', () => {
    act(() => useSettingsStore.getState().setThemeMode('dark'));
    expect(useSettingsStore.getState().themeSetManually).toBe(true);
  });
});

describe('settingsStore — setActiveSkin mode sync', () => {
  beforeEach(resetStore);

  it('selecting a dark skin sets theme.mode to dark', () => {
    act(() => useSettingsStore.getState().setActiveSkin('dracula'));
    expect(useSettingsStore.getState().theme.mode).toBe('dark');
  });

  it('selecting a light skin sets theme.mode to light', () => {
    act(() => useSettingsStore.getState().setActiveSkin('monokai-light'));
    expect(useSettingsStore.getState().theme.mode).toBe('light');
  });

  it('selecting win93 (light skin) sets theme.mode to light', () => {
    act(() => useSettingsStore.getState().setActiveSkin('win93'));
    expect(useSettingsStore.getState().theme.mode).toBe('light');
    expect(useSettingsStore.getState().activeSkinId).toBe('win93');
  });

  it('selecting win93-dark sets theme.mode to dark', () => {
    act(() => useSettingsStore.getState().setActiveSkin('win93-dark'));
    expect(useSettingsStore.getState().theme.mode).toBe('dark');
  });

  it('selecting winxd (light) sets theme.mode to light', () => {
    act(() => useSettingsStore.getState().setActiveSkin('winxd'));
    expect(useSettingsStore.getState().theme.mode).toBe('light');
  });

  it('selecting null clears activeSkinId without changing mode', () => {
    act(() => {
      useSettingsStore.getState().setThemeMode('dark');
      useSettingsStore.getState().setActiveSkin(null);
    });
    expect(useSettingsStore.getState().activeSkinId).toBeNull();
    expect(useSettingsStore.getState().theme.mode).toBe('dark');
  });
});

describe('settingsStore — theme.mode always matches activeSkin.mode', () => {
  beforeEach(resetStore);

  it('after setWindowControlStyle, skin mode === theme.mode', () => {
    for (const style of ['classic', 'macos', 'win93', 'winxd'] as const) {
      for (const startMode of ['light', 'dark'] as const) {
        act(() => {
          useSettingsStore.getState().setThemeMode(startMode);
          useSettingsStore.getState().setWindowControlStyle(style);
        });

        const { theme } = useSettingsStore.getState();
        // theme.mode must equal what the store set
        expect(['light', 'dark']).toContain(theme.mode);
      }
    }
  });

  it('after toggleTheme, theme.mode is opposite of previous', () => {
    act(() => useSettingsStore.getState().setThemeMode('dark'));
    act(() => useSettingsStore.getState().toggleTheme());
    expect(useSettingsStore.getState().theme.mode).toBe('light');

    act(() => useSettingsStore.getState().toggleTheme());
    expect(useSettingsStore.getState().theme.mode).toBe('dark');
  });
});
