import { describe, it, expect, mock, beforeEach, afterEach } from 'bun:test';

// Mock broadcastHMREvent before importing fsWatcher
const broadcastCalls: Array<{ type: string; path?: string; appId: string }> = [];
mock.module('./hmr', () => ({
  broadcastHMREvent: (msg: { type: string; appId: string; path?: string }) => {
    broadcastCalls.push(msg);
  },
}));

// Mock chokidar
type EventCallback = (path: string) => void;
const chokidarListeners: Map<string, EventCallback[]> = new Map();
let chokidarWatchPath: string | null = null;
let chokidarClosed = false;

const mockWatcher = {
  on(event: string, cb: EventCallback) {
    if (!chokidarListeners.has(event)) chokidarListeners.set(event, []);
    chokidarListeners.get(event)!.push(cb);
    return mockWatcher;
  },
  async close() {
    chokidarClosed = true;
  },
};

mock.module('chokidar', () => ({
  watch: (path: string) => {
    chokidarWatchPath = path;
    return mockWatcher;
  },
}));

function emitChokidarEvent(event: string, path: string): void {
  const cbs = chokidarListeners.get(event) ?? [];
  for (const cb of cbs) cb(path);
}

describe('fsWatcher', () => {
  beforeEach(() => {
    broadcastCalls.length = 0;
    chokidarListeners.clear();
    chokidarWatchPath = null;
    chokidarClosed = false;
  });

  afterEach(async () => {
    const { stopFsWatcher } = await import('./fsWatcher');
    await stopFsWatcher();
  });

  it('startFsWatcher watches the given workspace path', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');
    expect(chokidarWatchPath).toBe('/app/workspace');
  });

  it('stopFsWatcher closes the watcher', async () => {
    const { startFsWatcher, stopFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');
    await stopFsWatcher();
    expect(chokidarClosed).toBe(true);
  });

  it('broadcasts fs:add when a file is added', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');

    emitChokidarEvent('add', '/app/workspace/Desktop/new-file.txt');

    expect(broadcastCalls).toHaveLength(1);
    expect(broadcastCalls[0].type).toBe('fs:add');
    expect(broadcastCalls[0].path).toBe('/Desktop/new-file.txt');
    expect(broadcastCalls[0].appId).toBe('fs');
  });

  it('broadcasts fs:change when a file changes', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');

    emitChokidarEvent('change', '/app/workspace/Documents/note.md');

    expect(broadcastCalls[0].type).toBe('fs:change');
    expect(broadcastCalls[0].path).toBe('/Documents/note.md');
  });

  it('broadcasts fs:unlink when a file is deleted', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');

    emitChokidarEvent('unlink', '/app/workspace/file.txt');

    expect(broadcastCalls[0].type).toBe('fs:unlink');
    expect(broadcastCalls[0].path).toBe('/file.txt');
  });

  it('broadcasts fs:addDir when a directory is added', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');

    emitChokidarEvent('addDir', '/app/workspace/NewFolder');

    expect(broadcastCalls[0].type).toBe('fs:addDir');
    expect(broadcastCalls[0].path).toBe('/NewFolder');
  });

  it('broadcasts fs:unlinkDir when a directory is removed', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');

    emitChokidarEvent('unlinkDir', '/app/workspace/OldFolder');

    expect(broadcastCalls[0].type).toBe('fs:unlinkDir');
    expect(broadcastCalls[0].path).toBe('/OldFolder');
  });

  it('relativizes paths correctly for nested files', async () => {
    const { startFsWatcher } = await import('./fsWatcher');
    await startFsWatcher('/app/workspace');

    emitChokidarEvent('add', '/app/workspace/a/b/c/deep.txt');

    expect(broadcastCalls[0].path).toBe('/a/b/c/deep.txt');
  });
});
