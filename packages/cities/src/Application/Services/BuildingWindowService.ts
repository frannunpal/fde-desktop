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

import { SeededRandom } from '../UseCases/SeededRandom';
import type { WindowLightPattern } from '../../Shared/Types/scene3d';

/**
 * Window grid configuration
 */
const WINDOW_GRID = {
  ROWS: 10, // Windows per column (vertical)
  COLS: 4, // Windows per row (horizontal per face)
} as const;

/**
 * BuildingWindowService
 *
 * Provides window light patterns based on building ID and time of day.
 */
export class BuildingWindowService {
  /**
   * Get window light pattern for a building at a given hour (0-24).
   *
   * Windows are off during the day (9-18h), and progressively light up at dusk.
   * The set of lit windows is DETERMINISTIC per buildingId — only intensity changes.
   *
   * @param buildingId - Unique building identifier (used for deterministic pattern)
   * @param timeOfDay - Current hour (0-24)
   * @param windowEmissiveIntensity - Base emissive intensity from AtmosphereParams
   * @param windowLitFraction - Fraction of windows to light from AtmosphereParams
   */
  static getWindowPattern(
    buildingId: string,
    windowEmissiveIntensity: number = 0,
    windowLitFraction: number = 0,
  ): WindowLightPattern {
    const rng = new SeededRandom(buildingId);
    // Building-specific variation: ±20% of lit fraction, deterministic per building
    const buildingVariation = rng.nextFloat(0, 0.4) - 0.2;
    const effectiveFraction = Math.max(0, Math.min(1, windowLitFraction + buildingVariation));

    const litWindows = this.generateWindowGrid(rng, effectiveFraction);

    // Warm amber color for lit windows at night
    const isNight = windowEmissiveIntensity > 0;
    const emissiveColor = isNight ? '#ffcc88' : '#ffffff';

    return {
      litWindows,
      emissiveColor,
      emissiveIntensity: windowEmissiveIntensity,
    };
  }

  /**
   * Generate a deterministic window grid
   *
   * @param rng - Seeded random generator
   * @param litFraction - Fraction of windows to light
   * @returns 2D boolean array [cols][rows]
   */
  private static generateWindowGrid(rng: SeededRandom, litFraction: number): boolean[][] {
    const grid: boolean[][] = [];

    for (let col = 0; col < WINDOW_GRID.COLS; col++) {
      const column: boolean[] = [];
      for (let row = 0; row < WINDOW_GRID.ROWS; row++) {
        // Use nextBoolean with litFraction as probability
        column.push(rng.nextBoolean(litFraction));
      }
      grid.push(column);
    }

    return grid;
  }

  /**
   * Convert window grid to flat array for use with shaders
   *
   * @param grid - 2D boolean array from generateWindowGrid
   * @returns Flat array of lit positions [col0_row0, col0_row1, ...]
   */
  static flattenGrid(grid: boolean[][]): boolean[] {
    const result: boolean[] = [];
    for (const column of grid) {
      result.push(...column);
    }
    return result;
  }

  /**
   * Count lit windows in a grid
   */
  static countLitWindows(grid: boolean[][]): number {
    let count = 0;
    for (const column of grid) {
      for (const isLit of column) {
        if (isLit) count++;
      }
    }
    return count;
  }

  /**
   * Calculate actual lit fraction from grid
   */
  static getActualLitFraction(grid: boolean[][]): number {
    const total = WINDOW_GRID.COLS * WINDOW_GRID.ROWS;
    const lit = this.countLitWindows(grid);
    return lit / total;
  }

  /**
   * Get window UV coordinates for a specific window
   *
   * @param col - Column index (0-3)
   * @param row - Row index (0-9)
   * @returns UV coordinates { u, v, width, height }
   */
  static getWindowUV(
    col: number,
    row: number,
  ): {
    u: number;
    v: number;
    width: number;
    height: number;
  } {
    const windowWidth = 1 / WINDOW_GRID.COLS;
    const windowHeight = 1 / WINDOW_GRID.ROWS;

    return {
      u: col * windowWidth,
      v: row * windowHeight,
      width: windowWidth,
      height: windowHeight,
    };
  }

  /**
   * Get all lit window UV coordinates for a building face
   *
   * @param grid - Window grid
   * @returns Array of UV rectangles for lit windows
   */
  static getLitWindowUVs(grid: boolean[][]): Array<{
    u: number;
    v: number;
    width: number;
    height: number;
  }> {
    const result: Array<{
      u: number;
      v: number;
      width: number;
      height: number;
    }> = [];

    for (let col = 0; col < grid.length; col++) {
      for (let row = 0; row < grid[col].length; row++) {
        if (grid[col][row]) {
          result.push(this.getWindowUV(col, row));
        }
      }
    }

    return result;
  }
}
