/**
 * DayNightControls - Controls for day/night cycle
 *
 * Allows users to toggle between real-time and manual time control,
 * and adjust the time of day with a slider.
 *
 * @see docs/plans/2026-05-01-cities-3d-lighting.md - FASE 1
 */

import { type FC } from 'react';
import { Stack, Text, Switch, Slider, Group, Badge } from '@mantine/core';
import { FaSun, FaMoon, FaClock } from 'react-icons/fa';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useSunPosition } from '../../Hooks/useSunPosition';

export const DayNightControls: FC = () => {
  const useRealTime = useCitiesStore((s) => s.useRealTime);
  const timeOfDay = useCitiesStore((s) => s.timeOfDay);
  const timeSpeed = useCitiesStore((s) => s.timeSpeed);
  const setUseRealTime = useCitiesStore((s) => s.setUseRealTime);
  const setTimeOfDay = useCitiesStore((s) => s.setTimeOfDay);
  const setTimeSpeed = useCitiesStore((s) => s.setTimeSpeed);

  // Get current sun position for display
  const { hour, altitude, isDay, isGoldenHour, timePeriodName } = useSunPosition();

  // Format time for display
  const formatTime = (h: number): string => {
    const hours = Math.floor(h);
    const minutes = Math.round((h - hours) * 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  return (
 <Stack gap="xs">
 <Group justify="space-between">
 <Text size="sm" fw={500}>
 Day/Night Cycle
 </Text>
 <Badge
 size="sm"
 color={isDay ? 'yellow' : 'blue'}
 leftSection={isDay ? <FaSun size={10} /> : <FaMoon size={10} />}
 >
 {timePeriodName}
 </Badge>
 </Group>

 <Switch
 label="Real Time"
 description={useRealTime ? `Current: ${formatTime(hour)}` : 'Manual mode'}
 checked={useRealTime}
 onChange={(e) => setUseRealTime(e.currentTarget.checked)}
 size="sm"
 />

 {!useRealTime && (
 <>
 <Text size="xs" c="dimmed">
 Time of Day
 </Text>
 <Slider
 value={timeOfDay}
 onChange={setTimeOfDay}
 min={0}
 max={24}
 step={0.25}
 label={(value) => formatTime(value)}
 labelAlwaysOn
 size="sm"
 />

 <Group justify="space-between">
 <Text size="xs" c="dimmed">
 <FaClock style={{ marginRight: 4 }} />
 Selected: {formatTime(timeOfDay)}
 </Text>
 <Text size="xs" c="dimmed">
 Altitude: {altitude.toFixed(1)}°
 </Text>
 </Group>
 </>
 )}

 {useRealTime && (
 <Stack gap="xs">
 <Text size="xs" c="dimmed">
 Time Speed (simulation)
 </Text>
 <Slider
 value={timeSpeed}
 onChange={setTimeSpeed}
 min={1}
 max={100}
 step={1}
 label={(value) => `${value}x`}
 size="sm"
 />
 </Stack>
 )}

 {isGoldenHour && (
 <Badge color="orange" variant="light" size="sm">
 🌅 Golden Hour
 </Badge>
 )}
 </Stack>
 );
};