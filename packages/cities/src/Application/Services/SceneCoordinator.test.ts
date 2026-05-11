import { describe, it, expect, beforeEach } from 'vitest';
import { SceneCoordinator } from './SceneCoordinator';

describe('SceneCoordinator', () => {
  let coordinator: SceneCoordinator;

  beforeEach(() => {
    coordinator = new SceneCoordinator();
  });

  describe('initialize', () => {
    it('should initialize with canvas dimensions', () => {
      coordinator.initialize(800, 600);

      expect(coordinator.isInitialized()).toBe(true);

      const bounds = coordinator.getBounds();
      expect(bounds.size.x).toBe(800);
      expect(bounds.size.z).toBe(600);
    });

    it('should set center offset correctly', () => {
      coordinator.initialize(800, 600);

      const offset = coordinator.getCenterOffset();
      expect(offset.x).toBe(400);
      expect(offset.y).toBe(300);
    });
  });

  describe('initializeFromPolygon', () => {
    it('should initialize from polygon', () => {
      const polygon = [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
        { x: 200, y: 200 },
        { x: 100, y: 200 },
      ];

      coordinator.initializeFromPolygon(polygon);

      expect(coordinator.isInitialized()).toBe(true);

      const bounds = coordinator.getBounds();
      expect(bounds.size.x).toBe(100);
      expect(bounds.size.z).toBe(100);
    });

    it('should throw for empty polygon', () => {
      expect(() => {
        coordinator.initializeFromPolygon([]);
      }).toThrow('Cannot initialize from empty polygon');
    });
  });

  describe('canvasToWorld', () => {
    beforeEach(() => {
      coordinator.initialize(800, 600);
    });

    it('should convert canvas center to world origin', () => {
      const world = coordinator.canvasToWorld(400, 300);

      // Use Math.abs to handle -0 vs +0 (both are numerically equal)
      expect(Math.abs(world.x)).toBe(0);
      expect(world.y).toBe(0);
      expect(Math.abs(world.z)).toBe(0);
    });

    it('should convert top-left corner correctly', () => {
      // Canvas top-left (0, 0)
      // centerX = 400, centerY = 300
      // worldX = -(0 - 400) = 400 (flipped for correct orientation)
      // worldZ = -(0 - 300) = 300
      const world = coordinator.canvasToWorld(0, 0);

      expect(world.x).toBe(400);
      expect(world.z).toBe(300);
    });

    it('should convert bottom-right corner correctly', () => {
      // Canvas bottom-right (800, 600)
      // worldX = -(800 - 400) = -400 (flipped)
      // worldZ = -(600 - 300) = -300
      const world = coordinator.canvasToWorld(800, 600);

      expect(world.x).toBe(-400);
      expect(world.z).toBe(-300);
    });

    it('should apply elevation correctly', () => {
      const world = coordinator.canvasToWorld(400, 300, 15);

      expect(world.y).toBe(15);
    });
  });

  describe('worldToCanvas', () => {
    beforeEach(() => {
      coordinator.initialize(800, 600);
    });

    it('should convert world origin to canvas center', () => {
      const canvas = coordinator.worldToCanvas(0, 0);

      expect(canvas.x).toBe(400);
      expect(canvas.y).toBe(300);
    });

    it('should be inverse of canvasToWorld', () => {
      const canvasPoints = [
        { x: 100, y: 200 },
        { x: 400, y: 300 },
        { x: 700, y: 500 },
      ];

      for (const canvas of canvasPoints) {
        const world = coordinator.canvasToWorld(canvas.x, canvas.y);
        const backToCanvas = coordinator.worldToCanvas(world.x, world.z);

        expect(backToCanvas.x).toBeCloseTo(canvas.x);
        expect(backToCanvas.y).toBeCloseTo(canvas.y);
      }
    });
  });

  describe('canvasPolygonToWorld', () => {
    beforeEach(() => {
      coordinator.initialize(800, 600);
    });

    it('should convert entire polygon', () => {
      const canvasPolygon = [
        { x: 350, y: 250 },
        { x: 450, y: 250 },
        { x: 450, y: 350 },
        { x: 350, y: 350 },
      ];

      const worldPolygon = coordinator.canvasPolygonToWorld(canvasPolygon, 0);

      expect(worldPolygon).toHaveLength(4);

      // All points should be centered
      // Canvas center is (400, 300)
      // Top-left canvas (350, 250) -> world (50, 0, 50) — X flipped
      expect(worldPolygon[0].x).toBe(50);
      expect(worldPolygon[0].z).toBe(50);
    });
  });

  describe('getTerrainGeometryParams', () => {
    beforeEach(() => {
      coordinator.initialize(800, 600);
    });

    it('should return geometry params with correct elevation', () => {
      const polygon = [
        { x: 350, y: 250 },
        { x: 450, y: 250 },
      ];

      const params = coordinator.getTerrainGeometryParams(polygon, 10, 0.01);

      expect(params.elevation).toBe(10.01);
      expect(params.zLevel).toBe(0.01);
      expect(params.points).toHaveLength(2);
    });
  });

  describe('getRecommendedCameraPosition', () => {
    beforeEach(() => {
      coordinator.initialize(800, 600);
    });

    it('should return camera position based on scene size', () => {
      const pos = coordinator.getRecommendedCameraPosition();

      // Max dimension is 800, so camera should be elevated and at south (Z negative)
      expect(pos.x).toBe(0); // Centered
      expect(pos.y).toBeGreaterThan(0); // Elevated
      expect(pos.z).toBeLessThan(0); // At south (Z negative) to match 2D map orientation
    });

    it('should respect distance factor', () => {
      const pos1 = coordinator.getRecommendedCameraPosition(1);
      const pos2 = coordinator.getRecommendedCameraPosition(2);

      // pos2 should be further back than pos1
      expect(pos2.y).toBeGreaterThan(pos1.y);
      expect(pos2.z).toBeLessThan(pos1.z); // More negative = further south
    });
  });

  describe('getCameraTarget', () => {
    beforeEach(() => {
      coordinator.initialize(800, 600);
    });

    it('should return scene center at ground level', () => {
      const target = coordinator.getCameraTarget();

      expect(target.x).toBe(0); // Centered
      expect(target.y).toBe(0); // Ground level
      expect(target.z).toBe(0); // Centered
    });
  });

  describe('reset', () => {
    it('should clear initialization state', () => {
      coordinator.initialize(800, 600);
      expect(coordinator.isInitialized()).toBe(true);

      coordinator.reset();

      expect(coordinator.isInitialized()).toBe(false);
      expect(() => coordinator.getBounds()).toThrow('not initialized');
    });
  });

  describe('getBounds when not initialized', () => {
    it('should throw error', () => {
      expect(() => coordinator.getBounds()).toThrow('not initialized');
    });
  });
});
