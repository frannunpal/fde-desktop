import { create } from 'zustand';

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
  flyToTarget: {
    longitude: number;
    latitude: number;
    zoom: number;
    pitch: number;
    bearing: number;
  } | null;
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
  setFlyToTarget: (target: SunStudyState['flyToTarget']) => void;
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

// ============================================================================
// Store
// ============================================================================

export const useSunStudyStore = create<SunStudyStore>(set => ({
  ...DEFAULT_SUN_STUDY_STATE,

  setSunAngle: sunAngle => set({ sunAngle }),
  setSunElevation: sunElevation => set({ sunElevation }),
  setAmbientIntensity: intensity => set({ ambientIntensity: intensity }),
  setDirectionalIntensity: intensity => set({ directionalIntensity: intensity }),
  setShadowsEnabled: enabled => set({ shadowsEnabled: enabled }),
  setTimeOfDay: timeOfDay => set({ timeOfDay }),
  setTimeSpeed: timeSpeed => set({ timeSpeed }),
  setUseRealTime: useRealTime => set({ useRealTime }),
  setSimulationDate: simulationDate => set({ simulationDate }),
  setCamLat: camLat => set({ camLat }),
  setCamLon: camLon => set({ camLon }),
  setCamZoom: camZoom => set({ camZoom }),
  setCamPitch: camPitch => set({ camPitch }),
  setCamBearing: camBearing => set({ camBearing }),
  setFlyToTarget: flyToTarget => set({ flyToTarget }),
}));
