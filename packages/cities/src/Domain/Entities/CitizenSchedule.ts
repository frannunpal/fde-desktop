/**
 * CitizenSchedule — Coherent daily routine for citizens
 *
 * The day is split into time bands with a primary activity per band:
 *
 * | Band        | Hours          | Activity  |
 * |-------------|----------------|-----------|
 * | Sleep       | 00:00 – 07:00  | sleeping  |
 * | Commute AM  | 07:00 – 08:00  | commuting |
 * | Work        | 08:00 – 14:00  | working   |
 * | Lunch/Leisure| 14:00 – 16:00 | leisure   |
 * | Work        | 16:00 – 19:00  | working   |
 * | Commute PM  | 19:00 – 20:00  | commuting |
 * | Evening     | 20:00 – 23:00  | leisure   |
 * | Sleep       | 23:00 – 00:00  | sleeping  |
 */

import type { Activity, Citizen } from './Citizen';

export interface ActivityBand {
  /** Start hour (inclusive) */
  from: number;
  /** End hour (exclusive, wraps at 24) */
  to: number;
  activity: Activity;
}

export const SCHEDULE_BANDS: ActivityBand[] = [
  { from: 0, to: 7, activity: 'sleeping' },
  { from: 7, to: 8, activity: 'commuting' },
  { from: 8, to: 14, activity: 'working' },
  { from: 14, to: 16, activity: 'leisure' },
  { from: 16, to: 19, activity: 'working' },
  { from: 19, to: 20, activity: 'commuting' },
  { from: 20, to: 23, activity: 'leisure' },
  { from: 23, to: 24, activity: 'sleeping' },
];

/**
 * Resolve the activity for a given time of day.
 * Wraps negative/overflow hours into [0, 24).
 */
export function getActivity(timeOfDay: number, _citizen?: Citizen): Activity {
  const t = ((timeOfDay % 24) + 24) % 24;
  const band = SCHEDULE_BANDS.find(b => t >= b.from && t < b.to);
  return band?.activity ?? 'home';
}

/**
 * The building a citizen should be at for the given activity:
 * - sleeping/home → home building
 * - working → work building
 * - commuting/leisure → null (they are on the street / moving)
 */
export function getActivityTarget(
  timeOfDay: number,
  citizen: Citizen,
): { buildingId: string | null; activity: Activity } {
  const activity = getActivity(timeOfDay, citizen);
  if (activity === 'working') {
    return { buildingId: citizen.workBuildingId, activity };
  }
  if (activity === 'sleeping' || activity === 'home') {
    return { buildingId: citizen.homeBuildingId, activity };
  }
  // commuting / leisure — no fixed building target
  return { buildingId: null, activity };
}
