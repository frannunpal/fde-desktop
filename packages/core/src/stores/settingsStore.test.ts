// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { useSettingsStore } from './settingsStore';
import { DEFAULT_GRADIENT_CSS } from '../constants/wallpaper';

describe('settingsStore — wallpaper state', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      wallpaper: DEFAULT_GRADIENT_CSS,
      wallpaperModule: 'gradient',
    });
  });

  it('initial wallpaper is DEFAULT_GRADIENT_CSS', () => {
    const { wallpaper } = useSettingsStore.getState();
    expect(wallpaper).toBe(DEFAULT_GRADIENT_CSS);
  });

  it('initial wallpaperModule is gradient', () => {
    const { wallpaperModule } = useSettingsStore.getState();
    expect(wallpaperModule).toBe('gradient');
  });

  it('setWallpaper updates wallpaper state', () => {
    const { setWallpaper } = useSettingsStore.getState();
    setWallpaper('https://example.com/image.jpg');
    expect(useSettingsStore.getState().wallpaper).toBe('https://example.com/image.jpg');
  });

  it('setWallpaper accepts null to clear wallpaper', () => {
    const { setWallpaper } = useSettingsStore.getState();
    setWallpaper(null);
    expect(useSettingsStore.getState().wallpaper).toBeNull();
  });

  it('setWallpaper accepts idb:// URLs', () => {
    const { setWallpaper } = useSettingsStore.getState();
    setWallpaper('idb://abc123def456');
    expect(useSettingsStore.getState().wallpaper).toBe('idb://abc123def456');
  });

  it('setWallpaper accepts CSS gradient strings', () => {
    const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    const { setWallpaper } = useSettingsStore.getState();
    setWallpaper(gradient);
    expect(useSettingsStore.getState().wallpaper).toBe(gradient);
  });

  it('setWallpaperModule updates wallpaperModule to default', () => {
    const { setWallpaperModule } = useSettingsStore.getState();
    setWallpaperModule('default');
    expect(useSettingsStore.getState().wallpaperModule).toBe('default');
  });

  it('setWallpaperModule updates wallpaperModule to gradient', () => {
    useSettingsStore.setState({ wallpaperModule: 'default' });
    const { setWallpaperModule } = useSettingsStore.getState();
    setWallpaperModule('gradient');
    expect(useSettingsStore.getState().wallpaperModule).toBe('gradient');
  });

  it('setWallpaper does not affect wallpaperModule', () => {
    useSettingsStore.setState({ wallpaperModule: 'gradient' });
    const { setWallpaper } = useSettingsStore.getState();
    setWallpaper('https://example.com/image.jpg');
    expect(useSettingsStore.getState().wallpaperModule).toBe('gradient');
  });

  it('setWallpaperModule does not affect wallpaper', () => {
    const url = 'https://example.com/image.jpg';
    useSettingsStore.setState({ wallpaper: url });
    const { setWallpaperModule } = useSettingsStore.getState();
    setWallpaperModule('default');
    expect(useSettingsStore.getState().wallpaper).toBe(url);
  });
});
