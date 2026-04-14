/**
 * MapGenerationWorkerProxy Tests
 *
 * Tests the worker proxy and fallback behavior.
 * Note: Workers don't run in Node.js test environment, so these tests
 * focus on the proxy logic and serialization.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Vector2 } from 'three';
import { serializePaths, deserializePaths, serializePoints, deserializePoints } from '../../Domain/ValueObjects/Serialization';

// Mock the Worker constructor
const mockWorker = {
  postMessage: vi.fn(),
  terminate: vi.fn(),
  onmessage: null,
  onerror: null,
};

// Mock Worker as a constructor function
class MockWorker {
  postMessage = mockWorker.postMessage;
  terminate = mockWorker.terminate;
  onmessage = null;
  onmessage = null;
  onerror = null;
}

// Only mock if Worker doesn't exist
if (typeof globalThis.Worker === 'undefined') {
  (globalThis as unknown as { Worker: unknown }).Worker = MockWorker;
}

describe('MapGenerationWorkerProxy', () => {
  beforeEach(() => {
    mockWorker.postMessage.mockClear();
    mockWorker.terminate.mockClear();
    mockWorker.onmessage = null;
    mockWorker.onerror = null;
  });

  afterEach(() => {
    // Bun:test doesn't have restoreAllMocks, clear manually
  });

  describe('Serialization utilities', () => {
    describe('serializePaths / deserializePaths', () => {
      it('should serialize empty paths', () => {
        const result = serializePaths([]);
        expect(result.lengths).toEqual([]);
        expect(result.data.length).toBe(0);
      });

      it('should serialize single path', () => {
        const paths: Vector2[][] = [[
          new Vector2(0, 0),
          new Vector2(10, 5),
          new Vector2(20, 10),
        ]];

        const serialized = serializePaths(paths);

        expect(serialized.lengths).toEqual([3]);
        expect(serialized.data.length).toBe(6); // 3 points * 2 coords
        expect(serialized.data[0]).toBe(0);
        expect(serialized.data[1]).toBe(0);
        expect(serialized.data[4]).toBe(20);
        expect(serialized.data[5]).toBe(10);
      });

      it('should serialize multiple paths', () => {
        const paths: Vector2[][] = [
          [new Vector2(1, 2), new Vector2(3, 4)],
          [new Vector2(5, 6)],
          [],
        ];

        const serialized = serializePaths(paths);

        expect(serialized.lengths).toEqual([2, 1, 0]);
        expect(serialized.data.length).toBe(6); // (2 + 1 + 0) * 2
      });

      it('should handle negative coordinates', () => {
        const paths: Vector2[][] = [[
          new Vector2(-100, -200),
          new Vector2(-50, -75),
        ]];

        const serialized = serializePaths(paths);
        const deserialized = deserializePaths(serialized);

        expect(deserialized[0][0].x).toBe(-100);
        expect(deserialized[0][0].y).toBe(-200);
        expect(deserialized[0][1].x).toBe(-50);
        expect(deserialized[0][1].y).toBe(-75);
      });

      it('should handle floating point precision', () => {
        const paths: Vector2[][] = [[
          new Vector2(0.123456789, 0.987654321),
          new Vector2(-0.5, 0.000001),
        ]];

        const serialized = serializePaths(paths);
        const deserialized = deserializePaths(serialized);

        // Float64Array preserves precision
        expect(deserialized[0][0].x).toBeCloseTo(0.123456789, 15);
        expect(deserialized[0][0].y).toBeCloseTo(0.987654321, 15);
        expect(deserialized[0][1].x).toBe(-0.5);
        expect(deserialized[0][1].y).toBeCloseTo(0.000001, 15);
      });

      it('should be round-trip safe', () => {
        // Generate random paths
        const paths: Vector2[][] = [];
        for (let i = 0; i < 5; i++) {
          const path: Vector2[] = [];
          const len = Math.floor(Math.random() * 10) + 1;
          for (let j = 0; j < len; j++) {
            path.push(new Vector2(
              Math.random() * 1000 - 500,
              Math.random() * 1000 - 500,
            ));
          }
          paths.push(path);
        }

        const serialized = serializePaths(paths);
        const deserialized = deserializePaths(serialized);

        expect(deserialized.length).toBe(paths.length);
        for (let i = 0; i < paths.length; i++) {
          expect(deserialized[i].length).toBe(paths[i].length);
          for (let j = 0; j < paths[i].length; j++) {
            expect(deserialized[i][j].x).toBeCloseTo(paths[i][j].x, 10);
            expect(deserialized[i][j].y).toBeCloseTo(paths[i][j].y, 10);
          }
        }
      });
    });

    describe('serializePoints / deserializePoints', () => {
      it('should serialize single array of points', () => {
        const points: Vector2[] = [
          new Vector2(0, 0),
          new Vector2(100, 100),
          new Vector2(200, 200),
        ];

        const serialized = serializePoints(points);
        const deserialized = deserializePoints(serialized);

        expect(deserialized.length).toBe(3);
        expect(deserialized[0].x).toBe(0);
        expect(deserialized[2].x).toBe(200);
      });

      it('should handle empty points', () => {
        const serialized = serializePoints([]);
        const deserialized = deserializePoints(serialized);
        expect(deserialized.length).toBe(0);
      });
    });

    describe('Transferable buffer', () => {
      it('should provide ArrayBuffer for transfer', () => {
        const paths: Vector2[][] = [[new Vector2(1, 2)]];
        const serialized = serializePaths(paths);

        // Float64Array.buffer is ArrayBuffer (transferable)
        expect(serialized.data.buffer).toBeInstanceOf(ArrayBuffer);
      });
    });
  });

  describe('Worker initialization', () => {
    it('should check Worker availability', () => {
      // Worker is mocked, so it should be "available"
      expect(typeof Worker).toBe('function');
    });

    it('should create Worker with module type', () => {
      // This would fail in Node.js but works with our mock
      const worker = new Worker('test.js', { type: 'module' });
      expect(worker).toBeDefined();
      expect(worker.postMessage).toBeDefined();
      expect(worker.terminate).toBeDefined();
    });
  });

  describe('Proxy behavior (without actual worker)', () => {
    it('should handle worker creation failure gracefully', async () => {
      // In Node.js tests, workers are mocked
      // The proxy should handle the case where init fails

      // This test verifies the structure is correct
      const { MapGenerationWorkerProxy } = await import('./MapGenerationWorkerProxy');

      const proxy = new MapGenerationWorkerProxy();

      // Should not throw when checking availability
      expect(() => proxy.isWorkerAvailable()).not.toThrow();
    });

    it('should terminate worker cleanly', async () => {
      const { MapGenerationWorkerProxy } = await import('./MapGenerationWorkerProxy');

      const proxy = new MapGenerationWorkerProxy();

      // Should not throw
      expect(() => proxy.terminate()).not.toThrow();

      // After terminate, worker should be null
      expect(proxy.isWorkerAvailable()).toBe(false);
    });
  });
});

describe('Vector2 conversion utilities', () => {
  it('should convert Vector2 to Point2D and back', async () => {
    const { vectorToPoint, pointToVector } = await import('../../Domain/ValueObjects/Serialization');

    const v = new Vector2(10, 20);
    const p = vectorToPoint(v);

    expect(p.x).toBe(10);
    expect(p.y).toBe(20);

    const v2 = pointToVector(p);
    expect(v2.x).toBe(10);
    expect(v2.y).toBe(20);
  });

  it('should convert arrays', async () => {
    const { vectorsToPoints, pointsToVectors } = await import('../../Domain/ValueObjects/Serialization');

    const vectors = [new Vector2(1, 2), new Vector2(3, 4)];
    const points = vectorsToPoints(vectors);

    expect(points).toHaveLength(2);
    expect(points[0]).toEqual({ x: 1, y: 2 });

    const back = pointsToVectors(points);
    expect(back).toHaveLength(2);
    expect(back[0].x).toBe(1);
    expect(back[0].y).toBe(2);
  });
});