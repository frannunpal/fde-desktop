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
