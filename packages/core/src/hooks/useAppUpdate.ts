import { useEffect } from 'react';
import { useDesktopStore, fetchFsManifest } from '../stores/desktopStore';
import { useNotifications } from './useNotifications';
import { isTauri, isDev } from '../utils/getRuntime';
import { isNewerVersion } from '../utils/isNewerVersion';
import { fetchLatestRelease } from '../infrastructure/adapters/GitHubReleaseChecker';
import { DESKTOP_APPS_ORDER } from '../constants/apps';
import { APP_VERSION } from '../constants/version';
import { resolveUrl } from '../utils/getBaseUrl';

const VERSION_STORAGE_KEY = 'fde-desktop:version';

interface AppVersion {
  sha: string;
  buildAt: string;
}

let appUpdateCheckStarted = false;

export const resetAppUpdateFlag = (): void => {
  appUpdateCheckStarted = false;
};

export const useAppUpdate = (): void => {
  const mergeSeed = useDesktopStore(state => state.mergeSeed);
  const mergeDesktopApps = useDesktopStore(state => state.mergeDesktopApps);
  const reorderDesktopApps = useDesktopStore(state => state.reorderDesktopApps);
  const { notify } = useNotifications();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (appUpdateCheckStarted) return;
    appUpdateCheckStarted = true;

    if (isTauri()) {
      checkTauriUpdate(notify);
    } else {
      checkWebUpdate(mergeSeed, mergeDesktopApps, reorderDesktopApps, notify);
    }
  }, [mergeSeed, mergeDesktopApps, reorderDesktopApps, notify]);
};

const checkTauriUpdate = async (
  notify: ReturnType<typeof useNotifications>['notify'],
): Promise<void> => {
  try {
    const release = await fetchLatestRelease();
    const remoteVersion = release.tag_name;

    if (!isNewerVersion(remoteVersion, APP_VERSION)) return;

    notify(`Update ${remoteVersion} available!`, 'Click close to open the download page.', {
      fcIcon: 'FcEngineering',
      onClose: () => window.open(release.html_url, '_blank'),
    });
  } catch {
    appUpdateCheckStarted = false;
  }
};

const checkWebUpdate = async (
  mergeSeed: ReturnType<typeof useDesktopStore.getState>['mergeSeed'],
  mergeDesktopApps: ReturnType<typeof useDesktopStore.getState>['mergeDesktopApps'],
  reorderDesktopApps: ReturnType<typeof useDesktopStore.getState>['reorderDesktopApps'],
  notify: ReturnType<typeof useNotifications>['notify'],
): Promise<void> => {
  // Skip version check in dev — version.json only exists in production builds
  if (isDev()) return;

  try {
    const stored = localStorage.getItem(VERSION_STORAGE_KEY);
    const storedVersion: AppVersion | null = stored ? (JSON.parse(stored) as AppVersion) : null;

    const fetched: AppVersion = await fetch(resolveUrl('version.json')).then(r => r.json());

    if (storedVersion?.sha === fetched.sha) return;

    const manifest = await fetchFsManifest();
    if (!manifest) return;

    mergeSeed(manifest);
    mergeDesktopApps(DESKTOP_APPS_ORDER);
    reorderDesktopApps(DESKTOP_APPS_ORDER);
    localStorage.setItem(VERSION_STORAGE_KEY, JSON.stringify(fetched));
    notify('New version available!', 'Close this notification to install it.', {
      fcIcon: 'FcEngineering',
      onClose: () => window.location.reload(),
    });
  } catch {
    // version.json may not exist (dev, missing build step) — silently ignore
  }
};
