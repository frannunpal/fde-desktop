import { useMemo } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { getSkinById } from '../../skins';
import { getWindowControls } from '../Shared/WindowControlStyles';
import type { WindowControlsOverride, WindowControlStyle } from '../../interfaces';

/**
 * Hook to get the currently active skin.
 * Returns null if no skin is active (use base theme).
 */
export function useSkin() {
  const activeSkinId = useSettingsStore(state => state.activeSkinId);
  return getSkinById(activeSkinId);
}

/**
 * Hook to get the resolved window controls for the current style setting.
 * The window control style is fully independent of the active color skin.
 */
export function useWindowControls(): WindowControlsOverride | undefined {
  const windowControlStyle = useSettingsStore(state => state.windowControlStyle);

  return useMemo(() => {
    return getWindowControls(windowControlStyle);
  }, [windowControlStyle]);
}

/**
 * Get the effective window control style.
 */
export function useWindowControlStyle(): WindowControlStyle {
  return useSettingsStore(state => state.windowControlStyle);
}
