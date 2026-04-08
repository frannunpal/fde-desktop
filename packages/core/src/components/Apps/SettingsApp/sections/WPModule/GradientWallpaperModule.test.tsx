// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import GradientWallpaperModule from './GradientWallpaperModule';
import 'fake-indexeddb/auto';

const theme = createTheme({});

const mockSettingsStore = {
  wallpaper: null as string | null,
  setWallpaper: vi.fn(),
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

vi.mock('../../../../../stores/settingsStore', () => ({
  useSettingsStore: (selector: (s: typeof mockSettingsStore) => unknown) =>
    selector(mockSettingsStore),
}));

let lastReceivedValue: string = '';

vi.mock('../../../../Shared/GradientPicker', () => ({
  GradientPicker: ({ value, onChange }: { value: string; onChange: (css: string) => void }) => {
    lastReceivedValue = value;
    return (
      <div
        data-testid="gradient-picker"
        data-value={value}
        onClick={() => onChange('linear-gradient(135deg, #667eea 0%, #764ba2 100%)')}
      >
        GradientPicker
      </div>
    );
  },
}));

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

describe('GradientWallpaperModule', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.wallpaper = null;
  });

  it('renders GradientPicker', () => {
    render(<GradientWallpaperModule />, { wrapper: Wrapper });
    expect(screen.getByTestId('gradient-picker')).toBeInTheDocument();
  });

  it('calls setWallpaper on gradient change', async () => {
    render(<GradientWallpaperModule />, { wrapper: Wrapper });
    screen.getByTestId('gradient-picker').click();
    expect(mockSettingsStore.setWallpaper).toHaveBeenCalledWith(
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    );
  });

  it('passes current wallpaper value from store to GradientPicker', () => {
    const gradient = 'linear-gradient(90deg, #f00 0%, #00f 100%)';
    mockSettingsStore.wallpaper = gradient;

    render(<GradientWallpaperModule />, { wrapper: Wrapper });

    expect(lastReceivedValue).toBe(gradient);
    expect(screen.getByTestId('gradient-picker')).toHaveAttribute('data-value', gradient);
  });
});
