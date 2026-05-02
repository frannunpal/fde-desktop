/**
 * BuildingWindowService
 *
 * Generates deterministic window light patterns for buildings.
 * Uses SeededRandom for reproducible results based on building ID.
 *
 * This is a pure service with no dependencies on Three.js or React.
 * It can be tested without a browser.
 *
 * @see PLAN-3D-Refinado.md - Section 4.3: Ventanas de Edificios
 */

import { SeededRandom } from '../UseCases/SeededRandom'
import type { WindowLightPattern } from '../../Shared/Types/scene3d'
import { DayNightCycleService } from './DayNightCycleService'

/**
 * Window grid configuration
 */
const WINDOW_GRID = {
  ROWS: 10,  // Windows per column (vertical)
  COLS: 4    // Windows per row (horizontal per face)
} as const

/**
 * BuildingWindowService
 *
 * Provides window light patterns based on building ID and time of day.
 */
export class BuildingWindowService {
  /**
   * Get window light pattern for a building at a specific time
   *
   * @param buildingId - Unique building identifier (used for deterministic pattern)
   * @param timeOfDay - Hour of day (0-24)
   * @returns Window light pattern with lit windows grid and emissive properties
   */
  static getWindowPattern(buildingId: string, timeOfDay: number): WindowLightPattern {
    // Create deterministic RNG based on building ID
    const rng = new SeededRandom(buildingId)

    // Get atmosphere parameters for time of day
    const atmosphere = DayNightCycleService.getAtmosphereParams(timeOfDay)

    // Calculate lit fraction
    const litFraction = this.calculateLitFraction(timeOfDay)

    // Generate deterministic window grid
    const litWindows = this.generateWindowGrid(rng, litFraction)

    return {
      litWindows,
      emissiveColor: atmosphere.windowEmissiveColor,
      emissiveIntensity: atmosphere.windowEmissiveIntensity
    }
  }

  /**
   * Calculate fraction of windows that should be lit at a given time
   */
  private static calculateLitFraction(timeOfDay: number): number {
    const hour = ((timeOfDay % 24) + 24) % 24

    // Night (21:00 - 05:00): High fraction
    if (hour >= 21 || hour < 5) {
      return 0.7
    }

    // Dawn transition (05:00 - 07:00): Decreasing
    if (hour >= 5 && hour < 7) {
      return 0.7 - (hour - 5) * 0.2 // 0.7 -> 0.3
    }

    // Early morning (07:00 - 09:00): Low
    if (hour >= 7 && hour < 9) {
      return 0.3 - (hour - 7) * 0.15 // 0.3 -> 0.0
    }

    // Day (09:00 - 18:00): Minimal
    if (hour >= 9 && hour < 18) {
      return 0.05 // Some windows always lit (interior rooms, etc.)
    }

    // Evening transition (18:00 - 21:00): Increasing
    if (hour >= 18 && hour < 21) {
      return 0.05 + (hour - 18) * 0.217 // 0.05 -> 0.7
    }

    return 0.5
  }

  /**
   * Generate a deterministic window grid
   *
   * @param rng - Seeded random generator
   * @param litFraction - Fraction of windows to light
   * @returns 2D boolean array [cols][rows]
   */
  private static generateWindowGrid(
    rng: SeededRandom,
    litFraction: number
  ): boolean[][] {
    const grid: boolean[][] = []

    for (let col = 0; col < WINDOW_GRID.COLS; col++) {
      const column: boolean[] = []
      for (let row = 0; row < WINDOW_GRID.ROWS; row++) {
        // Use nextBoolean with litFraction as probability
        column.push(rng.nextBoolean(litFraction))
      }
      grid.push(column)
    }

    return grid
  }

  /**
   * Convert window grid to flat array for use with shaders
   *
   * @param grid - 2D boolean array from generateWindowGrid
   * @returns Flat array of lit positions [col0_row0, col0_row1, ...]
   */
  static flattenGrid(grid: boolean[][]): boolean[] {
    const result: boolean[] = []
    for (const column of grid) {
      result.push(...column)
    }
    return result
  }

  /**
   * Count lit windows in a grid
   */
  static countLitWindows(grid: boolean[][]): number {
    let count = 0
    for (const column of grid) {
      for (const isLit of column) {
        if (isLit) count++
      }
    }
    return count
  }

  /**
   * Calculate actual lit fraction from grid
   */
  static getActualLitFraction(grid: boolean[][]): number {
    const total = WINDOW_GRID.COLS * WINDOW_GRID.ROWS
    const lit = this.countLitWindows(grid)
    return lit / total
  }

  /**
   * Get window UV coordinates for a specific window
   *
   * @param col - Column index (0-3)
   * @param row - Row index (0-9)
   * @returns UV coordinates { u, v, width, height }
   */
  static getWindowUV(col: number, row: number): {
    u: number
    v: number
    width: number
    height: number
  } {
    const windowWidth = 1 / WINDOW_GRID.COLS
    const windowHeight = 1 / WINDOW_GRID.ROWS

    return {
      u: col * windowWidth,
      v: row * windowHeight,
      width: windowWidth,
      height: windowHeight
    }
  }

  /**
   * Get all lit window UV coordinates for a building face
   *
   * @param grid - Window grid
   * @returns Array of UV rectangles for lit windows
   */
  static getLitWindowUVs(grid: boolean[][]): Array<{
    u: number
    v: number
    width: number
    height: number
  }> {
    const result: Array<{
      u: number
      v: number
      width: number
      height: number
    }> = []

    for (let col = 0; col < grid.length; col++) {
      for (let row = 0; row < grid[col].length; row++) {
        if (grid[col][row]) {
          result.push(this.getWindowUV(col, row))
        }
      }
    }

    return result
  }
}