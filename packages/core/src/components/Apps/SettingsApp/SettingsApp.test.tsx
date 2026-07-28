// @vitest-environment jsdom
import '../../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import 'fake-indexeddb/auto';

const theme = createTheme({});

// --- Mocks ---

const mockSettingsStore = {
  wallpaper: null as string | null,
  wallpaperModule: 'gradient',
  theme: { mode: 'dark' as const },
  font: 'Inter',
  fontSize: 14,
  launcherIcon: 'FcSettings',
  customThemeColors: null,
  animationDuration: 0.3,
  activeSkinId: null,
  windowControlStyle: 'default' as const,
  setWallpaper: vi.fn(),
  setWallpaperModule: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  setLauncherIcon: vi.fn(),
  setCustomThemeColors: vi.fn(),
  setThemeMode: vi.fn(),
  setThemeAutomatic: vi.fn(),
  setAnimationDuration: vi.fn(),
  setActiveSkin: vi.fn(),
  setWindowControlStyle: vi.fn(),
};

const mockDesktopStore = {
  windows: [] as { id: string; content: string }[],
};

const mockSettingsAppStore = {
  reset: vi.fn(),
  setIsDirty: vi.fn(),
  getIsDirty: vi.fn(() => false),
};

vi.mock('../../../stores/settingsStore', () => ({
  useSettingsStore: (selector: (s: typeof mockSettingsStore) => unknown) =>
    selector(mockSettingsStore),
  pauseSettingsPersist: vi.fn(),
  resumeSettingsPersist: vi.fn(),
}));

vi.mock('../../../stores/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockDesktopStore) => unknown) =>
    selector(mockDesktopStore),
}));

vi.mock('./settingsAppStore', () => ({
  useSettingsAppStore: Object.assign(
    (selector: (s: typeof mockSettingsAppStore) => unknown) => selector(mockSettingsAppStore),
    { getState: () => mockSettingsAppStore },
  ),
}));

vi.mock('../../../hooks/useCloseInterceptor', () => ({
  useCloseInterceptor: vi.fn(),
}));

vi.mock('./sections/WallpaperSettings', () => ({
  default: () => <div data-testid="section-wallpaper">Wallpaper</div>,
}));

vi.mock('./sections/SkinsSettings', () => ({
  default: () => <div data-testid="section-skins">Skins</div>,
}));

vi.mock('./sections/AppearanceSettings', () => ({
  default: () => <div data-testid="section-appearance">Appearance</div>,
}));

vi.mock('./sections/LauncherSettings', () => ({
  default: () => <div data-testid="section-launcher">Launcher</div>,
}));

vi.mock('./sections/FontSettings', () => ({
  default: () => <div data-testid="section-font">Font</div>,
}));

vi.mock('./sections/LanguageSettings', () => ({
  default: () => <div data-testid="section-language">Language</div>,
}));

vi.mock('./sections/SoundSettings', () => ({
  default: () => <div data-testid="section-sound">Sound</div>,
}));

vi.mock('./sections/ResetSettings', () => ({
  default: () => <div data-testid="section-reset">Reset</div>,
}));

// ---

import SettingsApp from './SettingsApp';

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

describe('SettingsApp — initialSection routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDesktopStore.windows = [];
  });

  it('renders overview (all sections) when no initialSection is provided', () => {
    render(
      <Wrapper>
        <SettingsApp window={{ id: 'win-1', content: 'settings' } as any} />
      </Wrapper>,
    );

    // Should show the overview grid with section cards, not a specific section
    expect(screen.queryByTestId('section-wallpaper')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Wallpaper settings' })).toBeInTheDocument();
  });

  it('navigates directly to wallpaper section when initialSection=wallpaper', () => {
    render(
      <Wrapper>
        <SettingsApp
          window={
            {
              id: 'win-1',
              content: 'settings',
              contentData: { initialSection: 'wallpaper' },
            } as any
          }
        />
      </Wrapper>,
    );

    // Should show the wallpaper section, not the overview cards
    expect(screen.getByTestId('section-wallpaper')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Open Wallpaper settings' }),
    ).not.toBeInTheDocument();
  });

  it('navigates directly to skins section when initialSection=skins', () => {
    render(
      <Wrapper>
        <SettingsApp
          window={
            {
              id: 'win-1',
              content: 'settings',
              contentData: { initialSection: 'skins' },
            } as any
          }
        />
      </Wrapper>,
    );

    expect(screen.getByTestId('section-skins')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Open Wallpaper settings' }),
    ).not.toBeInTheDocument();
  });

  it('navigates directly to appearance section when initialSection=appearance', () => {
    render(
      <Wrapper>
        <SettingsApp
          window={
            {
              id: 'win-1',
              content: 'settings',
              contentData: { initialSection: 'appearance' },
            } as any
          }
        />
      </Wrapper>,
    );

    expect(screen.getByTestId('section-appearance')).toBeInTheDocument();
  });

  it('falls back to overview when initialSection is an unknown value', () => {
    render(
      <Wrapper>
        <SettingsApp
          window={
            {
              id: 'win-1',
              content: 'settings',
              contentData: { initialSection: 'nonexistent' },
            } as any
          }
        />
      </Wrapper>,
    );

    // Unknown section id → no matching component → overview with section cards
    expect(screen.getByRole('button', { name: 'Open Wallpaper settings' })).toBeInTheDocument();
  });

  it('renders overview when window is undefined (no contentData)', () => {
    render(
      <Wrapper>
        <SettingsApp />
      </Wrapper>,
    );

    expect(screen.getByRole('button', { name: 'Open Wallpaper settings' })).toBeInTheDocument();
  });
});
