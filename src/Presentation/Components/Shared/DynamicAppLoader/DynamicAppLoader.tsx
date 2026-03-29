import { type FC, useState, useEffect, useCallback, useRef } from 'react';
import { DynamicAppLoadingScreen } from './DynamicAppLoadingScreen';
import { DynamicAppOffline } from './DynamicAppOffline';
import { DynamicAppNotSupported } from './DynamicAppNotSupported';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import type { LoadingProgress } from '@/Shared/Types/LoadingState';
import { fetchAppManifest, type DynamicAppManifest } from '@shared/Constants/dynamicApps';
import { useDynamicAppHMR } from '@shared/Hooks/useDynamicAppHMR';
import { useDynamicAppStore } from '@/Presentation/Store/dynamicAppStore';
import { useNotifications } from '@/Presentation/Hooks/useNotifications';
import { isDocker } from '@shared/Utils/getRuntime';
import { waitForContainer } from '@shared/Utils/waitForContainer';

interface DynamicAppLoaderProps {
  appId: string;
  windowIcon?: string;
  notifyReady?: WindowContentProps['notifyReady'];
}

const INITIAL_PROGRESS: LoadingProgress = {
  state: 'idle',
  progress: 0,
  appName: '',
};

const READY_TIMEOUT = 10000;

