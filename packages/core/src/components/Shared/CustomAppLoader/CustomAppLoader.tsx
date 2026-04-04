import { type FC, useState, useEffect, useCallback, useRef } from 'react';
import { CustomAppLoadingScreen } from './CustomAppLoadingScreen';
import { CustomAppOffline } from './CustomAppOffline';
import { CustomAppNotSupported } from './CustomAppNotSupported';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import type { LoadingProgress } from '../../../types/LoadingState';
import {
  fetchAppManifest,
  clearManifestCache,
  type CustomAppManifest,
} from '../../../constants/customApps';
import { useCustomAppHMR } from '../../../hooks/useCustomAppHMR';
import { useCustomAppStore } from '../../../stores/customAppStore';
import { useNotifications } from '../../../hooks/useNotifications';
import { isDocker } from '../../../utils/getRuntime';
import { waitForContainer } from '../../../utils/waitForContainer';

interface CustomAppLoaderProps {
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

export const CustomAppLoader: FC<CustomAppLoaderProps> = ({ appId, windowIcon, notifyReady }) => {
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

  const devServerOffline = useCustomAppStore(state => state.devServerOffline);
  const appState = useCustomAppStore(state => state.mountedApps[appId]);
  const setAppLoading = useCustomAppStore(state => state.setAppLoading);
  const setAppLoaded = useCustomAppStore(state => state.setAppLoaded);
  const setAppError = useCustomAppStore(state => state.setAppError);
  const clearApp = useCustomAppStore(state => state.clearApp);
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
        // Ignore unmount errors
      }
    }
  }, [appState?.instance]);

  const loadApp = useCallback(async () => {
    if (!mountedRef.current) return;

    if (loadAttemptRef.current) {
      return;
    }
    loadAttemptRef.current = true;

    try {
      setProgress(p => ({ ...p, state: 'fetching', progress: 10 }));
      setAppLoading(appId);
      setLoadError(null);

      clearManifestCache();

      const manifest = await fetchAppManifest(true);
      if (!manifest) {
        throw new Error('Apps manifest not found. Make sure apps are built.');
      }

      const appMeta = manifest.apps.find((a: CustomAppManifest) => a.id === appId);
      if (!appMeta) {
        throw new Error(
          `App '${appId}' not found in manifest. Available apps: ${manifest.apps.map((a: CustomAppManifest) => a.id).join(', ')}`,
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

      clearProgressInterval();

      setAppLoaded(appId);

      await new Promise<void>(resolve => {
        clearReadyTimeout();

        const checkReady = () => {
          const currentState = useCustomAppStore.getState().mountedApps[appId];
          if (currentState?.isReady) {
            resolve();
            return;
          }
          readyTimeoutRef.current = setTimeout(checkReady, 500);
        };

        const currentState = useCustomAppStore.getState().mountedApps[appId];
        if (currentState?.isReady) {
          resolve();
          return;
        }

        readyTimeoutRef.current = setTimeout(() => {
          console.warn(`[${appId}] App did not call appReady() within ${READY_TIMEOUT}ms`);
          notify('Warning', `App ${appId} took too long to initialize`, { fcIcon: 'FcInfo' });
          setTimedOut(true);
          useCustomAppStore.getState().setAppReady(appId);
          resolve();
        }, READY_TIMEOUT);

        checkReady();
      });

      setProgress(p => ({ ...p, state: 'ready', progress: 100 }));
      setLoaded(true);

      if (!mountedRef.current) return;

      setTimeout(() => {
        notifyReady?.();
      }, 50);
    } catch (err) {
      clearProgressInterval();
      clearReadyTimeout();
      loadAttemptRef.current = false;

      const message = err instanceof Error ? err.message : 'Unknown error';
      setProgress(p => ({
        ...p,
        state: 'error',
        error: message,
        progress: 0,
      }));
      setAppError(appId, message);
      setLoadError(message);
      console.error(`[CustomAppLoader] Error loading app ${appId}:`, err);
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
        loadAttemptRef.current = false;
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

  useCustomAppHMR({
    onReload: handleReload,
  });

  useEffect(() => {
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

  if (!runtimeIsDocker) {
    return <CustomAppNotSupported appId={appId} />;
  }

  if (devServerOffline && !appState?.isLoaded && !loadError) {
    return <CustomAppOffline appId={appId} />;
  }

  const hasError = progress.state === 'error';
  const isFullyReady = loaded && appState?.isReady && !timedOut;
  const isTimeoutReady = progress.state === 'ready' && loaded && timedOut;
  const isTimeoutWithNoMount = isTimeoutReady && !appState?.instance;
  const showLoading = hasError || isTimeoutWithNoMount || !(isFullyReady || isTimeoutReady);

  if (isTimeoutWithNoMount) {
    return (
      <CustomAppLoadingScreen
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
      {showLoading && <CustomAppLoadingScreen progress={progress} windowIcon={windowIcon} />}
      <div
        ref={containerRef}
        id={`app-container-${appId}`}
        data-testid={`custom-app-container-${appId}`}
        style={
          {
            all: 'initial',
            display: hasError ? 'none' : 'block',
            width: '100%',
            height: '100%',
            overflow: 'auto',
            visibility: isFullyReady || isTimeoutReady ? 'visible' : 'hidden',
            boxSizing: 'border-box',
            fontFamily: 'sans-serif',
          } as React.CSSProperties
        }
      />
    </>
  );
};

export default CustomAppLoader;
