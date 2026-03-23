import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setupDesktopTest, setupDesktopTestWithStore } from './setupDesktopTest';

describe('setupDesktopTest', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create and stub localStorage mock', () => {
    const localStorageMock = setupDesktopTest();

    expect(localStorageMock).toBeDefined();
    expect(localStorageMock.getItem).toBeDefined();
    expect(localStorageMock.setItem).toBeDefined();
    expect(localStorageMock.removeItem).toBeDefined();
    expect(localStorageMock.clear).toBeDefined();
  });

  it('should make localStorage available globally', () => {
    setupDesktopTest();

    expect(globalThis.localStorage).toBeDefined();
    expect(typeof globalThis.localStorage.getItem).toBe('function');
  });

  it('should return a fresh mock each time', () => {
    const mock1 = setupDesktopTest();
    mock1.setItem('key', 'value1');

    vi.unstubAllGlobals();

    const mock2 = setupDesktopTest();
    expect(mock2.getItem('key')).toBeNull();
  });
});

describe('setupDesktopTestWithStore', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return localStorage mock and useDesktopStore', async () => {
    const { localStorageMock, useDesktopStore } = await setupDesktopTestWithStore();

    expect(localStorageMock).toBeDefined();
    expect(useDesktopStore).toBeDefined();
    expect(typeof useDesktopStore).toBe('function');
  });

  it('should reset desktopStore state', async () => {
    const { useDesktopStore } = await setupDesktopTestWithStore();

    const state = useDesktopStore.getState();
    expect(state.windows).toEqual([]);
    expect(state.icons).toEqual([]);
    expect(state.fsNodes).toEqual([]);
  });
});
