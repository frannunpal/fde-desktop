import type { AppEntry } from '../interfaces/IAppEntry';

export interface CustomAppManifest {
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
    singleWindow?: boolean;
  };
}

export interface AppsManifest {
  version: string;
  generated: string;
  apps: CustomAppManifest[];
}

let cachedManifest: AppsManifest | null = null;
let manifestFetchPromise: Promise<AppsManifest | null> | null = null;
let lastManifestFetch = 0;
const MANIFEST_CACHE_TTL = 5000;

const APPS_MANIFEST_URL = '/dist-apps/apps-manifest.json';

export async function fetchAppManifest(forceRefresh = false): Promise<AppsManifest | null> {
  const now = Date.now();

  if (!forceRefresh && cachedManifest && now - lastManifestFetch < MANIFEST_CACHE_TTL) {
    return cachedManifest;
  }

  if (manifestFetchPromise) {
    return manifestFetchPromise;
  }

  const url = `${APPS_MANIFEST_URL}?t=${now}`;

  manifestFetchPromise = fetch(url)
    .then(async response => {
      if (!response.ok) {
        if (response.status === 404) {
          console.warn('[CustomApps] No apps manifest found at', APPS_MANIFEST_URL);
          return null;
        }
        throw new Error(`Failed to fetch manifest: ${response.status}`);
      }
      return response.json();
    })
    .then((data: AppsManifest) => {
      cachedManifest = data;
      lastManifestFetch = Date.now();
      manifestFetchPromise = null;
      console.log(`[CustomApps] Loaded manifest with ${data.apps.length} apps`);
      return data;
    })
    .catch(error => {
      console.error('[CustomApps] Error fetching manifest:', error);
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
  lastManifestFetch = 0;
}

export function updateManifestCache(manifest: CustomAppManifest): void {
  if (!cachedManifest) {
    cachedManifest = { version: '1.0.0', generated: new Date().toISOString(), apps: [manifest] };
    return;
  }
  const exists = cachedManifest.apps.some(a => a.id === manifest.id);
  if (exists) {
    cachedManifest = {
      ...cachedManifest,
      apps: cachedManifest.apps.map(a => (a.id === manifest.id ? manifest : a)),
    };
  } else {
    cachedManifest = { ...cachedManifest, apps: [...cachedManifest.apps, manifest] };
  }
}

export function removeFromManifestCache(appId: string): void {
  if (cachedManifest) {
    cachedManifest = {
      ...cachedManifest,
      apps: cachedManifest.apps.filter(a => a.id !== appId),
    };
  }
}

export async function getCustomApps(): Promise<CustomAppManifest[]> {
  const manifest = await fetchAppManifest();
  return manifest?.apps ?? [];
}

export async function getCustomAppById(appId: string): Promise<CustomAppManifest | undefined> {
  const apps = await getCustomApps();
  return apps.find(app => app.id === appId);
}

export function isCustomApp(appId: string): boolean {
  if (!cachedManifest) {
    return false;
  }
  return cachedManifest.apps.some(app => app.id === appId);
}

export function convertToAppEntry(manifest: CustomAppManifest): Partial<AppEntry> {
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

export function mergeAppsWithCustomApps(
  staticApps: AppEntry[],
  customApps: CustomAppManifest[],
): AppEntry[] {
  const customIds = new Set(customApps.map(app => app.id));
  const staticAppsFiltered = staticApps.filter(app => !customIds.has(app.id));
  const mergedApps = customApps.map(manifest => {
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

export async function syncWithServer(
  currentRegisteredApps: Record<string, CustomAppManifest>,
): Promise<{
  added: CustomAppManifest[];
  removed: string[];
  manifest: AppsManifest | null;
}> {
  clearManifestCache();
  const manifest = await fetchAppManifest(true);

  if (!manifest) {
    return { added: [], removed: [], manifest: null };
  }

  const currentIds: string[] = Object.keys(currentRegisteredApps);
  const serverIds = manifest.apps.map(a => a.id);

  const added = manifest.apps.filter(a => !currentIds.includes(a.id));
  const removed = currentIds.filter(id => !serverIds.includes(id));

  return { added, removed, manifest };
}
