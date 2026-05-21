/**
 * BuildingFilterWorkerProxy Tests
 *
 * Tests the worker proxy lifecycle and fallback behavior.
 * Note: Workers don't run in Node.js test environment, so these tests
 * focus on the proxy logic. The filtering logic is fully tested in
 * Shared/Utils/applyBuildingFilters.test.ts.
 *
 * Integration test note: Comlink-based worker communication requires a
 * real browser environment with working Worker postMessage. In jsdom/Node,
 * the proxy falls back to main-thread execution which is covered by the
 * pure function tests.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock the Worker constructor for environments without native Worker
const mockWorker = {
  postMessage: vi.fn(),
  terminate: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

class MockWorker {
  postMessage = mockWorker.postMessage;
  terminate = mockWorker.terminate;
  addEventListener = mockWorker.addEventListener;
  removeEventListener = mockWorker.removeEventListener;
}

// Only mock if Worker doesn't exist (Node.js test environment)
if (typeof globalThis.Worker === 'undefined') {
  (globalThis as unknown as { Worker: unknown }).Worker = MockWorker;
}

describe('BuildingFilterWorkerProxy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(async () => {
    // Terminate and reset singleton between tests
    const { terminateBuildingFilterWorker } = await import('./BuildingFilterWorkerProxy');
    terminateBuildingFilterWorker();
  });

  describe('Worker initialization', () => {
    it('should check Worker availability', () => {
      expect(typeof Worker).toBe('function');
    });

    it('should create Worker with module type', () => {
      const worker = new Worker('test.js', { type: 'module' });
      expect(worker).toBeDefined();
      expect(worker.terminate).toBeDefined();
      expect(worker.postMessage).toBeDefined();
    });
  });

  describe('Proxy lifecycle', () => {
    it('should handle worker creation failure gracefully', async () => {
      const { BuildingFilterWorkerProxy } = await import('./BuildingFilterWorkerProxy');

      const proxy = new BuildingFilterWorkerProxy();

      // Should not throw when checking availability
      expect(() => proxy.isWorkerAvailable()).not.toThrow();
    });

    it('should terminate worker cleanly', async () => {
      const { BuildingFilterWorkerProxy } = await import('./BuildingFilterWorkerProxy');

      const proxy = new BuildingFilterWorkerProxy();

      // Should not throw
      expect(() => proxy.terminate()).not.toThrow();

      // After terminate, worker should be null
      expect(proxy.isWorkerAvailable()).toBe(false);
    });

    it('getBuildingFilterWorker should return same singleton', async () => {
      const { getBuildingFilterWorker } = await import('./BuildingFilterWorkerProxy');

      const instance1 = getBuildingFilterWorker();
      const instance2 = getBuildingFilterWorker();

      expect(instance1).toBe(instance2);
    });

    it('terminateBuildingFilterWorker should reset singleton', async () => {
      const {
        getBuildingFilterWorker,
        terminateBuildingFilterWorker,
      } = await import('./BuildingFilterWorkerProxy');

      const instance1 = getBuildingFilterWorker();
      terminateBuildingFilterWorker();
      const instance2 = getBuildingFilterWorker();

      expect(instance1).not.toBe(instance2);
    });

    it('should fall back to main thread when Worker is unavailable', async () => {
      // Temporarily remove Worker
      const originalWorker = globalThis.Worker;
      delete (globalThis as unknown as Record<string, unknown>).Worker;

      const { BuildingFilterWorkerProxy } = await import('./BuildingFilterWorkerProxy');
      const proxy = new BuildingFilterWorkerProxy();

      // Worker should not be available
      expect(proxy.isWorkerAvailable()).toBe(false);

      // applyFilters should still work via fallback
      const result = await proxy.applyFilters([], {});
      expect(result).toEqual([]);

      // Restore Worker
      (globalThis as unknown as { Worker: unknown }).Worker = originalWorker;
    });
  });
});
