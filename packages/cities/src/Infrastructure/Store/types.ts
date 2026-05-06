/**
 * Cities Redux Store — Types
 *
 * Reuses existing Domain types from @fde-desktop/cities.
 * Only defines Redux-specific state shape + generation config.
 */

import type {
  RoadsConfig,
  CoastlineConfig,
  RiverConfig,
  ParksConfig,
  BuildingsConfig,
} from '../../Application/Ports/IMapGenerator';

import type { Building } from '../../Domain/Entities';

// StreetLightPosition doesn't exist in IMapGenerator — define locally
export interface StreetLightPosition {
  position?: { x: number; y: number; z: number };
  x?: number;
  y?: number;
  intensity?: number;
}

export type {
  RoadsConfig,
  CoastlineConfig,
  RiverConfig,
  ParksConfig,
  BuildingsConfig,
  Building,
};

// ============================================================================
// Generation State
// ============================================================================

export interface GenerationState {
  status: 'idle' | 'generating' | 'done' | 'error';
  phase: string;
  progress: number;
  error: string | null;
}

export interface GenerationHistoryEntry {
  seed: string;
  timestamp: number;
  derivedFromParams: boolean;
}

// ============================================================================
// Redux State (mirror of Zustand CitiesState)
// ============================================================================

export interface CitiesReduxState {
  // === Persisted ===
  seed: string;
  viewMode: '2d' | '3d' | 'debug';
  colorSchemeId: string;
  useRandomSeed: boolean;
  geoCoordinates: { lat: number; lon: number } | null;
  geoCoordinatesOverride: boolean;

  roadsConfig: RoadsConfig;
  coastlineConfig: CoastlineConfig;
  riverConfig: RiverConfig;
  parksConfig: ParksConfig;
  buildingsConfig: BuildingsConfig;
  seedDerivedFromParams: boolean;
  generationHistory: GenerationHistoryEntry[];

  timeOfDay: number;
  useRealTime: boolean;
  timeSpeed: number;

  debugShowTensors: boolean;
  debugShowCenters: boolean;
  debugShowGridLines: boolean;
  tensorSpacing: number;
  showPerfOverlay: boolean;
  showBoundingBox: boolean;
  showWireframe: boolean;
  enableShadows: boolean;

  // === Runtime (NOT persisted) ===
  generation: GenerationState;
  buildings: Building[];
  streetLights: StreetLightPosition[];
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  highlightedNeighborhoodId: string | null;
}
