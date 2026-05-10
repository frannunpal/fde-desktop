import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { yieldToMain } from './yield';

describe('yieldToMain', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should return a Promise', () => {
    // Arrange & Act
    const result = yieldToMain();

    // Assert
    expect(result).toBeInstanceOf(Promise);
    // Resolve the pending timer so the test doesn't hang
    vi.runAllTimers();
  });

  it('should resolve after yielding (setTimeout fallback)', async () => {
    // Arrange — remove scheduler from window to force setTimeout path
    const originalScheduler = (window as unknown as Record<string, unknown>).scheduler;
    delete (window as unknown as Record<string, unknown>).scheduler;

    // Act
    let resolved = false;
    const promise = yieldToMain().then(() => {
      resolved = true;
    });

    expect(resolved).toBe(false);
    vi.runAllTimers();
    await promise;

    // Assert
    expect(resolved).toBe(true);

    // Restore
    if (originalScheduler !== undefined) {
      (window as unknown as Record<string, unknown>).scheduler = originalScheduler;
    }
  });

  it('should use scheduler.yield() when available', async () => {
    // Arrange
    vi.useRealTimers();
    const yieldMock = vi.fn().mockResolvedValue(undefined);
    (window as unknown as Record<string, unknown>).scheduler = { yield: yieldMock };

    // Act
    await yieldToMain();

    // Assert
    expect(yieldMock).toHaveBeenCalledOnce();

    // Cleanup
    delete (window as unknown as Record<string, unknown>).scheduler;
  });

  it('should fall back to setTimeout if scheduler.yield throws', async () => {
    // Arrange
    vi.useRealTimers();
    (window as unknown as Record<string, unknown>).scheduler = {
      yield: vi.fn().mockRejectedValue(new Error('scheduler error')),
    };

    // Act — should not throw
    let resolved = false;
    const promise = yieldToMain().then(() => {
      resolved = true;
    });

    await promise;

    // Assert
    expect(resolved).toBe(true);

    // Cleanup
    delete (window as unknown as Record<string, unknown>).scheduler;
  });

  it('should fall back to setTimeout if scheduler exists but yield is not a function', async () => {
    // Arrange
    vi.useRealTimers();
    (window as unknown as Record<string, unknown>).scheduler = { yield: 'not-a-function' };

    // Act
    let resolved = false;
    const promise = yieldToMain().then(() => {
      resolved = true;
    });

    await promise;

    // Assert
    expect(resolved).toBe(true);

    // Cleanup
    delete (window as unknown as Record<string, unknown>).scheduler;
  });
});
