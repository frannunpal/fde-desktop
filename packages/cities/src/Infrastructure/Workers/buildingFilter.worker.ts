/**
 * Building Filter Worker
 *
 * Web Worker that runs applyBuildingFilters off the main thread.
 * Uses Comlink for simple RPC-style communication.
 *
 * @see MapGenerationWorkerProxy — sibling pattern reference
 * @see docs/cities/worker.md
 */

import { expose } from 'comlink';

import { applyBuildingFilters } from '../../Shared/Utils/applyBuildingFilters';
import type { Building } from '../../Domain/Entities';
import type { BuildingFiltersState } from '../../Shared/Utils/applyBuildingFilters';

/**
 * Worker API - exposed via Comlink
 */
const workerApi = {
  /**
   * Apply building filters and return filtered indices.
   *
   * @param buildings - Full buildings array
   * @param filters   - Current filter state
   * @returns Indices of buildings that pass all enabled filters
   */
  applyFilters(
    buildings: Building[],
    filters: BuildingFiltersState,
  ): number[] {
    return applyBuildingFilters(buildings, filters);
  },
};

// Expose the API via Comlink
expose(workerApi);

// Type export for main thread
export type BuildingFilterWorkerAPI = typeof workerApi;
