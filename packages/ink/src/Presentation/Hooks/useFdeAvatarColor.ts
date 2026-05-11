import { useMemo } from 'react';
import { useSettingsStore, PRESET_COLORS } from '@fde-desktop/fde-core';
import type { CustomThemeColors } from '@fde-desktop/fde-core';

// Speaker ID to color index mapping for consistent colors
const SPEAKER_COLOR_MAP: Record<string, number> = {
  Narrator: 0,
  Harris: 1,
  Hooper: 2,
  McKinley: 3,
  // Can be extended dynamically
};

/**
 * Hook that returns a function to get dynamic avatar colors
 * based on CustomThemeColors or PRESET_COLORS.
 *
 * @returns A function that takes a speakerId and returns a color string
 */
export function useFdeAvatarColor(): (speakerId: string) => string {
  const customColors = useSettingsStore((state) => state.customThemeColors);

  return useMemo(() => {
    return (speakerId: string): string => {
      // Get consistent index based on speaker
      const colorIndex =
        SPEAKER_COLOR_MAP[speakerId] ??
        (speakerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) %
          PRESET_COLORS.length);

      // If custom colors exist, use them based on type rotation
      if (customColors) {
        const colorKeys: (keyof CustomThemeColors)[] = ['taskbar', 'window', 'accent'];
        const keyIndex = colorIndex % colorKeys.length;
        return customColors[colorKeys[keyIndex]];
      }

      // Fallback to PRESET_COLORS
      return PRESET_COLORS[colorIndex % PRESET_COLORS.length];
    };
  }, [customColors]);
}