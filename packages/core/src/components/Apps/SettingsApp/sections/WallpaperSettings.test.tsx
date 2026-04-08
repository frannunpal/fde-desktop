// @vitest-environment jsdom
import '../../../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import WallpaperSettings from './WallpaperSettings';
import { DEFAULT_GRADIENT_CSS } from '../../../../constants/wallpaper';
import 'fake-indexeddb/auto';

const theme = createTheme({});

const mockSettingsStore = {
  wallpaper: null,
  wallpaperModule: 'gradient',
  setWallpaper: vi.fn(),
  setWallpaperModule: vi.fn(),
};

// Note: react-i18next is mocked globally by jsdom-setup with namespace prefixing.
// Keys in this file use the 'settings' namespace: t('wallpaper.x') → 'settings:wallpaper.x'

vi.mock('../../../../stores/settingsStore', () => ({
  useSettingsStore: (selector: (s: typeof mockSettingsStore) => unknown) =>
    selector(mockSettingsStore),
}));

vi.mock('../../../Shared/SettingsSection/SettingsSection', () => ({
  default: ({ children }: { children: React.ReactNode; title: string }) => (
    <div data-testid="settings-section">{children}</div>
  ),
}));

vi.mock('./WPModule/StaticWallpaperModule', () => ({
  default: () => <div data-testid="static-module">StaticModule</div>,
}));

vi.mock('./WPModule/GradientWallpaperModule', () => ({
  default: () => <div data-testid="gradient-module">GradientModule</div>,
}));

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

describe('WallpaperSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders SegmentedControl with static image and gradient options', () => {
    render(<WallpaperSettings />, { wrapper: Wrapper });
    expect(screen.getByText('settings:wallpaper.staticImage')).toBeInTheDocument();
    expect(screen.getByText('settings:wallpaper.gradient')).toBeInTheDocument();
  });

  it('renders reset button', () => {
    render(<WallpaperSettings />, { wrapper: Wrapper });
    expect(screen.getByText('settings:wallpaper.resetToDefault')).toBeInTheDocument();
  });

  it('renders StaticWallpaperModule when module is default', () => {
    mockSettingsStore.wallpaperModule = 'default';
    render(<WallpaperSettings />, { wrapper: Wrapper });
    expect(screen.getByTestId('static-module')).toBeInTheDocument();
  });

  it('renders GradientWallpaperModule when module is gradient', () => {
    mockSettingsStore.wallpaperModule = 'gradient';
    render(<WallpaperSettings />, { wrapper: Wrapper });
    expect(screen.getByTestId('gradient-module')).toBeInTheDocument();
  });

  it('reset button sets wallpaper to DEFAULT_GRADIENT_CSS and module to gradient', () => {
    mockSettingsStore.wallpaperModule = 'default';
    render(<WallpaperSettings />, { wrapper: Wrapper });

    const resetButton = screen.getByText('settings:wallpaper.resetToDefault');
    fireEvent.click(resetButton);

    expect(mockSettingsStore.setWallpaper).toHaveBeenCalledWith(DEFAULT_GRADIENT_CSS);
    expect(mockSettingsStore.setWallpaperModule).toHaveBeenCalledWith('gradient');
  });
});
