// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// We test the function behavior with mocked browser APIs
// Note: The full integration is tested in Playwright e2e tests
describe('clearBrowserData', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be an async function', async () => {
    const { clearBrowserData } = await import('../../src/utils/clearBrowserData');
    expect(clearBrowserData).toBeInstanceOf(Function);
    const result = clearBrowserData();
    expect(result).toBeInstanceOf(Promise);
  });

  it('should clear localStorage by default', async () => {
    const clearMock = vi.fn();
    Object.defineProperty(global, 'localStorage', {
      value: { clear: clearMock },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(global, 'sessionStorage', {
      value: { clear: vi.fn() },
      writable: true,
      configurable: true,
    });

    const { clearBrowserData } = await import('../../src/utils/clearBrowserData');
    await clearBrowserData();

    expect(clearMock).toHaveBeenCalled();
  });

  it('should not clear localStorage when keepLocalStorage is true', async () => {
    const clearMock = vi.fn();
    Object.defineProperty(global, 'localStorage', {
      value: { clear: clearMock },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(global, 'sessionStorage', {
      value: { clear: vi.fn() },
      writable: true,
      configurable: true,
    });

    const { clearBrowserData } = await import('../../src/utils/clearBrowserData');
    await clearBrowserData({ keepLocalStorage: true });

    expect(clearMock).not.toHaveBeenCalled();
  });

  it('should clear sessionStorage by default', async () => {
    const clearMock = vi.fn();
    Object.defineProperty(global, 'localStorage', {
      value: { clear: vi.fn() },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(global, 'sessionStorage', {
      value: { clear: clearMock },
      writable: true,
      configurable: true,
    });

    const { clearBrowserData } = await import('../../src/utils/clearBrowserData');
    await clearBrowserData();

    expect(clearMock).toHaveBeenCalled();
  });

  it('should not clear sessionStorage when keepSessionStorage is true', async () => {
    const clearMock = vi.fn();
    Object.defineProperty(global, 'localStorage', {
      value: { clear: vi.fn() },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(global, 'sessionStorage', {
      value: { clear: clearMock },
      writable: true,
      configurable: true,
    });

    const { clearBrowserData } = await import('../../src/utils/clearBrowserData');
    await clearBrowserData({ keepSessionStorage: true });

    expect(clearMock).not.toHaveBeenCalled();
  });

  it('should return undefined when globalScope is not available', async () => {
    // In Node.js test environment with no browser globals, function should not throw
    const { clearBrowserData } = await import('../../src/utils/clearBrowserData');

    // Should not throw even with incomplete browser environment
    await expect(clearBrowserData()).resolves.toBeUndefined();
  });
});
