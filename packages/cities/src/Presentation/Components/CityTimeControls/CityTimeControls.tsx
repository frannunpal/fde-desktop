/**
 * CityTimeControls — Time-of-day controls for the Cities app
 *
 * Thin wrapper around the shared presentational TimeControlsPanel,
 * connected to citiesStore. Rendered as a floating panel over the map,
 * opened from the clock button in the Cities menubar.
 */

import { type FC, useCallback } from 'react';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { TimeControlsPanel } from '../Shared/TimeControlsPanel';

export const CityTimeControls: FC = () => {
  const useRealTime = useCitiesStore(s => s.useRealTime);
  const timeSpeed = useCitiesStore(s => s.timeSpeed);
  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  const setUseRealTime = useCitiesStore(s => s.setUseRealTime);
  const setTimeSpeed = useCitiesStore(s => s.setTimeSpeed);
  // seekToTime = single seek entry point (baseline reset + realtime off) so
  // the dragged value sticks instead of being reverted by the accelerated tick.
  const seekToTime = useCitiesStore(s => s.seekToTime);

  const handleTimeOfDayChange = useCallback(
    (newTime: number) => {
      if (useRealTime && timeSpeed === 1) return;
      seekToTime(newTime);
    },
    [useRealTime, timeSpeed, seekToTime],
  );

  const handleRealTimeToggle = useCallback(
    (checked: boolean) => {
      setUseRealTime(checked);
    },
    [setUseRealTime],
  );

  return (
    <TimeControlsPanel
      useRealTime={useRealTime}
      timeSpeed={timeSpeed}
      timeOfDay={timeOfDay}
      onTimeOfDayChange={handleTimeOfDayChange}
      onSpeedChange={setTimeSpeed}
      onRealTimeToggle={handleRealTimeToggle}
    />
  );
};
