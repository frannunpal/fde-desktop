/**
 * SunStudyTimeControls — Time-of-day controls for SunStudyApp
 *
 * Adapted from DayNightControls (cities sidebar) for use with sunStudyStore.
 * Floating panel positioned over the map.
 */

import { type FC, useCallback } from 'react';
import { Slider, Group, Text, Stack, Switch, Badge, SegmentedControl, Paper } from '@mantine/core';
import { useSunStudyStore } from '../../../Infrastructure/Stores/sunStudyStore';
import { PHASE_INFO } from '../../../Application/Services/DayNightCycleService';
import { getDayPhaseFromTime } from '../../Hooks/useDayNightCycle';

// ============================================================================
// Helpers
// ============================================================================

function formatHour(h: number): string {
  const total = ((h % 24) + 24) % 24;
  const hh = Math.floor(total);
  const mm = Math.floor((total - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [
  { label: '1x', value: '1' },
  { label: '60x', value: '60' },
  { label: '360x', value: '360' },
  { label: '1440x', value: '1440' },
];

// ============================================================================
// Component
// ============================================================================

export const SunStudyTimeControls: FC = () => {
  const useRealTime = useSunStudyStore(s => s.useRealTime);
  const timeSpeed = useSunStudyStore(s => s.timeSpeed);
  const timeOfDay = useSunStudyStore(s => s.timeOfDay);
  const setUseRealTime = useSunStudyStore(s => s.setUseRealTime);
  const setTimeOfDay = useSunStudyStore(s => s.setTimeOfDay);
  const setTimeSpeed = useSunStudyStore(s => s.setTimeSpeed);

  const phase = getDayPhaseFromTime(timeOfDay);
  const phaseInfo = PHASE_INFO[phase];

  const handleTimeOfDayChange = useCallback(
    (newTime: number) => {
      if (useRealTime && timeSpeed === 1) return;
      setTimeOfDay(newTime);
    },
    [useRealTime, timeSpeed, setTimeOfDay],
  );

  const handleRealTimeToggle = useCallback(
    (checked: boolean) => {
      setUseRealTime(checked);
    },
    [setUseRealTime],
  );

  return (
    <Paper
      shadow="md"
      p="sm"
      radius="md"
      style={{
        position: 'absolute',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10,
        width: '93%',
        maxWidth: 400,
        background: 'var(--mantine-color-body)',
        border: '1px solid var(--mantine-color-default-border)',
      }}
    >
      <Stack gap="xs">
        {/* Phase badge + clock */}
        <Group justify="space-between">
          <Badge variant="light" color={phaseInfo.isDay ? 'yellow' : 'indigo'} size="sm">
            {phaseInfo.label} · {formatHour(timeOfDay)}
          </Badge>

          {/* Real-time toggle */}
          <Group gap={4}>
            <Text size="xs" c="dimmed">
              Real-time
            </Text>
            <Switch
              size="xs"
              checked={useRealTime}
              onChange={e => handleRealTimeToggle(e.currentTarget.checked)}
            />
          </Group>
        </Group>

        {/* Time slider */}
        <Slider
          value={timeOfDay}
          onChange={handleTimeOfDayChange}
          min={0}
          max={24}
          step={0.25}
          label={v => formatHour(v)}
          disabled={useRealTime && timeSpeed === 1}
          marks={[
            { value: 0, label: '0h' },
            { value: 6, label: '6h' },
            { value: 12, label: '12h' },
            { value: 18, label: '18h' },
            { value: 24, label: '24h' },
          ]}
          styles={{ markLabel: { fontSize: 9 } }}
        />

        {/* Speed control */}
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            Speed
          </Text>
          <SegmentedControl
            size="xs"
            value={String(timeSpeed)}
            onChange={v => setTimeSpeed(Number(v))}
            data={SPEED_OPTIONS}
            style={{ flexGrow: 1, maxWidth: 220 }}
          />
        </Group>
      </Stack>
    </Paper>
  );
};
