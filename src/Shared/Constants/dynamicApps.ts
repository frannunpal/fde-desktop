import type { AppEntry } from '@/Shared/Interfaces/IAppEntry';

export interface DynamicAppManifest {
  id: string;
  name: string;
  version: string;
  icon: string;
  iconUrl?: string;
  entry: string;
  window: {
    defaultWidth?: number;
    defaultHeight?: number;
    minWidth?: number | false;
    minHeight?: number | false;
    canMaximize?: boolean;
    alwaysOnTop?: boolean;
  };
}

export interface AppsManifest {
  version: string;
  generated: string;
  apps: DynamicAppManifest[];
}

let cachedManifest: AppsManifest | null = null;
let manifestFetchPromise: Promise<AppsManifest | null> | null = null;

const APPS_MANIFEST_URL = '/dist-apps/apps-manifest.json';

export async function fetchAppManifest(): Promise<AppsManifest | null> {
  if (cachedManifest) {
    return cachedManifest;
  }

  if (manifestFetchPromise) {
    return manifestFetchPromise;
  }

  manifestFetchPromise = fetch(APPS_MANIFEST_URL)
    .then(async response => {
      if (!response.ok) {
        if (response.status === 404) {
          console.warn('[DynamicApps] No apps manifest found at', APPS_MANIFEST_URL);
          return null;
        }
        throw new Error(`Failed to fetch manifest: ${response.status}`);
      }
      return response.json();
    })
    .then((data: AppsManifest) => {
      cachedManifest = data;
      manifestFetchPromise = null;
      console.log(`[DynamicApps] Loaded manifest with ${data.apps.length} apps`);
      return data;
    })
    .catch(error => {
      console.error('[DynamicApps] Error fetching manifest:', error);
      manifestFetchPromise = null;
      return null;
    });

  return manifestFetchPromise;
}

export function getCachedManifest(): AppsManifest | null {
  return cachedManifest;
}

export function clearManifestCache(): void {
  cachedManifest = null;
}

export async function getDynamicApps(): Promise<DynamicAppManifest[]> {
  const manifest = await fetchAppManifest();
  return manifest?.apps ?? [];
}

export async function getDynamicAppById(appId: string): Promise<DynamicAppManifest | undefined> {
  const apps = await getDynamicApps();
  return apps.find(app => app.id === appId);
}

export function isDynamicApp(appId: string): boolean {
  if (!cachedManifest) {
    return false;
  }
  return cachedManifest.apps.some(app => app.id === appId);
}

export function convertToAppEntry(manifest: DynamicAppManifest): Partial<AppEntry> {
  return {
    id: manifest.id,
    name: manifest.name,
    icon: manifest.icon,
    ...(manifest.iconUrl && { iconUrl: manifest.iconUrl }),
    defaultWidth: manifest.window.defaultWidth,
    defaultHeight: manifest.window.defaultHeight,
    minWidth: manifest.window.minWidth !== false ? manifest.window.minWidth : undefined,
    minHeight: manifest.window.minHeight !== false ? manifest.window.minHeight : undefined,
    canMaximize: manifest.window.canMaximize,
    alwaysOnTop: manifest.window.alwaysOnTop,
  };
}

export function mergeAppsWithDynamicApps(
  staticApps: AppEntry[],
  dynamicApps: DynamicAppManifest[],
): AppEntry[] {
  const dynamicIds = new Set(dynamicApps.map(app => app.id));
  const staticAppsFiltered = staticApps.filter(app => !dynamicIds.has(app.id));
  const mergedApps = dynamicApps.map(manifest => {
    const entry: AppEntry = {
      id: manifest.id,
      name: manifest.name,
      icon: manifest.icon,
      defaultWidth: manifest.window.defaultWidth ?? 800,
      defaultHeight: manifest.window.defaultHeight ?? 600,
      minWidth: manifest.window.minWidth !== false ? manifest.window.minWidth : undefined,
      minHeight: manifest.window.minHeight !== false ? manifest.window.minHeight : undefined,
      canMaximize: manifest.window.canMaximize ?? true,
      alwaysOnTop: manifest.window.alwaysOnTop ?? false,
    };
    if (manifest.iconUrl) {
      entry.iconUrl = manifest.iconUrl;
    }
    return entry;
  });

  return [...staticAppsFiltered, ...mergedApps];
}
