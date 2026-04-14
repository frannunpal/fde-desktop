/**
 * LocationControls - UI controls for geographic coordinates
 *
 * Shows and allows editing of latitude/longitude coordinates.
 */

import { type FC } from 'react';
import { FaMapMarkerAlt, FaUndo } from 'react-icons/fa';
import { NumberInput, Group, Text, Stack, ActionIcon, Tooltip } from '@mantine/core';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { CollapsibleSection } from './InfoSidebar';

/**
 * LocationControls component
 */
export const LocationControls: FC = () => {
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);
  const geoCoordinatesOverride = useCitiesStore(s => s.geoCoordinatesOverride);
  const setGeoCoordinates = useCitiesStore(s => s.setGeoCoordinates);
  const resetGeoCoordinates = useCitiesStore(s => s.resetGeoCoordinates);

  if (!geoCoordinates) {
    return null;
  }

  const formatCoordinate = (value: number, isLat: boolean): string => {
    const abs = Math.abs(value).toFixed(6);
    const dir = isLat ? (value >= 0 ? 'N' : 'S') : (value >= 0 ? 'E' : 'W');
    return `${abs}° ${dir}`;
  };

  const handleLatChange = (value: number | string) => {
    const lat = typeof value === 'string' ? parseFloat(value) : value;
    if (!isNaN(lat)) {
      setGeoCoordinates({ lat, lon: geoCoordinates.lon });
    }
  };

  const handleLonChange = (value: number | string) => {
    const lon = typeof value === 'string' ? parseFloat(value) : value;
    if (!isNaN(lon)) {
      setGeoCoordinates({ lat: geoCoordinates.lat, lon });
    }
  };

  return (
    <CollapsibleSection title="Location" icon={<FaMapMarkerAlt size={14} />}>
      <Stack gap="xs">
        <Group justify="space-between">
          <Text size="xs">{formatCoordinate(geoCoordinates.lat, true)}, {formatCoordinate(geoCoordinates.lon, false)}</Text>
          {geoCoordinatesOverride && (
            <Tooltip label="Reset to derived from seed">
              <ActionIcon
                variant="subtle"
                size="xs"
                onClick={resetGeoCoordinates}
              >
                <FaUndo size={10} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>

        <Group grow>
          <NumberInput
            label="Latitude"
            description="°"
            value={geoCoordinates.lat}
            onChange={handleLatChange}
            min={-90}
            max={90}
            step={0.000001}
            decimalScale={6}
            hideControls
            size="xs"
          />
          <NumberInput
            label="Longitude"
            description="°"
            value={geoCoordinates.lon}
            onChange={handleLonChange}
            min={-180}
            max={180}
            step={0.000001}
            decimalScale={6}
            hideControls
            size="xs"
          />
        </Group>

        {geoCoordinatesOverride && (
          <Text size="xs" c="dimmed">
            Manual override applied
          </Text>
        )}
      </Stack>
    </CollapsibleSection>
  );
};