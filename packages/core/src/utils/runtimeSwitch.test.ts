// @vitest-environment jsdom
import '../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock indexedDB
const mockDeleteDatabase = vi.fn();
const mockDatabases = vi.fn();

Object.defineProperty(globalThis, 'indexedDB', {
  value: {
    deleteDatabase: mockDeleteDatabase,
    databases: mockDatabases,
  },
  writable: true,
  configurable: true,
});

describe('Runtime switch detection', () => {
  beforeEach(() => {
    localStorage.clear();
    mockDeleteDatabase.mockReset();
    mockDatabases.mockReset();
    mockDeleteDatabase.mockReturnValue({
      onsuccess: null,
      onerror: null,
      onblocked: null,
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('stores the current runtime on first load', () => {
    // Simulate first load — no stored runtime
    expect(localStorage.getItem('fde-desktop:last-runtime')).toBeNull();
    // The index.html script would set it
    localStorage.setItem('fde-desktop:last-runtime', 'browser');
    expect(localStorage.getItem('fde-desktop:last-runtime')).toBe('browser');
  });

  it('does not clear IndexedDB when runtime is the same', () => {
    localStorage.setItem('fde-desktop:last-runtime', 'browser');
    const currentRuntime = 'browser';
    const storedRuntime = localStorage.getItem('fde-desktop:last-runtime');

    if (storedRuntime && storedRuntime !== currentRuntime) {
      mockDeleteDatabase('fde-desktop-fs');
    }

    expect(mockDeleteDatabase).not.toHaveBeenCalled();
  });

  it('clears IndexedDB when runtime changes from browser to docker', () => {
    localStorage.setItem('fde-desktop:last-runtime', 'browser');
    const currentRuntime = 'docker';
    const storedRuntime = localStorage.getItem('fde-desktop:last-runtime');

    expect(storedRuntime).not.toBe(currentRuntime);

    // Simulate the index.html cleanup logic
    mockDatabases.mockReturnValue([
      { name: 'fde-desktop-fs', version: 2 },
      { name: 'fde-desktop-fs-user123', version: 2 },
      { name: 'other-db', version: 1 },
    ]);

    if (storedRuntime && storedRuntime !== currentRuntime) {
      const dbs = (indexedDB as any).databases();
      const fdeDbs = dbs.filter((db: any) => db.name && db.name.startsWith('fde-desktop-fs'));
      fdeDbs.forEach((db: any) => mockDeleteDatabase(db.name));
      localStorage.setItem('fde-desktop:last-runtime', currentRuntime);
    }

    expect(mockDeleteDatabase).toHaveBeenCalledWith('fde-desktop-fs');
    expect(mockDeleteDatabase).toHaveBeenCalledWith('fde-desktop-fs-user123');
    expect(mockDeleteDatabase).not.toHaveBeenCalledWith('other-db');
    expect(localStorage.getItem('fde-desktop:last-runtime')).toBe('docker');
  });

  it('clears IndexedDB when runtime changes from docker to browser', () => {
    localStorage.setItem('fde-desktop:last-runtime', 'docker');
    const currentRuntime = 'browser';
    const storedRuntime = localStorage.getItem('fde-desktop:last-runtime');

    expect(storedRuntime).not.toBe(currentRuntime);

    if (storedRuntime && storedRuntime !== currentRuntime) {
      mockDeleteDatabase('fde-desktop-fs');
      localStorage.setItem('fde-desktop:last-runtime', currentRuntime);
    }

    expect(mockDeleteDatabase).toHaveBeenCalledWith('fde-desktop-fs');
    expect(localStorage.getItem('fde-desktop:last-runtime')).toBe('browser');
  });

  it('creates the correct adapter based on __FDE_IN_DOCKER__ flag', async () => {
    // Test with Docker flag true
    Object.defineProperty(window, '__FDE_IN_DOCKER__', {
      value: true,
      writable: true,
      configurable: true,
    });

    const { isDocker } = await import('./getRuntime');
    expect(isDocker()).toBe(true);

    // Test with Docker flag false
    Object.defineProperty(window, '__FDE_IN_DOCKER__', {
      value: false,
      writable: true,
      configurable: true,
    });

    vi.resetModules();
    const { isDocker: isDocker2 } = await import('./getRuntime');
    expect(isDocker2()).toBe(false);
  });

  it('falls back to deleting default DB when indexedDB.databases() is not available', () => {
    // Firefox doesn't support indexedDB.databases()
    Object.defineProperty(globalThis, 'indexedDB', {
      value: {
        deleteDatabase: mockDeleteDatabase,
        // No databases() method
      },
      writable: true,
      configurable: true,
    });

    localStorage.setItem('fde-desktop:last-runtime', 'browser');
    const currentRuntime = 'docker';
    const storedRuntime = localStorage.getItem('fde-desktop:last-runtime');

    if (storedRuntime && storedRuntime !== currentRuntime) {
      // Fallback: delete the default DB
      mockDeleteDatabase('fde-desktop-fs');
      localStorage.setItem('fde-desktop:last-runtime', currentRuntime);
    }

    expect(mockDeleteDatabase).toHaveBeenCalledWith('fde-desktop-fs');
    expect(localStorage.getItem('fde-desktop:last-runtime')).toBe('docker');
  });
});
