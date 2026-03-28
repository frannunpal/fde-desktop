import { relative } from 'path';
import { broadcastHMREvent } from './hmr';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Watcher = { close: () => Promise<void>; on: (event: string, cb: (path: string) => void) => Watcher };

let watcher: Watcher | null = null;

export async function startFsWatcher(workspacePath: string): Promise<void> {
  if (watcher) return;

  let chokidar: typeof import('chokidar');
  try {
    chokidar = await import('chokidar');
  } catch {
    console.warn('[FsWatcher] chokidar not available, file watching disabled');
    return;
  }

  watcher = chokidar.watch(workspacePath, {
    ignored: /(^|[/\\])\../,
    persistent: true,
    ignoreInitial: true,
    depth: 10,
  }) as unknown as Watcher;

  const rel = (p: string): string => '/' + relative(workspacePath, p);

  watcher
    .on('add',       p => broadcast('fs:add', rel(p)))
    .on('change',    p => broadcast('fs:change', rel(p)))
    .on('unlink',    p => broadcast('fs:unlink', rel(p)))
    .on('addDir',    p => broadcast('fs:addDir', rel(p)))
    .on('unlinkDir', p => broadcast('fs:unlinkDir', rel(p)));

  console.log(`[FsWatcher] Watching ${workspacePath}`);
}

export async function stopFsWatcher(): Promise<void> {
  if (!watcher) return;
  await watcher.close();
  watcher = null;
}

function broadcast(type: HMRFsEventType, path: string): void {
  broadcastHMREvent({ type, appId: 'fs', path, timestamp: Date.now() });
}

type HMRFsEventType = 'fs:add' | 'fs:change' | 'fs:unlink' | 'fs:addDir' | 'fs:unlinkDir';
