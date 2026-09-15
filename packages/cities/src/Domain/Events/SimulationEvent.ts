/**
 * SimulationEvent — Shared event contract for the city simulation log
 *
 * Emitted by SimulationEngine and EconomyEngine; consumed by the
 * simulationLogStore (FASE 6) which persists a bounded buffer and
 * feeds the city-log app. `messageKey` + `data` support i18n rendering.
 */

export type SimulationEventType =
  | 'citizen.move'
  | 'citizen.activity'
  | 'economy.salary'
  | 'economy.sale'
  | 'economy.rent'
  | 'economy.metric';

export interface SimulationEvent {
  /** Unique event id */
  id: string;
  /** Event category */
  type: SimulationEventType;
  /** Simulated time of day (0-24) when the event happened */
  simTime: number;
  /** Real wall-clock timestamp (ms) */
  timestamp: number;
  /** i18n key for rendering (namespace `cityLog`) */
  messageKey: string;
  /** Structured data for i18n interpolation + filters */
  data: Record<string, unknown>;
  /** Entity ids involved (citizen/building) for filtering */
  citizenId?: string;
  buildingId?: string;
}

let eventSeq = 0;

/** Create a new event with auto-incrementing id */
export function createEvent(
  type: SimulationEventType,
  simTime: number,
  messageKey: string,
  data: Record<string, unknown> = {},
  extra: Partial<Pick<SimulationEvent, 'citizenId' | 'buildingId'>> = {},
): SimulationEvent {
  eventSeq += 1;
  return {
    id: `evt-${Date.now()}-${eventSeq}`,
    type,
    simTime,
    timestamp: Date.now(),
    messageKey,
    data,
    ...extra,
  };
}
