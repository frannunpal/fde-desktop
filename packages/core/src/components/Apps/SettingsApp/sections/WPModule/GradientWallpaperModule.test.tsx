// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import GradientWallpaperModule from './GradientWallpaperModule';
import 'fake-indexeddb/auto';

const theme = createTheme({});

const mockSetWallpaper = vi.fn();
const mockSetWallpaperHasNoise = vi.fn();
const mockSetWallpaperNoiseOpacity = vi.fn();

vi.mock('../../../../../stores/settingsStore', () => ({
  useSettingsStore: vi.fn(selector => {
    const mockState = {
      wallpaper: null as string | null,
      wallpaperHasNoise: true,
      wallpaperNoiseOpacity: 30,
      setWallpaper: mockSetWallpaper,
      setWallpaperHasNoise: mockSetWallpaperHasNoise,
      setWallpaperNoiseOpacity: mockSetWallpaperNoiseOpacity,
    };
    return selector(mockState);
  }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

vi.mock('../../../../Shared/GradientPicker', () => ({
  GradientPicker: ({ value, onChange }: { value: string; onChange: (css: unknown) => void }) => {
    return (
      <div
        data-testid="gradient-picker"
        data-value={value}
        onClick={() =>
          onChange({
            wallpaperCSS: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            hasNoise: false,
            noiseOpacity: 30,
          })
        }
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
  });

  it('renders GradientPicker', () => {
    render(<GradientWallpaperModule />, { wrapper: Wrapper });
    expect(screen.getByTestId('gradient-picker')).toBeInTheDocument();
  });

  it('calls setWallpaper on gradient change', async () => {
    render(<GradientWallpaperModule />, { wrapper: Wrapper });
    screen.getByTestId('gradient-picker').click();
    expect(mockSetWallpaper).toHaveBeenCalledWith(
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    );
    expect(mockSetWallpaperHasNoise).toHaveBeenCalledWith(false);
    expect(mockSetWallpaperNoiseOpacity).toHaveBeenCalledWith(30);
  });
});
