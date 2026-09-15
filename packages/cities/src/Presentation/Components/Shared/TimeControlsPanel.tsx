/**
 * TimeControlsPanel — Presentational time-of-day controls
 *
 * Shared UI for the floating time bar: day/night phase badge, clock,
 * time slider, speed selector (pause + reverse + forward), real-time toggle.
 *
 * Pure presentational component — no store imports. Each app connects it
 * to its own Zustand store via a thin wrapper (see SunStudyTimeControls
 * and CityTimeControls).
 */

import { type FC } from 'react';
import { Slider, Group, Text, Stack, Switch, Badge, SegmentedControl, Paper } from '@mantine/core';
import {
  PHASE_INFO,
  DayNightCycleService,
} from '../../../Application/Services/DayNightCycleService';

// ============================================================================
// Helpers
// ============================================================================

export function formatHour(h: number): string {
  const total = ((h % 24) + 24) % 24;
  const hh = Math.floor(total);
  const mm = Math.floor((total - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Speed options: reverse → pause → forward (❚❚ = paused/0) */
export const SPEED_OPTIONS = [
  { label: '-1440x', value: '-1440' },
  { label: '-360x', value: '-360' },
  { label: '-60x', value: '-60' },
  { label: '❚❚', value: '0' },
  { label: '1x', value: '1' },
  { label: '60x', value: '60' },
  { label: '360x', value: '360' },
  { label: '1440x', value: '1440' },
] as const;

// ============================================================================
// Props
// ============================================================================

export interface TimeControlsPanelProps {
  useRealTime: boolean;
  timeSpeed: number;
  timeOfDay: number;
  onTimeOfDayChange: (time: number) => void;
  onSpeedChange: (speed: number) => void;
  onRealTimeToggle: (checked: boolean) => void;
}

// ============================================================================
// Component
// ============================================================================

export const TimeControlsPanel: FC<TimeControlsPanelProps> = ({
  useRealTime,
  timeSpeed,
  timeOfDay,
  onTimeOfDayChange,
  onSpeedChange,
  onRealTimeToggle,
}) => {
  const phase = DayNightCycleService.getPhase(timeOfDay);
  const phaseInfo = PHASE_INFO[phase];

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
              onChange={e => onRealTimeToggle(e.currentTarget.checked)}
            />
          </Group>
        </Group>

        {/* Time slider */}
        <Slider
          value={timeOfDay}
          onChange={onTimeOfDayChange}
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

        {/* Speed control — reverse / pause / forward */}
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            Speed
          </Text>
          <SegmentedControl
            size="xs"
            value={String(timeSpeed)}
            onChange={v => onSpeedChange(Number(v))}
            data={SPEED_OPTIONS as unknown as { label: string; value: string }[]}
            style={{ flexGrow: 1, maxWidth: 320 }}
          />
        </Group>
      </Stack>
    </Paper>
  );
};
