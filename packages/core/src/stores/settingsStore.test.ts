import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useSettingsStore } from './settingsStore';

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
