import { useMemo, lazy, Suspense } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useTheme } from '../Theme/useTheme';
import { WindowButtonRegistryProvider } from '../../hooks/useWindowButtonRegistry';
import { FdeContext } from '../FdeProvider/FdeContext';

const FdeDesktopContent = lazy(() => import('./FdeDesktopContent'));

function FdeDesktopInner({
  children,
  isReady,
  error,
  defaultWallpaper,
  initialApp,
  prefetchLoaders,
}: {
  children?: React.ReactNode;
  isReady: boolean;
  error: Error | null;
  defaultWallpaper?: string;
  initialApp?: string;
  prefetchLoaders?: Array<{ id: string; loader: () => Promise<unknown> }>;
}): React.ReactElement {
  const themeValue = useTheme();
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const toggleTheme = useSettingsStore(state => state.toggleTheme);

  const contextValue = useMemo(
    () => ({
      fs: isReady ? null : null,
      isReady,
      error,
      theme: themeValue,
      setThemeMode,
      toggleTheme,
    }),
    [isReady, error, themeValue, setThemeMode, toggleTheme],
  );

  if (children) {
    return (
      <WindowButtonRegistryProvider>
        <FdeContext.Provider value={contextValue}>{children}</FdeContext.Provider>
      </WindowButtonRegistryProvider>
    );
  }

  return (
    <WindowButtonRegistryProvider>
      <FdeContext.Provider value={contextValue}>
        <Suspense fallback={null}>
          <FdeDesktopContent
            defaultWallpaper={defaultWallpaper}
            initialApp={initialApp}
            prefetchLoaders={prefetchLoaders}
          />
        </Suspense>
      </FdeContext.Provider>
    </WindowButtonRegistryProvider>
  );
}

export default FdeDesktopInner;
