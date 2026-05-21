/**
 * BuildingFilterWorkerProxy - Main thread interface to the filter worker
 *
 * Provides a clean API to communicate with the Web Worker via Comlink.
 * Falls back to main thread filtering if workers are not available.
 *
 * @see MapGenerationWorkerProxy — sibling pattern reference
 * @see docs/cities/worker.md
 */

import { wrap, type Remote } from 'comlink';
import type { Building } from '../../Domain/Entities';
import type { BuildingFiltersState } from '../../Shared/Utils/applyBuildingFilters';
import { applyBuildingFilters as fallbackFilter } from '../../Shared/Utils/applyBuildingFilters';

/**
 * Worker instance type
 * NOTE: Comlink's Remote<T> wraps all function returns in Promise,
 * so we define sync returns and let Remote handle the Promise wrapping.
 */
type BuildingFilterWorker = {
  applyFilters(buildings: Building[], filters: BuildingFiltersState): number[];
};

/**
 * Result from the filter worker (or fallback)
 */
export interface BuildingFilterResult {
  filteredIndices: number[];
}

/**
 * BuildingFilterWorkerProxy
 *
 * Manages the worker lifecycle and provides a clean API.
 * Falls back to main thread if workers unavailable.
 */
export class BuildingFilterWorkerProxy {
  private worker: Remote<BuildingFilterWorker> | null = null;
  private workerInstance: Worker | null = null;

  /**
   * Initialize the worker
   */
  async init(): Promise<void> {
    if (this.worker) return;

    if (typeof Worker === 'undefined') {
      return;
    }

    try {
      this.workerInstance = new Worker(
        new URL('./buildingFilter.worker.ts', import.meta.url),
        { type: 'module' },
      );
      this.worker = wrap<BuildingFilterWorker>(this.workerInstance);
    } catch (error) {
      console.warn('[BuildingFilterWorkerProxy] Worker creation failed:', error);
    }
  }

  /**
   * Check if worker is available
   */
  isWorkerAvailable(): boolean {
    return this.worker !== null;
  }

  /**
   * Apply building filters using worker (or fallback)
   *
   * @returns Filtered building indices
   */
  async applyFilters(
    buildings: Building[],
    filters: BuildingFiltersState,
  ): Promise<number[]> {
    if (!this.worker) {
      await this.init();
    }

    if (this.worker) {
      return await this.worker.applyFilters(buildings, filters);
    }

    // Fallback: run on main thread
    return fallbackFilter(buildings, filters);
  }

  /**
   * Terminate the worker
   */
  terminate(): void {
    if (this.workerInstance) {
      this.workerInstance.terminate();
      this.workerInstance = null;
    }
    this.worker = null;
  }
}

/**
 * Singleton instance for convenience
 */
let instance: BuildingFilterWorkerProxy | null = null;

/**
 * Get or create the singleton worker proxy
 */
export function getBuildingFilterWorker(): BuildingFilterWorkerProxy {
  if (!instance) {
    instance = new BuildingFilterWorkerProxy();
  }
  return instance;
}

/**
 * Terminate and reset the singleton
 */
export function terminateBuildingFilterWorker(): void {
  if (instance) {
    instance.terminate();
    instance = null;
  }
}
