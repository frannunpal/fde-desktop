/**
 * SunControls - UI controls for sun position (azimuth and elevation)
 *
 * Controls shadow direction in 2D and 3D views.
 */

import { type FC } from 'react';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { Slider, Group, Text, Stack, ActionIcon } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { CollapsibleSection } from '../Shared/CollapsibleSection';

/**
 * SunControls component
 */
export const SunControls: FC = () => {
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const setSunAngle = useCitiesStore(s => s.setSunAngle);
  const setSunElevation = useCitiesStore(s => s.setSunElevation);

  const formatAngle = (value: number): string => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(value / 45) % 8;
    return `${Math.round(value)}° (${directions[index]})`;
  };

  const presetAngles = [
    { angle: 45, elevation: 30, label: 'Morning' },
    { angle: 135, elevation: 60, label: 'Noon' },
    { angle: 225, elevation: 45, label: 'Afternoon' },
    { angle: 315, elevation: 15, label: 'Evening' },
  ];
  const SunIcon = useFiIconElement('FiSun', { size: 16 });

  return (
    <CollapsibleSection title="Sun & Shadows" icon={SunIcon}>
      <Stack gap="md">
        {/* Azimuth */}
        <div>
          <Group justify="space-between" mb={4}>
            <Text size="xs" c="dimmed">
              Azimuth
            </Text>
            <Text size="xs">{formatAngle(sunAngle)}</Text>
          </Group>
          <Slider value={sunAngle} onChange={setSunAngle} min={0} max={360} step={1} label={null} />
        </div>

        {/* Elevation */}
        <div>
          <Group justify="space-between" mb={4}>
            <Text size="xs" c="dimmed">
              Elevation
            </Text>
            <Text size="xs">{Math.round(sunElevation)}°</Text>
          </Group>
          <Slider
            value={sunElevation}
            onChange={setSunElevation}
            min={0}
            max={90}
            step={1}
            label={null}
          />
        </div>

        {/* Presets */}
        <div>
          <Text size="xs" c="dimmed" mb={4}>
            Presets
          </Text>
          <Group gap={4}>
            {presetAngles.map(preset => (
              <ActionIcon
                key={preset.label}
                variant="light"
                size="sm"
                onClick={() => {
                  setSunAngle(preset.angle);
                  setSunElevation(preset.elevation);
                }}
                title={preset.label}
              >
                {SunIcon}
              </ActionIcon>
            ))}
          </Group>
        </div>
      </Stack>
    </CollapsibleSection>
  );
};
