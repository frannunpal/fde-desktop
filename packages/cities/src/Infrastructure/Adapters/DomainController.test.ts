/**
 * DomainController Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { ZOOM_LIMITS } from '../../Shared/Constants';

describe('DomainController', () => {
  let controller: DomainController;

  beforeEach(() => {
    controller = new DomainController(800, 600);
  });

  describe('constructor', () => {
    it('should initialize with default values', () => {
      expect(controller.zoom).toBe(1);
      expect(controller.width).toBe(800);
      expect(controller.height).toBe(600);
      expect(controller.origin.x).toBe(0);
      expect(controller.origin.y).toBe(0);
    });
  });

  describe('zoom', () => {
    it('should clamp zoom to minimum limit', () => {
      controller.zoom = 0.1;
      expect(controller.zoom).toBe(ZOOM_LIMITS.min);
    });

    it('should clamp zoom to maximum limit', () => {
      controller.zoom = 100;
      expect(controller.zoom).toBe(ZOOM_LIMITS.max);
    });

    it('should accept valid zoom values', () => {
      controller.zoom = 5;
      expect(controller.zoom).toBe(5);
    });
  });

  describe('worldToScreen / screenToWorld', () => {
    it('should be inverse operations', () => {
      const worldPoint = new Vector2(100, 50);

      const screenPoint = controller.worldToScreen(worldPoint);
      const backToWorld = controller.screenToWorld(screenPoint);

      expect(backToWorld.x).toBeCloseTo(worldPoint.x, 5);
      expect(backToWorld.y).toBeCloseTo(worldPoint.y, 5);
    });

    it('should scale correctly with zoom', () => {
      const worldPoint = new Vector2(100, 100);
      controller.zoom = 2;

      const screenPoint = controller.worldToScreen(worldPoint);

      expect(screenPoint.x).toBe(200);
      expect(screenPoint.y).toBe(200);
    });

    it('should translate correctly with origin', () => {
      const worldPoint = new Vector2(100, 100);
      controller.pan(new Vector2(50, 50));

      const screenPoint = controller.worldToScreen(worldPoint);

      // worldToScreen: screen = (world - origin) * zoom
      // After pan(50,50), origin moves by (50/zoom) = (50, 50)
      // So origin is (50, 50)
      // screen = (100 - 50, 100 - 50) * 1 = (50, 50)
      expect(screenPoint.x).toBe(50);
      expect(screenPoint.y).toBe(50);
    });
  });

  describe('pan', () => {
    it('should move origin correctly', () => {
      controller.pan(new Vector2(100, 50));

      // pan moves origin by delta/zoom
      expect(controller.origin.x).toBe(100);
      expect(controller.origin.y).toBe(50);
    });

    it('should scale pan delta with zoom', () => {
      controller.zoom = 2;
      controller.pan(new Vector2(100, 100));

      // pan = delta / zoom = (100/2, 100/2) = (50, 50)
      expect(controller.origin.x).toBe(50);
      expect(controller.origin.y).toBe(50);
    });
  });

  describe('panTo', () => {
    it('should center on world coordinate', () => {
      const target = new Vector2(400, 300);
      controller.panTo(target);

      // World center should be at target
      // origin = target - worldDimensions/2
      const worldDims = controller.worldDimensions();
      expect(controller.origin.x).toBe(target.x - worldDims.x / 2);
      expect(controller.origin.y).toBe(target.y - worldDims.y / 2);
    });
  });

  describe('worldDimensions', () => {
    it('should return visible world size', () => {
      const dims = controller.worldDimensions();

      expect(dims.x).toBe(800);
      expect(dims.y).toBe(600);
    });

    it('should scale with zoom', () => {
      controller.zoom = 2;
      const dims = controller.worldDimensions();

      expect(dims.x).toBe(400);
      expect(dims.y).toBe(300);
    });
  });

  describe('onScreen', () => {
    it('should return true for points inside viewport', () => {
      const point = new Vector2(400, 300);
      expect(controller.onScreen(point)).toBe(true);
    });

    it('should return false for points outside viewport', () => {
      const point = new Vector2(1000, 1000);
      expect(controller.onScreen(point)).toBe(false);
    });
  });

  describe('zoomAtPoint', () => {
    it('should maintain world position under screen point', () => {
      const screenPoint = new Vector2(400, 300);
      const worldBefore = controller.screenToWorld(screenPoint);

      controller.zoomAtPoint(screenPoint, 2);

      const worldAfter = controller.screenToWorld(screenPoint);

      expect(worldAfter.x).toBeCloseTo(worldBefore.x, 5);
      expect(worldAfter.y).toBeCloseTo(worldBefore.y, 5);
    });
  });

  describe('updateDimensions', () => {
    it('should update viewport size', () => {
      controller.updateDimensions(1024, 768);

      expect(controller.width).toBe(1024);
      expect(controller.height).toBe(768);
    });
  });

  describe('reset', () => {
    it('should reset to default state', () => {
      controller.zoom = 5;
      controller.pan(new Vector2(100, 100));

      controller.reset();

      expect(controller.zoom).toBe(1);
      expect(controller.origin.x).toBe(0);
      expect(controller.origin.y).toBe(0);
    });
  });

  describe('clone', () => {
    it('should create independent copy', () => {
      controller.zoom = 3;
      const deltaInWorld = 50 / controller.zoom; // 16.67
      controller.pan(new Vector2(50, 50));

      const clone = controller.clone();

      expect(clone.zoom).toBe(3);
      expect(clone.origin.x).toBeCloseTo(deltaInWorld, 2);
      expect(clone).not.toBe(controller);

      // Mutating clone should not affect original
      clone.zoom = 1;
      expect(controller.zoom).toBe(3);
    });
  });
});
