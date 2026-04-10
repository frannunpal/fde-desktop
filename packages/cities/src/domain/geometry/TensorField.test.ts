/**
 * Tests for TensorField
 */

import { describe, it, expect, beforeEach } from 'bun:test';
import { Vector2 } from 'three';
import { TensorField, DEFAULT_NOISE_PARAMS } from './TensorField';

describe('TensorField', () => {
  let field: TensorField;

  beforeEach(() => {
    field = new TensorField(DEFAULT_NOISE_PARAMS);
  });

  describe('addGrid', () => {
    it('adds a grid field', () => {
      field.addGrid(new Vector2(50, 50), 100, 1, 0);
      expect(field.getBasisFields()).toHaveLength(1);
    });

    it('multiple grids can be added', () => {
      field.addGrid(new Vector2(0, 0), 100, 1, 0);
      field.addGrid(new Vector2(100, 100), 100, 1, Math.PI / 4);
      expect(field.getBasisFields()).toHaveLength(2);
    });
  });

  describe('addRadial', () => {
    it('adds a radial field', () => {
      field.addRadial(new Vector2(50, 50), 100, 1);
      expect(field.getBasisFields()).toHaveLength(1);
    });
  });

  describe('samplePoint', () => {
    it('returns horizontal default tensor when no fields', () => {
      const tensor = field.samplePoint(new Vector2(50, 50));
      // Default is horizontal tensor (r=1, horizontal direction)
      expect(tensor.r).toBe(1);
    });

    it('returns valid tensor when grid is added', () => {
      field.addGrid(new Vector2(50, 50), 100, 1, 0);
      const tensor = field.samplePoint(new Vector2(50, 50));
      expect(tensor.r).toBeGreaterThan(0);
    });

    it('returns zero tensor in sea', () => {
      field.addGrid(new Vector2(50, 50), 100, 1, 0);

      // Set sea polygon
      field.sea = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];

      const tensor = field.samplePoint(new Vector2(50, 50));
      expect(tensor.r).toBe(0);
    });

    it('returns zero tensor in river', () => {
      field.addGrid(new Vector2(50, 50), 100, 1, 0);

      // Set river polygon
      field.river = [
        new Vector2(40, 0),
        new Vector2(60, 0),
        new Vector2(60, 100),
        new Vector2(40, 100),
      ];

      const tensor = field.samplePoint(new Vector2(50, 50));
      expect(tensor.r).toBe(0);
    });
  });

  describe('onLand', () => {
    it('returns true when not in sea or river', () => {
      expect(field.onLand(new Vector2(50, 50))).toBe(true);
    });

    it('returns false when in sea', () => {
      field.sea = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];

      expect(field.onLand(new Vector2(50, 50))).toBe(false);
    });

    it('returns false when in river', () => {
      field.river = [
        new Vector2(40, 0),
        new Vector2(60, 0),
        new Vector2(60, 100),
        new Vector2(40, 100),
      ];

      expect(field.onLand(new Vector2(50, 50))).toBe(false);
    });

    it('ignores river when ignoreRiver is true', () => {
      field.river = [
        new Vector2(40, 0),
        new Vector2(60, 0),
        new Vector2(60, 100),
        new Vector2(40, 100),
      ];

      field.ignoreRiver = true;
      expect(field.onLand(new Vector2(50, 50))).toBe(true);
    });
  });

  describe('reset', () => {
    it('clears all fields', () => {
      field.addGrid(new Vector2(50, 50), 100, 1, 0);
      field.addRadial(new Vector2(0, 0), 100, 1);
      field.parks = [[new Vector2(0, 0)]];
      field.sea = [new Vector2(0, 0)];
      field.river = [new Vector2(0, 0)];

      field.reset();

      expect(field.getBasisFields()).toHaveLength(0);
      expect(field.parks).toHaveLength(0);
      expect(field.sea).toHaveLength(0);
      expect(field.river).toHaveLength(0);
    });
  });

  describe('getCentrePoints', () => {
    it('returns centers of all fields', () => {
      field.addGrid(new Vector2(10, 10), 100, 1, 0);
      field.addRadial(new Vector2(50, 50), 100, 1);

      const centers = field.getCentrePoints();

      expect(centers).toHaveLength(2);
      expect(centers[0].x).toBe(10);
      expect(centers[1].x).toBe(50);
    });
  });

  describe('globalNoise', () => {
    it('can enable and disable global noise', () => {
      expect(field.noiseParams.globalNoise).toBe(false);

      field.enableGlobalNoise(45, 200);
      expect(field.noiseParams.globalNoise).toBe(true);
      expect(field.noiseParams.noiseAngleGlobal).toBe(45);
      expect(field.noiseParams.noiseSizeGlobal).toBe(200);

      field.disableGlobalNoise();
      expect(field.noiseParams.globalNoise).toBe(false);
    });
  });
});