export const DynamicAppLoader: FC<DynamicAppLoaderProps> = ({ appId, windowIcon, notifyReady }) => {
  const [progress, setProgress] = useState<LoadingProgress>({
    ...INITIAL_PROGRESS,
    appName: appId,
  });
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const loadAttemptRef = useRef(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const devServerOffline = useDynamicAppStore(state => state.devServerOffline);
  const appState = useDynamicAppStore(state => state.mountedApps[appId]);
  const setAppLoading = useDynamicAppStore(state => state.setAppLoading);
  const setAppLoaded = useDynamicAppStore(state => state.setAppLoaded);
  const setAppError = useDynamicAppStore(state => state.setAppError);
  const clearApp = useDynamicAppStore(state => state.clearApp);
  const { notify } = useNotifications();

  const runtimeIsDocker = isDocker();

  const clearReadyTimeout = useCallback(() => {
    if (readyTimeoutRef.current) {
      clearTimeout(readyTimeoutRef.current);
      readyTimeoutRef.current = null;
    }
  }, []);

  const clearProgressInterval = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  const cleanupApp = useCallback(() => {
    const instance = appState?.instance;
    if (instance && typeof (instance as { unmount: () => void }).unmount === 'function') {
      try {
        (instance as { unmount: () => void }).unmount();
      } catch {
        // Ignore cleanup errors
      }
    }

    // Clean up ALL scripts for this app (not just by ID prefix)
    document.querySelectorAll(`script[src*="/dist-apps/${appId}/"]`).forEach(s => s.remove());
    document.querySelectorAll(`script[id^="app-script-${appId}"]`).forEach(s => s.remove());
  }, [appId, appState?.instance]);

  const loadApp = useCallback(async () => {
    if (!mountedRef.current) return;

    // Prevent double-load in StrictMode
    if (loadAttemptRef.current) {
      return;
    }
    loadAttemptRef.current = true;

    try {
      setProgress(p => ({ ...p, state: 'fetching', progress: 10 }));
      setAppLoading(appId);
      setLoadError(null);

      const manifest = await fetchAppManifest();
      if (!manifest) {
        throw new Error('Apps manifest not found. Make sure apps are built.');
      }

      const appMeta = manifest.apps.find((a: DynamicAppManifest) => a.id === appId);
      if (!appMeta) {
        throw new Error(
          `App '${appId}' not found in manifest. Available apps: ${manifest.apps.map((a: DynamicAppManifest) => a.id).join(', ')}`,
        );
      }

      setProgress(p => ({ ...p, state: 'loading', progress: 30, appName: appMeta.name }));

      progressIntervalRef.current = setInterval(() => {
        if (!mountedRef.current) {
          clearProgressInterval();
          return;
        }
        setProgress(p => ({
          ...p,
          progress: Math.min(p.progress + 5, 90),
        }));
      }, 100);

      try {
        await waitForContainer(`app-container-${appId}`, 5000);
      } catch {
        throw new Error(`Container #app-container-${appId} not found`);
      }

      // Clean up previous scripts BEFORE loading new one
      document.querySelectorAll(`script[src*="/dist-apps/${appId}/"]`).forEach(s => s.remove());
      document.querySelectorAll(`script[id^="app-script-${appId}"]`).forEach(s => s.remove());

      const scriptId = `app-script-${appId}-${Date.now()}`;
      const script = document.createElement('script');
      script.src = `/dist-apps/${appMeta.entry}?t=${Date.now()}`;
      script.async = true;
      script.id = scriptId;

      await new Promise<void>((resolve, reject) => {
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load script: ${appMeta.entry}`));
        document.head.appendChild(script);
      });

      clearProgressInterval();

      // Set loaded - the app will call registerAppInstance when ready
      setAppLoaded(appId);

      // Wait for app to call appReady or timeout
      await new Promise<void>(resolve => {
        clearReadyTimeout();

        const checkReady = () => {
          const currentState = useDynamicAppStore.getState().mountedApps[appId];
          if (currentState?.isReady) {
            resolve();
            return;
          }
          readyTimeoutRef.current = setTimeout(checkReady, 500);
        };

        // Initial check
        const currentState = useDynamicAppStore.getState().mountedApps[appId];
        if (currentState?.isReady) {
          resolve();
          return;
        }

        // Start waiting with timeout
        readyTimeoutRef.current = setTimeout(() => {
          console.warn(`[${appId}] App did not call appReady() within ${READY_TIMEOUT}ms`);
          notify('Warning', `App ${appId} took too long to initialize`, { fcIcon: 'FcInfo' });
          setTimedOut(true);
          // Force ready state on timeout
          useDynamicAppStore.getState().setAppReady(appId);
          resolve();
        }, READY_TIMEOUT);

        checkReady();
      });

      // Always set UI state, even if component unmounted (StrictMode)
      setProgress(p => ({ ...p, state: 'ready', progress: 100 }));
      setLoaded(true);

      if (!mountedRef.current) return;

      setTimeout(() => {
        notifyReady?.();
      }, 50);
    } catch (err) {
      clearProgressInterval();
      clearReadyTimeout();
      loadAttemptRef.current = false; // Reset on error to allow retry

      const message = err instanceof Error ? err.message : 'Unknown error';
      setProgress(p => ({
        ...p,
        state: 'error',
        error: message,
        progress: 0,
      }));
      setAppError(appId, message);
      setLoadError(message);
      console.error(`[DynamicAppLoader] Error loading app ${appId}:`, err);
    }
  }, [
    appId,
    notifyReady,
    setAppLoading,
    setAppLoaded,
    setAppError,
    clearReadyTimeout,
    clearProgressInterval,
    notify,
  ]);

  const handleReload = useCallback(
    (reloadedAppId: string) => {
      if (reloadedAppId === appId) {
        loadAttemptRef.current = false; // Reset to allow reload
        cleanupApp();
        clearApp(appId);
        setLoaded(false);
        setProgress({ ...INITIAL_PROGRESS, appName: appId });
        setLoadError(null);
        setReloadKey(k => k + 1);
      }
    },
    [appId, clearApp, cleanupApp],
  );

  useDynamicAppHMR({
    onReload: handleReload,
  });

  useEffect(() => {
    // StrictMode double-mount protection
    if (loadAttemptRef.current) {
      return;
    }

    mountedRef.current = true;
    loadApp();

    return () => {
      mountedRef.current = false;
      clearProgressInterval();
      clearReadyTimeout();
    };
  }, [loadApp, reloadKey, clearProgressInterval, clearReadyTimeout]);

  // Note: We don't cleanup the app state on unmount because:
  // 1. React StrictMode unmounts/remounts components during development
  // 2. The app state (isReady, instance) should persist across remounts
  // 3. Real cleanup happens when the window is closed

  if (!runtimeIsDocker) {
    return <DynamicAppNotSupported appId={appId} />;
  }

  if (devServerOffline && !appState?.isLoaded && !loadError) {
    return <DynamicAppOffline appId={appId} />;
  }

  const hasError = progress.state === 'error';
  const isFullyReady = loaded && appState?.isReady && !timedOut;
  const isTimeoutReady = progress.state === 'ready' && loaded && timedOut;
  // Timed out but app never registered an instance — show error instead of blank screen
  const isTimeoutWithNoMount = isTimeoutReady && !appState?.instance;
  const showLoading = hasError || isTimeoutWithNoMount || !(isFullyReady || isTimeoutReady);

  if (isTimeoutWithNoMount) {
    return (
      <DynamicAppLoadingScreen
        progress={{
          ...progress,
          state: 'error',
          error: `App '${appId}' loaded but did not mount. Check the browser console for errors.`,
        }}
        windowIcon={windowIcon}
      />
    );
  }

  return (
    <>
      {showLoading && <DynamicAppLoadingScreen progress={progress} windowIcon={windowIcon} />}
      <div
        ref={containerRef}
        id={`app-container-${appId}`}
        style={{
          width: '100%',
          height: '100%',
          overflow: 'auto',
          display: hasError ? 'none' : 'block',
          visibility: isFullyReady || isTimeoutReady ? 'visible' : 'hidden',
        }}
      />
    </>
  );
};

export default DynamicAppLoader;
