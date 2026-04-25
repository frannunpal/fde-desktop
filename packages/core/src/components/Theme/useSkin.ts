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
 * Hook to get the resolved window controls for the active skin.
 * Resolution order:
 * 1. settings.windowControlStyle override (user preference)
 * 2. skin.windowControls (custom render functions)
 * 3. getWindowControls(skin.windowControlStyle) (predefined styles)
 * 4. default controls (if no skin)
 */
export function useWindowControls(): WindowControlsOverride | undefined {
  const skin = useSkin();
  const windowControlStyleOverride = useSettingsStore(state => state.windowControlStyle);

  return useMemo(() => {
    // 1. User has explicit style override in settings
    if (windowControlStyleOverride) {
      return getWindowControls(windowControlStyleOverride);
    }

    // 2. Skin has custom windowControls render functions
    if (skin?.windowControls) {
      return skin.windowControls;
    }

    // 3. Skin has a predefined style
    if (skin?.windowControlStyle) {
      return getWindowControls(skin.windowControlStyle);
    }

    // 4. No skin or no overrides - return undefined to use default
    return undefined;
  }, [skin, windowControlStyleOverride]);
}

/**
 * Get the effective window control style (for display purposes).
 * Returns the active style name, or 'default' if none set.
 */
export function useWindowControlStyle(): WindowControlStyle {
  const windowControlStyleOverride = useSettingsStore(state => state.windowControlStyle);
  const skin = useSkin();

  if (windowControlStyleOverride) {
    return windowControlStyleOverride;
  }

  return skin?.windowControlStyle ?? 'default';
}
