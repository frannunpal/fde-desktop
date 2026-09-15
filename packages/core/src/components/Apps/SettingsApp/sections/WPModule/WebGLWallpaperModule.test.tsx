// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import WebGLWallpaperModule from './WebGLWallpaperModule';
import type { WallpaperShaderPreset } from '../../../../../interfaces/ISettingsState';

const theme = createTheme({});

const mockSettingsStore = {
  wallpaperShader: 'plasma' as WallpaperShaderPreset,
  wallpaperShaderSpeed: 1,
  wallpaperShaderIntensity: 1,
  setWallpaperShader: vi.fn(),
  setWallpaperShaderSpeed: vi.fn(),
  setWallpaperShaderIntensity: vi.fn(),
};

// Note: react-i18next is mocked globally by jsdom-setup with namespace prefixing,
// so keys used here resolve as 'settings:wallpaper.x'.
vi.mock('../../../../../stores/settingsStore', () => ({
  useSettingsStore: (selector: (state: typeof mockSettingsStore) => unknown) =>
    selector(mockSettingsStore),
}));

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockSettingsStore.wallpaperShader = 'plasma';
  mockSettingsStore.wallpaperShaderSpeed = 1;
  mockSettingsStore.wallpaperShaderIntensity = 1;
  // jsdom has no WebGL: the preview canvas falls back to its gradient poster.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('WebGLWallpaperModule', () => {
  it('renders every shader preset and the live preview', () => {
    render(<WebGLWallpaperModule />, { wrapper: Wrapper });

    expect(screen.getByTestId('webgl-module')).toBeInTheDocument();
    expect(screen.getByTestId('webgl-wallpaper')).toBeInTheDocument();
    expect(screen.getByText('settings:wallpaper.shaderPresets.plasma')).toBeInTheDocument();
    expect(screen.getByText('settings:wallpaper.shaderPresets.aurora')).toBeInTheDocument();
    expect(screen.getByText('settings:wallpaper.shaderPresets.waves')).toBeInTheDocument();
  });

  it('stores the selected preset', () => {
    render(<WebGLWallpaperModule />, { wrapper: Wrapper });

    fireEvent.click(screen.getByText('settings:wallpaper.shaderPresets.aurora'));

    expect(mockSettingsStore.setWallpaperShader).toHaveBeenCalledWith('aurora');
  });

  it('stores speed changes made through the slider', () => {
    render(<WebGLWallpaperModule />, { wrapper: Wrapper });

    const speedSlider = screen.getByRole('slider', { name: 'settings:wallpaper.shaderSpeed' });
    fireEvent.keyDown(speedSlider, { key: 'ArrowRight' });

    expect(mockSettingsStore.setWallpaperShaderSpeed).toHaveBeenCalledWith(1.1);
  });

  it('stores intensity changes made through the slider', () => {
    render(<WebGLWallpaperModule />, { wrapper: Wrapper });

    const intensitySlider = screen.getByRole('slider', {
      name: 'settings:wallpaper.shaderIntensity',
    });
    fireEvent.keyDown(intensitySlider, { key: 'ArrowLeft' });

    expect(mockSettingsStore.setWallpaperShaderIntensity).toHaveBeenCalledWith(0.95);
  });
});
