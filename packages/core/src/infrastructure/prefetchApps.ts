type AppLoader = () => Promise<unknown>;

const prefetchQueue: Array<{ id: string; loader: AppLoader }> = [];
let isPrefetching = false;

function runNextPrefetch(): void {
  if (prefetchQueue.length === 0) {
    isPrefetching = false;
    return;
  }

  isPrefetching = true;
  const next = prefetchQueue.shift();

  if (next) {
    next
      .loader()
      .catch(() => {
        // Silently ignore prefetch errors
      })
      .finally(() => {
        if ('requestIdleCallback' in window) {
          requestIdleCallback(runNextPrefetch, { timeout: 2000 });
        } else {
          setTimeout(runNextPrefetch, 100);
        }
      });
  }
}

export function queueAppPrefetch(id: string, loader: AppLoader): void {
  if (prefetchQueue.some(item => item.id === id)) return;
  prefetchQueue.push({ id, loader });
  schedulePrefetch();
}

export function schedulePrefetch(): void {
  if (isPrefetching) return;
  if ('requestIdleCallback' in window) {
    requestIdleCallback(runNextPrefetch, { timeout: 2000 });
  } else {
    setTimeout(runNextPrefetch, 100);
  }
}

export function prefetchApps(apps: Array<{ id: string; loader: AppLoader }>): void {
  apps.forEach(app => {
    queueAppPrefetch(app.id, app.loader);
  });
}
