import { describe, it, expect } from 'vitest'
import { BuildingWindowService } from './BuildingWindowService'
import { DayNightCycleService } from './DayNightCycleService'

describe('BuildingWindowService', () => {
  describe('getWindowPattern', () => {
    it('should return consistent pattern for same building and time', () => {
      const pattern1 = BuildingWindowService.getWindowPattern('building-1', 22)
      const pattern2 = BuildingWindowService.getWindowPattern('building-1', 22)

      // Same seed should produce same pattern
      expect(pattern1.litWindows).toEqual(pattern2.litWindows)
    })

    it('should return different patterns for different buildings', () => {
      const pattern1 = BuildingWindowService.getWindowPattern('building-1', 22)
      const pattern2 = BuildingWindowService.getWindowPattern('building-2', 22)

      // Different seeds should produce different patterns
      expect(pattern1.litWindows).not.toEqual(pattern2.litWindows)
    })

    it('should have correct grid dimensions', () => {
      const pattern = BuildingWindowService.getWindowPattern('test', 20)

      expect(pattern.litWindows.length).toBe(4)  // COLS
      expect(pattern.litWindows[0].length).toBe(10) // ROWS
    })

    it('should have emissive properties from atmosphere', () => {
      const pattern = BuildingWindowService.getWindowPattern('test', 22)
      const atmosphere = DayNightCycleService.getAtmosphereParams(22)

      expect(pattern.emissiveColor).toBe(atmosphere.windowEmissiveColor)
      expect(pattern.emissiveIntensity).toBe(atmosphere.windowEmissiveIntensity)
    })
  })

  describe('calculateLitFraction', () => {
    it('should be high at night (22:00)', () => {
      const pattern = BuildingWindowService.getWindowPattern('test', 22)
      const litFraction = BuildingWindowService.getActualLitFraction(pattern.litWindows)

      // High lit fraction at night
      expect(litFraction).toBeGreaterThan(0.5)
    })

    it('should be low during day (13:00)', () => {
      const pattern = BuildingWindowService.getWindowPattern('test', 13)
      const litFraction = BuildingWindowService.getActualLitFraction(pattern.litWindows)

      // Low lit fraction during day
      expect(litFraction).toBeLessThan(0.2)
    })

    it('should transition during golden hour', () => {
      const morningPattern = BuildingWindowService.getWindowPattern('test', 7)
      const morningFraction = BuildingWindowService.getActualLitFraction(morningPattern.litWindows)

      // Somewhere between 0 and 0.3
      expect(morningFraction).toBeLessThan(0.4)
    })
  })

  describe('flattenGrid', () => {
    it('should flatten 2D grid to 1D array', () => {
      const grid = [
        [true, false],
        [false, true]
      ]

      const flattened = BuildingWindowService.flattenGrid(grid)
      expect(flattened).toEqual([true, false, false, true])
    })

    it('should handle empty grid', () => {
      const flattened = BuildingWindowService.flattenGrid([])
      expect(flattened).toEqual([])
    })
  })

  describe('countLitWindows', () => {
    it('should count lit windows correctly', () => {
      const grid = [
        [true, false, true],
        [false, true, false]
      ]

      expect(BuildingWindowService.countLitWindows(grid)).toBe(3)
    })
  })

  describe('getActualLitFraction', () => {
    it('should calculate fraction correctly', () => {
      // Use the actual grid size: 4 columns x 10 rows = 40 windows
      const grid = [
        [true, true, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false]
      ]

      // 2 out of 40 lit = 0.05
      expect(BuildingWindowService.getActualLitFraction(grid)).toBe(0.05)
    })

    it('should handle full grid', () => {
      const allTrueGrid = [
        [true, true, true, true, true, true, true, true, true, true],
        [true, true, true, true, true, true, true, true, true, true],
        [true, true, true, true, true, true, true, true, true, true],
        [true, true, true, true, true, true, true, true, true, true]
      ]

      expect(BuildingWindowService.getActualLitFraction(allTrueGrid)).toBe(1.0)
    })

    it('should handle empty grid', () => {
      const allFalseGrid = [
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false],
        [false, false, false, false, false, false, false, false, false, false]
      ]

      expect(BuildingWindowService.getActualLitFraction(allFalseGrid)).toBe(0.0)
    })
  })

  describe('getWindowUV', () => {
    it('should return correct UV coordinates', () => {
      // 4 columns x 10 rows
      // Column 0: u = 0.00, width = 0.25
      // Row 0: v = 0.00, height = 0.10
      const uv0 = BuildingWindowService.getWindowUV(0, 0)
      expect(uv0.u).toBe(0)
      expect(uv0.v).toBe(0)
      expect(uv0.width).toBe(0.25)
      expect(uv0.height).toBe(0.10)

      // Column 3: u = 0.75
      // Row 9: v = 0.90
      const uv3_9 = BuildingWindowService.getWindowUV(3, 9)
      expect(uv3_9.u).toBe(0.75)
      expect(uv3_9.v).toBe(0.90)
    })
  })

  describe('getLitWindowUVs', () => {
    it('should return UVs only for lit windows', () => {
      const grid = [
        [true, false],
        [false, true],
        [true, true],
        [false, false]
      ]

      const uvs = BuildingWindowService.getLitWindowUVs(grid)
      expect(uvs).toHaveLength(4) // 4 lit windows
    })

    it('should return empty array for all unlit', () => {
      const grid = [
        [false, false],
        [false, false]
      ]

      const uvs = BuildingWindowService.getLitWindowUVs(grid)
      expect(uvs).toHaveLength(0)
    })
  })

  describe('determinism', () => {
    it('should produce deterministic patterns with string seed', () => {
      // Multiple calls with same seed should produce same pattern
      const seeds = ['building-1', 'building-2', 'test-3']

      for (const seed of seeds) {
        const pattern1 = BuildingWindowService.getWindowPattern(seed, 22)
        const pattern2 = BuildingWindowService.getWindowPattern(seed, 22)
        expect(pattern1.litWindows).toEqual(pattern2.litWindows)
      }
    })

    it('should produce different patterns for different times', () => {
      const pattern12 = BuildingWindowService.getWindowPattern('test', 12)
      const pattern22 = BuildingWindowService.getWindowPattern('test', 22)

      // Day vs night should have different lit fractions
      const fraction12 = BuildingWindowService.getActualLitFraction(pattern12.litWindows)
      const fraction22 = BuildingWindowService.getActualLitFraction(pattern22.litWindows)

      expect(fraction12).toBeLessThan(fraction22)
    })
  })
})