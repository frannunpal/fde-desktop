import { create } from 'zustand';
import type { ViewState } from '../../Shared/Types';

// ============================================================================
// Types
// ============================================================================

export interface SunStudyState {
  // Lighting
  sunAngle: number;
  sunElevation: number;
  ambientIntensity: number;
  directionalIntensity: number;
  shadowsEnabled: boolean;

  // Time controls
  timeOfDay: number;
  timeSpeed: number;
  useRealTime: boolean;
  simulationDate: string | null;

  // Camera
  camLat: number;
  camLon: number;
  camZoom: number;
  camPitch: number;
  camBearing: number;
  flyToTarget: ViewState | null;
}

export interface SunStudyActions {
  setSunAngle: (angle: number) => void;
  setSunElevation: (elevation: number) => void;
  setAmbientIntensity: (intensity: number) => void;
  setDirectionalIntensity: (intensity: number) => void;
  setShadowsEnabled: (enabled: boolean) => void;
  setTimeOfDay: (time: number) => void;
  setTimeSpeed: (speed: number) => void;
  setUseRealTime: (use: boolean) => void;
  setSimulationDate: (date: string | null) => void;
  setCamLat: (lat: number) => void;
  setCamLon: (lon: number) => void;
  setCamZoom: (zoom: number) => void;
  setCamPitch: (pitch: number) => void;
  setCamBearing: (bearing: number) => void;
  setFlyToTarget: (target: ViewState | null) => void;
}

export type SunStudyStore = SunStudyState & SunStudyActions;

// ============================================================================
// Defaults
// ============================================================================

const DEFAULT_COORDS = { lat: 39.456, lon: -0.352 };

export const DEFAULT_SUN_STUDY_STATE: SunStudyState = {
  sunAngle: 0,
  sunElevation: 45,
  ambientIntensity: 0.5,
  directionalIntensity: 0.8,
  shadowsEnabled: true,
  timeOfDay: 180,
  timeSpeed: 1,
  useRealTime: false,
  simulationDate: null,
  camLat: DEFAULT_COORDS.lat,
  camLon: DEFAULT_COORDS.lon,
  camZoom: 16,
  camPitch: 45,
  camBearing: 0,
  flyToTarget: null,
};

// Keys for factory-generated setters
const NUMERIC_SETTER_KEYS = [
  'sunAngle',
  'sunElevation',
  'ambientIntensity',
  'directionalIntensity',
  'timeOfDay',
  'timeSpeed',
  'camLat',
  'camLon',
  'camZoom',
  'camPitch',
  'camBearing',
] as const;

const BOOLEAN_SETTER_KEYS = ['shadowsEnabled', 'useRealTime'] as const;

// ============================================================================
// Store
// ============================================================================

export const useSunStudyStore = create<SunStudyStore>(
  set =>
    ({
      ...DEFAULT_SUN_STUDY_STATE,

      // Special setters (non-factory — different param name or complex types)
      setSimulationDate: simulationDate => set({ simulationDate }),
      setFlyToTarget: flyToTarget => set({ flyToTarget }),

      // Factory-generated simple setters
      ...(Object.fromEntries(
        NUMERIC_SETTER_KEYS.map(key => [
          `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
          (v: number) => set({ [key]: v }),
        ]),
      ) as Record<string, (v: number) => void>),
      ...(Object.fromEntries(
        BOOLEAN_SETTER_KEYS.map(key => [
          `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
          (v: boolean) => set({ [key]: v }),
        ]),
      ) as Record<string, (v: boolean) => void>),
    }) as SunStudyStore,
);
