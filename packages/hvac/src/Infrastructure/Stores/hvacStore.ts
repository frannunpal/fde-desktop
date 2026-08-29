/**
 * hvacStore — shared Zustand store between main HVAC window and theatre panel.
 *
 * Holds HVAC control state: mode, target temperature, fan speed, per-grill
 * open states, simulation speed, plus the THERMAL simulation
 * state (floor temps, ETA via ThermalModel) and hover/selection for tooltips.
 * NOT persisted — the simulation rebuilds every time the app opens.
 */
import { create } from 'zustand';
import { DUCT_NETWORK } from '../../Domain/Entities/DuctNetwork';
import { FLOOR_VOLUME } from '../../Domain/Entities/BuildingPlan';
import {
  deriveAmbient,
  stepFloorThermal,
  DEFAULT_AIRFLOW_RATE,
  AIRFLOW_MIN,
  AIRFLOW_MAX,
  TEMPERATURE_CUTOFF,
  type FloorThermalState,
  type ThermalParams,
} from '../../Domain/Services/ThermalModel';

export const MIN_TEMPERATURE = 16;
export const MAX_TEMPERATURE = 28;
export const DEFAULT_TEMPERATURE = 21;

export const SIM_SPEEDS = [0.5, 1, 2] as const;

export type HvacMode = 'cool' | 'heat';

/** Mode auto-synced to the 22° cutoff (Fran, 2026-08-26). */
export function derivedMode(targetTemperature: number): HvacMode {
  return targetTemperature > TEMPERATURE_CUTOFF ? 'heat' : 'cool';
}

export type HoverableElement =
  | { type: 'floor'; id: string }
  | { type: 'duct'; id: string }
  | { type: 'grill'; id: string }
  | { type: 'unit'; id: string };

export interface HvacState {
  /** cool = blue air, heat = red air (auto-synced via derivedMode). */
  mode: HvacMode;
  /** Target temperature in °C (16..28). */
  targetTemperature: number;
  /** Fan speed 0..1. */
  fanSpeed: number;
  /** AHU airflow rate (m³/s) — the climatizador slider. */
  airFlowRate: number;
  /** Supply grill open states keyed by grill id (grill-s-{floor}-{n}). */
  grillOpen: Record<string, boolean>;
  /** Return grill open states keyed by grill id (grill-r-{floor}-{n}). */
  returnGrillOpen: Record<string, boolean>;
  /** Visual simulation speed multiplier. */
  simSpeed: number;

  /** Current temperature per floor (°C). */
  floorTemps: number[];
  /** Accumulated physical seconds of the thermal simulation. */
  thermalElapsed: number;
  /** Physical second at which each floor first reached target (null = not yet). */
  floorReachedAt: (number | null)[];

  /** Element under the pointer (for tooltips). */
  hoveredElement: HoverableElement | null;
  /** Element selected via click (green box). */
  selectedElement: HoverableElement | null;
}

export interface HvacActions {
  setMode: (mode: HvacMode) => void;
  setTargetTemperature: (temp: number) => void;
  setFanSpeed: (speed: number) => void;
  setAirFlowRate: (rate: number) => void;
  toggleGrill: (grillId: string) => void;
  toggleReturnGrill: (grillId: string) => void;
  setSimSpeed: (speed: number) => void;
  /** Advance the thermal model one tick (physical dt seconds). */
  stepThermal?: (dt: number) => void;
  setHoveredElement?: (el: HoverableElement | null) => void;
  setSelectedElement?: (el: HoverableElement | null) => void;
  reset: () => void;
}

export type HvacStore = HvacState & HvacActions;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function defaultGrillOpen(): Record<string, boolean> {
  return Object.fromEntries(DUCT_NETWORK.supplyGrillIds.map(id => [id, true]));
}

function defaultReturnGrillOpen(): Record<string, boolean> {
  return Object.fromEntries(DUCT_NETWORK.returnGrillIds.map(id => [id, true]));
}

function ambientFor(target: number): number[] {
  const a = deriveAmbient(target);
  return [a, a, a];
}

/** Number of open SUPPLY grills serving the given floor. */
export function openSupplyGrillsFor(floor: number, grillOpen: Record<string, boolean>): number {
  return (DUCT_NETWORK.supplyGrillsByFloor[floor] ?? []).filter(id => grillOpen[id]).length;
}

/** Total open supply grills across ALL floors. */
export function openSupplyGrillsTotal(grillOpen: Record<string, boolean>): number {
  let n = 0;
  for (const ids of DUCT_NETWORK.supplyGrillsByFloor) {
    for (const id of ids) if (grillOpen[id]) n++;
  }
  return n;
}

