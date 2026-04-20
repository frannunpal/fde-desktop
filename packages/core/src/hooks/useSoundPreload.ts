import { useEffect, useRef } from 'react';
import { useSettingsStore } from '../stores/settingsStore';
import { useSound } from './useSound';

/**
 * Hook to preload the selected notification sound at app startup.
 * This ensures the first notification plays instantly without delay.
 */
export function useSoundPreload(): void {
  const { preload } = useSound();
  const soundSettings = useSettingsStore(state => state.sound);
  const hasPreloaded = useRef(false);

  useEffect(() => {
    if (hasPreloaded.current) return;
    hasPreloaded.current = true;

    if (!soundSettings.enabled) return;

    const soundToPreload =
      soundSettings.notificationSound === 'custom'
        ? soundSettings.customSoundUrl
        : soundSettings.notificationSound;

    if (soundToPreload) {
      preload(soundToPreload).catch(err => {
        console.warn('[useSoundPreload] Failed to preload notification sound:', err);
      });
    }
  }, [
    soundSettings.enabled,
    soundSettings.notificationSound,
    soundSettings.customSoundUrl,
    preload,
  ]);
}
