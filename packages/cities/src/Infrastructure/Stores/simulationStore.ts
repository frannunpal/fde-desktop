/**
 * simulationStore — Runtime state for the city simulation
 *
 * Holds the generated population (citizens), their per-tick states,
 * economy metrics, and the visibility toggle for the citizen points.
 * NOT persisted — the simulation rebuilds when the city regenerates.
 */

import { create } from 'zustand';
import type { Citizen } from '../../Domain/Entities/Citizen';
import type { CitizenState } from '../../Application/Services/SimulationEngine';

export interface EconomyMetrics {
  /** Local GDP: Σ salaries paid + Σ sales (credits, last sim day) */
  gdp: number;
  /** Employment rate 0-1 (occupied / total job slots) */
  employmentRate: number;
  /** Total consumer spending (credits, last sim day) */
  consumption: number;
  /** Population count */
  population: number;
  /** Current sim period (day counter) */
  period: number;
}

export interface SimulationState {
  /** Generated citizens (static population) */
  citizens: Citizen[];
  /** Per-tick citizen states (positions, activities) */
  citizenStates: CitizenState[];
  /** Whether the citizen points are visible in the 3D scene */
  citizensEnabled: boolean;
  /** Economy metrics for the current period */
  metrics: EconomyMetrics;
  /** Whether the simulation has been initialized for the current city */
  initialized: boolean;
}

export interface SimulationActions {
  /** Store the generated population */
  setCitizens: (citizens: Citizen[]) => void;
  /** Update per-tick citizen states */
  setCitizenStates: (states: CitizenState[]) => void;
  /** Toggle visibility of citizen points */
  setCitizensEnabled: (enabled: boolean) => void;
  /** Update economy metrics */
  setMetrics: (metrics: Partial<EconomyMetrics>) => void;
  /** Mark simulation initialized / reset for a new city */
  setInitialized: (initialized: boolean) => void;
  /** Reset all simulation state */
  reset: () => void;
}

const DEFAULT_METRICS: EconomyMetrics = {
  gdp: 0,
  employmentRate: 0,
  consumption: 0,
  population: 0,
  period: 0,
};

const DEFAULT_STATE: SimulationState = {
  citizens: [],
  citizenStates: [],
  citizensEnabled: true,
  metrics: DEFAULT_METRICS,
  initialized: false,
};

export const useSimulationStore = create<SimulationState & SimulationActions>(set => ({
  ...DEFAULT_STATE,

  setCitizens: citizens =>
    set({ citizens, metrics: { ...DEFAULT_STATE.metrics, population: citizens.length } }),

  setCitizenStates: citizenStates => set({ citizenStates }),

  setCitizensEnabled: citizensEnabled => set({ citizensEnabled }),

  setMetrics: metrics => set(s => ({ metrics: { ...s.metrics, ...metrics } })),

  setInitialized: initialized => set({ initialized }),

  reset: () => set({ ...DEFAULT_STATE, metrics: { ...DEFAULT_METRICS } }),
}));