export const DEFAULT_STATE: HvacState = {
  mode: derivedMode(DEFAULT_TEMPERATURE),
  targetTemperature: DEFAULT_TEMPERATURE,
  fanSpeed: 0.6,
  airFlowRate: DEFAULT_AIRFLOW_RATE,
  grillOpen: defaultGrillOpen(),
  returnGrillOpen: defaultReturnGrillOpen(),
  simSpeed: 1,

  floorTemps: ambientFor(DEFAULT_TEMPERATURE),
  thermalElapsed: 0,
  floorReachedAt: [null, null, null],

  hoveredElement: null,
  selectedElement: null,
};

export const useHvacStore = create<HvacStore>(set => ({
  ...DEFAULT_STATE,

  setMode: mode => set({ mode }),
  setTargetTemperature: targetTemperature => {
    const t = clamp(targetTemperature, MIN_TEMPERATURE, MAX_TEMPERATURE);
    set({
      targetTemperature: t,
      mode: derivedMode(t),
      floorTemps: ambientFor(t),
      thermalElapsed: 0,
      floorReachedAt: [null, null, null],
    });
  },
  setFanSpeed: fanSpeed => set({ fanSpeed: clamp(fanSpeed, 0, 1) }),
  setAirFlowRate: airFlowRate => set({ airFlowRate: clamp(airFlowRate, AIRFLOW_MIN, AIRFLOW_MAX) }),
  toggleGrill: grillId =>
    set(s => ({
      grillOpen: {
        ...s.grillOpen,
        [grillId]: !s.grillOpen[grillId],
      },
    })),
  toggleReturnGrill: grillId =>
    set(s => ({
      returnGrillOpen: {
        ...s.returnGrillOpen,
        [grillId]: !s.returnGrillOpen[grillId],
      },
    })),
  setSimSpeed: simSpeed => set({ simSpeed }),

  stepThermal: dt => {
    set(state => {
      // Gate the whole clock only when NOTHING circulates (all supply grills
      // closed). Closing floor 0's grills must NOT freeze floors 1-2 — each
      // floor freezes itself via stepFloorThermal when it has no share.
      const totalOpen = openSupplyGrillsTotal(state.grillOpen);
      if (totalOpen === 0 || state.fanSpeed <= 0 || state.airFlowRate <= 0) return state;

      const floorTemps = state.floorTemps.map((temp, floor) => {
        const reachedAt = state.floorReachedAt[floor] ?? null;
        // Reuse the state's own elapsed as the domain clock approximation.
        const thermal: FloorThermalState = { temperature: temp, elapsed: state.thermalElapsed, reachedAt };
        const params: ThermalParams = {
          targetTemperature: state.targetTemperature,
          ambientTemperature: deriveAmbient(state.targetTemperature),
          fanSpeed: state.fanSpeed,
          openSupplyGrills: openSupplyGrillsFor(floor, state.grillOpen),
          floorVolume: FLOOR_VOLUME,
          airFlowRate: state.airFlowRate,
          totalOpenSupplyGrills: totalOpen,
        };
        const next = stepFloorThermal(thermal, params, dt);
        return { temperature: next.temperature, reachedAt: next.reachedAt };
      });
      return {
        floorTemps: floorTemps.map(f => f.temperature),
        floorReachedAt: floorTemps.map(f => f.reachedAt),
        thermalElapsed: state.thermalElapsed + dt,
      };
    });
  },

  setHoveredElement: hoveredElement => set({ hoveredElement }),
  setSelectedElement: selectedElement =>
    set(s => ({
      selectedElement:
        s.selectedElement?.type === selectedElement?.type &&
        s.selectedElement?.id === selectedElement?.id
          ? null
          : selectedElement,
    })),

  reset: () =>
    set({
      ...DEFAULT_STATE,
      grillOpen: defaultGrillOpen(),
      returnGrillOpen: defaultReturnGrillOpen(),
    }),
}));

/** Convenience selectors. */
export const useHvacMode = () => useHvacStore(s => s.mode);
export const useTargetTemperature = () => useHvacStore(s => s.targetTemperature);
export const useFanSpeed = () => useHvacStore(s => s.fanSpeed);
export const useAirFlowRate = () => useHvacStore(s => s.airFlowRate);
export const useGrillOpen = () => useHvacStore(s => s.grillOpen);
export const useReturnGrillOpen = () => useHvacStore(s => s.returnGrillOpen);
export const useSimSpeed = () => useHvacStore(s => s.simSpeed);
export const useFloorTemps = () => useHvacStore(s => s.floorTemps);
export const useThermalElapsed = () => useHvacStore(s => s.thermalElapsed);
export const useFloorReachedAt = () => useHvacStore(s => s.floorReachedAt);
export const useHoveredElement = () => useHvacStore(s => s.hoveredElement);
export const useSelectedElement = () => useHvacStore(s => s.selectedElement);

export const isSimSpeed = (v: number): v is (typeof SIM_SPEEDS)[number] =>
  (SIM_SPEEDS as readonly number[]).includes(v);