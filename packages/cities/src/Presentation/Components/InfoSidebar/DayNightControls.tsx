/**
 * DayNightControls - UI for the day/night cycle in 3D view.
 *
 * Allows switching between real-time and manual modes,
 * setting the time of day via a slider, and adjusting time speed.
 *
 * When Theatre editor is active, updates Theatre controls to match
 * the day/night cycle values (sun angle, elevation, intensities, sky, fog, post-processing).
 */

import { type FC, useCallback } from 'react';
import { FaMoon, FaSun, FaClock, FaPlay } from 'react-icons/fa';
import { Slider, Group, Text, Stack, Switch, Badge, SegmentedControl } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { PHASE_INFO } from '../../../Application/Services/DayNightCycleService';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import { CollapsibleSection } from './InfoSidebar';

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

export const DayNightControls: FC = () => {
  const useRealTime = useCitiesStore(s => s.useRealTime);
  const timeSpeed = useCitiesStore(s => s.timeSpeed);
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);
  const setUseRealTime = useCitiesStore(s => s.setUseRealTime);
  const setTimeOfDay = useCitiesStore(s => s.setTimeOfDay);
  const setTimeSpeed = useCitiesStore(s => s.setTimeSpeed);

  const { timeOfDay, phase, isSunBelowHorizon } = useDayNightCycle();

  const phaseInfo = PHASE_INFO[phase];

  // Sync Theatre controls when time of day changes and Theatre is active
  const handleTimeOfDayChange = useCallback(
    (newTime: number) => {
      if (useRealTime && timeSpeed === 1) return; // read-only when real-time

      setTimeOfDay(newTime);

      // Sync ALL Theatre controls when Theatre editor is active
      if (showTheatreEditor) {
        useCitiesStore.getState().syncTheatreFromTimeOfDay();
      }
    },
    [useRealTime, timeSpeed, setTimeOfDay, showTheatreEditor],
  );

  // Instant real-time toggle
  const handleRealTimeToggle = useCallback(
    (checked: boolean) => {
      setUseRealTime(checked);
    },
    [setUseRealTime],
  );

  return (
    <CollapsibleSection
      title="Day / Night Cycle"
      icon={isSunBelowHorizon ? <FaMoon size={14} /> : <FaSun size={14} />}
      defaultOpen
    >
      <Stack gap="sm">
        {/* Current phase badge + clock */}
        <Group justify="space-between">
          <Badge
            variant="light"
            color={phaseInfo.isDay ? 'yellow' : 'indigo'}
            size="sm"
            leftSection={isSunBelowHorizon ? <FaMoon size={10} /> : <FaSun size={10} />}
          >
            {phaseInfo.label}
          </Badge>
          <Group gap={4}>
            <FaClock size={10} />
            <Text size="xs" ff="monospace">
              {formatHour(timeOfDay)}
            </Text>
          </Group>
        </Group>

        {/* Real-time toggle */}
        <Group justify="space-between">
          <Text size="xs" c="dimmed">
            Real-time clock
          </Text>
          <Switch
            size="xs"
            checked={useRealTime}
            onChange={e => handleRealTimeToggle(e.currentTarget.checked)}
          />
        </Group>

        {/* Time slider — only useful in manual or accelerated mode */}
        <div>
          <Group justify="space-between" mb={4}>
            <Text size="xs" c="dimmed">
              Time of day
            </Text>
            <Text size="xs" ff="monospace">
              {formatHour(timeOfDay)}
            </Text>
          </Group>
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
        </div>

        {/* Speed control */}
        <div style={{ marginTop: 12 }}>
          <Group gap={4} mb={4}>
            <FaPlay size={10} />
            <Text size="xs" c="dimmed">
              Speed
            </Text>
          </Group>
          <SegmentedControl
            size="xs"
            fullWidth
            value={String(timeSpeed)}
            onChange={v => setTimeSpeed(Number(v))}
            data={SPEED_OPTIONS}
          />
        </div>
      </Stack>
    </CollapsibleSection>
  );
};
