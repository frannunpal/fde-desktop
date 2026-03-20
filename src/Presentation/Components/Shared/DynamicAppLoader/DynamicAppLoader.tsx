import { type FC, useState, useEffect, useCallback, useRef } from 'react';
import { DynamicAppLoadingScreen } from './DynamicAppLoadingScreen';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import type { LoadingProgress } from '@/Shared/Types/LoadingState';
import { fetchAppManifest, type DynamicAppManifest } from '@shared/Constants/dynamicApps';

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

export const DynamicAppLoader: FC<DynamicAppLoaderProps> = ({ appId, windowIcon, notifyReady }) => {
  const [progress, setProgress] = useState<LoadingProgress>({
    ...INITIAL_PROGRESS,
    appName: appId,
  });
  const [loaded, setLoaded] = useState(false);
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

      const script = document.createElement('script');
      script.src = `/dist-apps/${appMeta.entry}`;
      script.async = true;
      script.id = `app-script-${appId}`;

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
  }, [loadApp]);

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
