import { useEffect } from 'react';
import type { ThemeMode } from '../interfaces';
import { useSettingsStore } from '../stores/settingsStore';

const getSystemMode = (): ThemeMode =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';

export const useSystemTheme = (): void => {
  const applySystemTheme = useSettingsStore(state => state.applySystemTheme);
  const themeSetManually = useSettingsStore(state => state.themeSetManually);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!themeSetManually) {
      applySystemTheme(getSystemMode());
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      if (!useSettingsStore.getState().themeSetManually) {
        applySystemTheme(e.matches ? 'dark' : 'light');
      }
    };

    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [applySystemTheme, themeSetManually]);
};
