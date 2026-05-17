/**
 * DeckGlControls — React component overlay for deck.gl map controls
 *
 * Renders essential map controls (zoom, compass, theatre toggle) as plain
 * React components positioned in the map container. These work alongside
 * deck.gl's StatsWidget which is passed via MapboxOverlay widgets prop.
 *
 * Eliminates the need for the deck.gl Widget system for non-essential widgets
 * which have compatibility issues with MapboxOverlay.
 */

import { type FC } from 'react';
import { ActionIcon, Tooltip } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

interface DeckGlControlsProps {
  /** Callback when the 🎭 Theatre toggle button is clicked */
  onTheatreToggle?: () => void;
}

export const DeckGlControls: FC<DeckGlControlsProps> = ({ onTheatreToggle }) => {
  const camZoom = useCitiesStore(s => s.camZoom);
  const camBearing = useCitiesStore(s => s.camBearing);
  const setFlyToTarget = useCitiesStore(s => s.setFlyToTarget);
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);

  const handleZoomIn = () => {
    // Zoom in by 1 level, clamped
    const next = Math.min(camZoom + 1, 22);
    flyTo(next);
  };

  const handleZoomOut = () => {
    const next = Math.max(camZoom - 1, 0);
    flyTo(next);
  };

  const handleResetNorth = () => {
    const coords = geoCoordinates ?? { lat: 39.17, lon: -3.02 };
    setFlyToTarget({
      longitude: coords.lon,
      latitude: coords.lat,
      zoom: camZoom,
      pitch: 45,
      bearing: 0,
    });
  };

  const flyTo = (zoom: number) => {
    const coords = geoCoordinates ?? { lat: 39.17, lon: -3.02 };
    setFlyToTarget({
      longitude: coords.lon,
      latitude: coords.lat,
      zoom,
      pitch: 45,
      bearing: camBearing,
    });
  };

  const btnStyle: React.CSSProperties = {
    width: 28,
    height: 28,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    borderRadius: 4,
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 8,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        pointerEvents: 'auto',
      }}
    >
      {/* Theatre toggle */}
      {onTheatreToggle && (
        <Tooltip label="Open Theatre" withArrow position="right">
          <ActionIcon
            variant="filled"
            color="dark"
            size="sm"
            style={btnStyle}
            onClick={onTheatreToggle}
          >
            🎭
          </ActionIcon>
        </Tooltip>
      )}

      {/* Zoom in */}
      <Tooltip label="Zoom in" withArrow position="right">
        <ActionIcon
          variant="filled"
          color="dark"
          size="sm"
          style={btnStyle}
          onClick={handleZoomIn}
        >
          +
        </ActionIcon>
      </Tooltip>

      {/* Zoom out */}
      <Tooltip label="Zoom out" withArrow position="right">
        <ActionIcon
          variant="filled"
          color="dark"
          size="sm"
          style={btnStyle}
          onClick={handleZoomOut}
        >
          −
        </ActionIcon>
      </Tooltip>

      {/* Reset north */}
      <Tooltip label="Reset North" withArrow position="right">
        <ActionIcon
          variant="filled"
          color="dark"
          size="sm"
          style={btnStyle}
          onClick={handleResetNorth}
        >
          🧭
        </ActionIcon>
      </Tooltip>
    </div>
  );
};
