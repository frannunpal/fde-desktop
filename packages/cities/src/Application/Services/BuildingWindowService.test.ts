import { describe, it, expect } from 'vitest';
import { BuildingWindowService } from './BuildingWindowService';
import { DayNightCycleService } from './DayNightCycleService';

describe('BuildingWindowService', () => {
  describe('getWindowPattern', () => {
    it('should return consistent pattern for same building and atmosphere', () => {
      // Arrange
      const nightParams = DayNightCycleService.getAtmosphereParams(22);

      // Act
      const pattern1 = BuildingWindowService.getWindowPattern(
        'building-1',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );
      const pattern2 = BuildingWindowService.getWindowPattern(
        'building-1',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );

      // Assert: same seed → same lit window positions
      expect(pattern1.litWindows).toEqual(pattern2.litWindows);
    });

    it('should return different patterns for different buildings', () => {
      const nightParams = DayNightCycleService.getAtmosphereParams(22);
      const pattern1 = BuildingWindowService.getWindowPattern(
        'building-1',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );
      const pattern2 = BuildingWindowService.getWindowPattern(
        'building-2',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );

      expect(pattern1.litWindows).not.toEqual(pattern2.litWindows);
    });

    it('should have correct grid dimensions', () => {
      const pattern = BuildingWindowService.getWindowPattern('test');

      expect(pattern.litWindows.length).toBe(4); // COLS
      expect(pattern.litWindows[0].length).toBe(10); // ROWS
    });

    it('should return emissiveIntensity 0 during day', () => {
      // Arrange: midday params have windowEmissiveIntensity = 0
      const dayParams = DayNightCycleService.getAtmosphereParams(12);

      // Act
      const pattern = BuildingWindowService.getWindowPattern(
        'test',
        dayParams.windowEmissiveIntensity,
        dayParams.windowLitFraction,
      );

      // Assert
      expect(pattern.emissiveIntensity).toBe(0);
    });

    it('should return emissiveIntensity > 0 at night', () => {
      const nightParams = DayNightCycleService.getAtmosphereParams(22);
      const pattern = BuildingWindowService.getWindowPattern(
        'test',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );

      expect(pattern.emissiveIntensity).toBeGreaterThan(1);
    });

    it('should use warm amber color at night', () => {
      const nightParams = DayNightCycleService.getAtmosphereParams(22);
      const pattern = BuildingWindowService.getWindowPattern(
        'test',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );

      expect(pattern.emissiveColor).toBe('#ffcc88');
    });
  });

  describe('calculateLitFraction', () => {
    it('should have high lit fraction at night (22:00)', () => {
      const nightParams = DayNightCycleService.getAtmosphereParams(22);
      const pattern = BuildingWindowService.getWindowPattern(
        'test',
        nightParams.windowEmissiveIntensity,
        nightParams.windowLitFraction,
      );
      const litFraction = BuildingWindowService.getActualLitFraction(pattern.litWindows);

      expect(litFraction).toBeGreaterThan(0.3);
    });

    it('should have zero lit fraction during day (13:00)', () => {
      const dayParams = DayNightCycleService.getAtmosphereParams(13);
      const pattern = BuildingWindowService.getWindowPattern(
        'test',
        dayParams.windowEmissiveIntensity,
        dayParams.windowLitFraction,
      );
      const litFraction = BuildingWindowService.getActualLitFraction(pattern.litWindows);

      expect(litFraction).toBe(0);
    });
  });

  describe('flattenGrid', () => {
    it('should flatten 2D grid to 1D array', () => {
      const grid = [
        [true, false],
        [false, true],
      ];

      const flattened = BuildingWindowService.flattenGrid(grid);
      expect(flattened).toEqual([true, false, false, true]);
    });

    it('should handle empty grid', () => {
      const flattened = BuildingWindowService.flattenGrid([]);
      expect(flattened).toEqual([]);
    });
  });

  describe('countLitWindows', () => {
    it('should count lit windows correctly', () => {
      const grid = [
        [true, false, true],
        [false, true, false],
      ];

      expect(BuildingWindowService.countLitWindows(grid)).toBe(3);
    });
  });

  describe('getActualLitFraction', () => {
    it('should calculate fraction correctly', () => {
      // 4 columns x 10 rows = 40 windows
      const grid = [
        [true, true, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
      ];

      expect(BuildingWindowService.getActualLitFraction(grid)).toBe(0.05);
    });

    it('should handle full grid', () => {
      const allTrueGrid = Array.from({ length: 4 }, () => Array(10).fill(true));
      expect(BuildingWindowService.getActualLitFraction(allTrueGrid)).toBe(1.0);
    });

    it('should handle empty grid', () => {
      const allFalseGrid = Array.from({ length: 4 }, () => Array(10).fill(false));
      expect(BuildingWindowService.getActualLitFraction(allFalseGrid)).toBe(0.0);
    });
  });

  describe('getWindowUV', () => {
    it('should return correct UV coordinates for first window', () => {
      const uv0 = BuildingWindowService.getWindowUV(0, 0);
      expect(uv0.u).toBe(0);
      expect(uv0.v).toBe(0);
      expect(uv0.width).toBe(0.25);
      expect(uv0.height).toBe(0.1);
    });

    it('should return correct UV for last window', () => {
      const uv = BuildingWindowService.getWindowUV(3, 9);
      expect(uv.u).toBe(0.75);
      expect(uv.v).toBe(0.9);
    });
  });

  describe('getLitWindowUVs', () => {
    it('should return UVs only for lit windows', () => {
      const grid = [
        [true, false],
        [false, true],
        [true, true],
        [false, false],
      ];

      const uvs = BuildingWindowService.getLitWindowUVs(grid);
      expect(uvs).toHaveLength(4);
    });

    it('should return empty array for all unlit', () => {
      const grid = [
        [false, false],
        [false, false],
      ];

      const uvs = BuildingWindowService.getLitWindowUVs(grid);
      expect(uvs).toHaveLength(0);
    });
  });

  describe('determinism', () => {
    it('should produce deterministic lit window positions with same seed', () => {
      const seeds = ['building-1', 'building-2', 'test-3'];
      const nightParams = DayNightCycleService.getAtmosphereParams(22);

      for (const seed of seeds) {
        const p1 = BuildingWindowService.getWindowPattern(
          seed,
          nightParams.windowEmissiveIntensity,
          nightParams.windowLitFraction,
        );
        const p2 = BuildingWindowService.getWindowPattern(
          seed,
          nightParams.windowEmissiveIntensity,
          nightParams.windowLitFraction,
        );
        expect(p1.litWindows).toEqual(p2.litWindows);
      }
    });
  });
});
