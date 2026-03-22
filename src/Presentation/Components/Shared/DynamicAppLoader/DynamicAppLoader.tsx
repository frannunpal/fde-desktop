import { type FC, useState, useEffect, useCallback, useRef } from 'react';
import { DynamicAppLoadingScreen } from './DynamicAppLoadingScreen';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import type { LoadingProgress } from '@/Shared/Types/LoadingState';
import {
  fetchAppManifest,
  type DynamicAppManifest,
  clearManifestCache,
} from '@shared/Constants/dynamicApps';
import { useDynamicAppHMR } from '@shared/Hooks/useDynamicAppHMR';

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

interface LoadedApp {
  scriptId: string;
  loadedAt: number;
}

const loadedApps = new Map<string, LoadedApp>();

function clearLoadedApp(appId: string): void {
  const loaded = loadedApps.get(appId);
  if (loaded) {
    const script = document.getElementById(loaded.scriptId);
    if (script) {
      script.remove();
    }
    loadedApps.delete(appId);
  }

  const container = document.getElementById(`app-container-${appId}`);
  if (container) {
    container.innerHTML = '';
  }

  clearManifestCache();
}

export const DynamicAppLoader: FC<DynamicAppLoaderProps> = ({ appId, windowIcon, notifyReady }) => {
  const [progress, setProgress] = useState<LoadingProgress>({
    ...INITIAL_PROGRESS,
    appName: appId,
  });
  const [loaded, setLoaded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadApp = useCallback(async () => {
    try {
      setProgress(p => ({ ...p, state: 'fetching', progress: 10 }));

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
          if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
          }
          return;
        }
        setProgress(p => ({
          ...p,
          progress: Math.min(p.progress + 5, 90),
        }));
      }, 100);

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

      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }

      await new Promise(resolve => setTimeout(resolve, 100));

      loadedApps.set(appId, { scriptId, loadedAt: Date.now() });

      setProgress(p => ({ ...p, state: 'ready', progress: 100 }));
      setLoaded(true);

      setTimeout(() => {
        notifyReady?.();
      }, 50);
    } catch (err) {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      const message = err instanceof Error ? err.message : 'Unknown error';
      setProgress(p => ({
        ...p,
        state: 'error',
        error: message,
        progress: 0,
      }));
      console.error(`[DynamicAppLoader] Error loading app ${appId}:`, err);
    }
  }, [appId, notifyReady]);

  const handleReload = useCallback(
    (reloadedAppId: string) => {
      if (reloadedAppId === appId) {
        console.log(`[DynamicAppLoader] Reloading app ${appId}`);
        clearLoadedApp(appId);
        setLoaded(false);
        setProgress({ ...INITIAL_PROGRESS, appName: appId });
        setReloadKey(k => k + 1);
      }
    },
    [appId],
  );

  useDynamicAppHMR(handleReload);

  useEffect(() => {
    mountedRef.current = true;
    loadApp();

    return () => {
      mountedRef.current = false;
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [loadApp, reloadKey]);

  if (progress.state === 'error') {
    return <DynamicAppLoadingScreen progress={progress} windowIcon={windowIcon} />;
  }

  if (!loaded) {
    return <DynamicAppLoadingScreen progress={progress} windowIcon={windowIcon} />;
  }

  return (
    <div
      ref={containerRef}
      id={`app-container-${appId}`}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'auto',
      }}
    />
  );
};

export default DynamicAppLoader;
