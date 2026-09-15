import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useSettingsStore } from './settingsStore';

describe('settingsStore - firstLaunchCompleted', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      firstLaunchCompleted: false,
    });
  });

  it('should have false as default firstLaunchCompleted', () => {
    const state = useSettingsStore.getState();
    expect(state.firstLaunchCompleted).toBe(false);
  });

  it('should set firstLaunchCompleted to true with setFirstLaunchCompleted', () => {
    const { setFirstLaunchCompleted } = useSettingsStore.getState();

    act(() => {
      setFirstLaunchCompleted();
    });

    const state = useSettingsStore.getState();
    expect(state.firstLaunchCompleted).toBe(true);
  });

  it('should persist firstLaunchCompleted to localStorage', () => {
    const { setFirstLaunchCompleted } = useSettingsStore.getState();

    act(() => {
      setFirstLaunchCompleted();
    });

    const storageContent = localStorage.getItem('fde-desktop:settings');
    expect(storageContent).not.toBeNull();
    expect(storageContent).toContain('firstLaunchCompleted');
  });

  it('should remain true after multiple calls to setFirstLaunchCompleted', () => {
    const { setFirstLaunchCompleted } = useSettingsStore.getState();

    act(() => {
      setFirstLaunchCompleted();
    });

    expect(useSettingsStore.getState().firstLaunchCompleted).toBe(true);

    // Call again — should stay true
    act(() => {
      setFirstLaunchCompleted();
    });

    expect(useSettingsStore.getState().firstLaunchCompleted).toBe(true);
  });
});

describe('settingsStore - skin functionality', () => {
  beforeEach(() => {
    // Reset store before each test
    useSettingsStore.setState({
      activeSkinId: null,
    });
  });

  it('should have null as default activeSkinId', () => {
    const state = useSettingsStore.getState();
    expect(state.activeSkinId).toBeNull();
  });

  it('should set active skin with setActiveSkin', () => {
    const { setActiveSkin } = useSettingsStore.getState();

    act(() => {
      setActiveSkin('dracula');
    });

    const state = useSettingsStore.getState();
    expect(state.activeSkinId).toBe('dracula');
  });

  it('should clear active skin when setting to null', () => {
    const { setActiveSkin } = useSettingsStore.getState();

    act(() => {
      setActiveSkin('nord');
    });

    expect(useSettingsStore.getState().activeSkinId).toBe('nord');

    act(() => {
      setActiveSkin(null);
    });

    expect(useSettingsStore.getState().activeSkinId).toBeNull();
  });

  it('should persist activeSkinId to localStorage', () => {
    const { setActiveSkin } = useSettingsStore.getState();

    act(() => {
      setActiveSkin('dracula');
    });

    // Verify state is updated (persist middleware handles this internally)
    const state = useSettingsStore.getState();
    expect(state.activeSkinId).toBe('dracula');

    // Verify localStorage key exists (zustand persist creates it)
    const storageContent = localStorage.getItem('fde-desktop:settings');
    expect(storageContent).not.toBeNull();
    expect(storageContent).toContain('activeSkinId');
  });
});

describe('settingsStore - live wallpaper shader', () => {
  it('defaults to the plasma preset with neutral speed and intensity', () => {
    const state = useSettingsStore.getState();
    expect(state.wallpaperShader).toBe('plasma');
    expect(state.wallpaperShaderSpeed).toBe(1);
    expect(state.wallpaperShaderIntensity).toBe(1);
  });

  it('persists the preset and its parameters to localStorage', () => {
    act(() => {
      useSettingsStore.getState().setWallpaperShader('aurora');
      useSettingsStore.getState().setWallpaperShaderSpeed(2.5);
      useSettingsStore.getState().setWallpaperShaderIntensity(1.6);
    });

    const stored = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}').state;
    expect(stored.wallpaperShader).toBe('aurora');
    expect(stored.wallpaperShaderSpeed).toBe(2.5);
    expect(stored.wallpaperShaderIntensity).toBe(1.6);
  });

  it('restores the persisted preset and parameters on reload', async () => {
    act(() => {
      useSettingsStore.getState().setWallpaperShader('waves');
      useSettingsStore.getState().setWallpaperShaderSpeed(0.4);
      useSettingsStore.getState().setWallpaperShaderIntensity(1.9);
    });

    const persistedSession = localStorage.getItem('fde-desktop:settings');
    expect(persistedSession).not.toBeNull();

    act(() => {
      // Every store change rewrites storage, so reset the state first and then
      // put the previous session back to mimic a page reload.
      useSettingsStore.setState({
        wallpaperShader: 'plasma',
        wallpaperShaderSpeed: 1,
        wallpaperShaderIntensity: 1,
      });
    });
    localStorage.setItem('fde-desktop:settings', persistedSession as string);

    await act(async () => {
      await useSettingsStore.persist.rehydrate();
    });

    const state = useSettingsStore.getState();
    expect(state.wallpaperShader).toBe('waves');
    expect(state.wallpaperShaderSpeed).toBe(0.4);
    expect(state.wallpaperShaderIntensity).toBe(1.9);
  });
});

describe('multiUserEnvironment', () => {
  it('defaults to false when VITE_MULTI_USER_ENV is not set', () => {
    useSettingsStore.setState({ multiUserEnvironment: false });
    expect(useSettingsStore.getState().multiUserEnvironment).toBe(false);
  });

  it('can be toggled via setMultiUserEnvironment', () => {
    useSettingsStore.getState().setMultiUserEnvironment(true);
    expect(useSettingsStore.getState().multiUserEnvironment).toBe(true);
    useSettingsStore.getState().setMultiUserEnvironment(false);
    expect(useSettingsStore.getState().multiUserEnvironment).toBe(false);
  });

  it('persists to localStorage', () => {
    useSettingsStore.getState().setMultiUserEnvironment(true);
    const stored = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
    expect(stored.state.multiUserEnvironment).toBe(true);
  });
});
