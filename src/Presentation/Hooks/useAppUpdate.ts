import { useEffect } from 'react';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useNotifications } from '@presentation/Hooks/useNotifications';
import { isElectron } from '@shared/Utils/isElectron';
import { isNewerVersion } from '@shared/Utils/isNewerVersion';
import { fetchLatestRelease } from '@infrastructure/Adapters/GitHubReleaseChecker';
import { DESKTOP_APPS_ORDER } from '@shared/Constants/apps';
import { resolveUrl } from '@/Shared/Utils/getBaseUrl';

const VERSION_STORAGE_KEY = 'fran-desktop:version';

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

    if (isElectron()) {
      checkElectronUpdate(notify);
    } else {
      checkWebUpdate(mergeSeed, mergeDesktopApps, reorderDesktopApps, notify);
    }
  }, [mergeSeed, mergeDesktopApps, reorderDesktopApps, notify]);
};

const checkElectronUpdate = async (
  notify: ReturnType<typeof useNotifications>['notify'],
): Promise<void> => {
  try {
    const release = await fetchLatestRelease();
    const remoteVersion = release.tag_name;

    if (!isNewerVersion(remoteVersion, __APP_VERSION__)) return;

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
  try {
    const stored = localStorage.getItem(VERSION_STORAGE_KEY);
    const storedVersion: AppVersion | null = stored ? (JSON.parse(stored) as AppVersion) : null;

    const fetched: AppVersion = await fetch(resolveUrl('version.json')).then(r => r.json());

    if (storedVersion?.sha === fetched.sha) return;

    const manifest = await fetch(resolveUrl('fs-manifest.json')).then(r => r.json());

    mergeSeed(manifest);
    mergeDesktopApps(DESKTOP_APPS_ORDER);
    reorderDesktopApps(DESKTOP_APPS_ORDER);
    localStorage.setItem(VERSION_STORAGE_KEY, JSON.stringify(fetched));
    notify('New version available!', 'Close this notification to install it.', {
      fcIcon: 'FcEngineering',
      onClose: () => window.location.reload(),
    });
  } catch {
    appUpdateCheckStarted = false;
  }
};
