/**
 * useCityClock — Clock for the Cities app simulation time
 *
 * Reads the current simulated time of day from citiesStore and formats it
 * for display (HH:MM). Also exposes the floating time-controls panel state
 * from citiesUIStore so the menubar clock button can toggle it.
 */

import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../../Infrastructure/Stores/citiesUIStore';
import { formatHour } from '../Components/Shared/TimeControlsPanel';

export interface UseCityClockReturn {
  /** Formatted simulated time (HH:MM), wrapped 0-24 */
  timeLabel: string;
  /** Raw simulated hour (0-24) */
  timeOfDay: number;
  /** Whether the floating time controls panel is open */
  panelOpen: boolean;
  /** Toggle the floating time controls panel */
  togglePanel: () => void;
}

export function useCityClock(): UseCityClockReturn {
  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  const panelOpen = useCitiesUIStore(s => s.timeControlsOpen);
  const togglePanel = useCitiesUIStore(s => s.toggleTimeControls);

  return {
    timeLabel: formatHour(timeOfDay),
    timeOfDay,
    panelOpen,
    togglePanel,
  };
}
