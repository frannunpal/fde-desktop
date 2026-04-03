import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { waitForContainer } from '../../src/utils/waitForContainer';

describe('waitForContainer', () => {
  let container: HTMLElement | null = null;

  beforeEach(() => {
    container = null;
  });

  afterEach(() => {
    if (container) {
      container.remove();
    }
  });

  it('should resolve immediately if container exists', async () => {
    container = document.createElement('div');
    container.id = 'test-container';
    document.body.appendChild(container);

    const result = await waitForContainer('test-container');

    expect(result).toBe(container);
  });

  it('should wait for container to appear', async () => {
    const promise = waitForContainer('delayed-container', 3000);

    // Container doesn't exist yet
    expect(document.getElementById('delayed-container')).toBeNull();

    // Add container after 500ms
    setTimeout(() => {
      container = document.createElement('div');
      container.id = 'delayed-container';
      document.body.appendChild(container);
    }, 500);

    const result = await promise;

    expect(result).toBe(container);
    expect(result.id).toBe('delayed-container');
  });

  it('should reject if container not found within timeout', async () => {
    await expect(waitForContainer('non-existent-container', 1000)).rejects.toThrow(
      'Container #non-existent-container not found after 1000ms',
    );
  });

  it('should use custom timeout', async () => {
    const customTimeout = 500;

    const startTime = Date.now();
    await expect(waitForContainer('missing-container', customTimeout)).rejects.toThrow();
    const endTime = Date.now();

    // Should timeout around the custom timeout (with some tolerance)
    expect(endTime - startTime).toBeGreaterThanOrEqual(customTimeout - 100);
    expect(endTime - startTime).toBeLessThan(customTimeout + 500);
  });

  it('should cleanup interval on success after waiting', async () => {
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval');

    const promise = waitForContainer('cleanup-test', 2000);

    // Add container after a short delay (so interval is actually created)
    setTimeout(() => {
      container = document.createElement('div');
      container.id = 'cleanup-test';
      document.body.appendChild(container);
    }, 100);

    await promise;

    expect(clearIntervalSpy).toHaveBeenCalled();
    clearIntervalSpy.mockRestore();
  });

  it('should cleanup interval on timeout', async () => {
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval');

    await expect(waitForContainer('timeout-test', 100)).rejects.toThrow();

    expect(clearIntervalSpy).toHaveBeenCalled();
    clearIntervalSpy.mockRestore();
  });

  it('should find container in nested DOM structure', async () => {
    const parent = document.createElement('div');
    parent.id = 'parent-container';
    document.body.appendChild(parent);

    const promise = waitForContainer('nested-container', 2000);

    setTimeout(() => {
      container = document.createElement('div');
      container.id = 'nested-container';
      parent.appendChild(container);
    }, 100);

    const result = await promise;
    expect(result.id).toBe('nested-container');

    parent.remove();
  });
});
