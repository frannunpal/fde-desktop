/**
 * SettingsPanel — Mini settings app for CitiesTheatre
 *
 * Sections:
 *   - About: app version and description
 *   - Save/Load: export/import city configuration as JSON
 *
 * Uses browser APIs (Blob, File, URL) for file operations.
 * Load supports drag & drop and click-to-browse via Mantine FileInput.
 */

import { type FC, useCallback, useState } from 'react';
import {
  Box,
  Text,
  Button,
  Code,
  Stack,
  Alert,
  FileInput,
  Group,
  ScrollArea,
  Card,
  Slider,
  NumberInput,
  ActionIcon,
} from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// ─── Helpers ───────────────────────────────────────────────────────────────

/** Build a JSON snapshot of the current persisted city state */
export function buildSnapshot(): Record<string, unknown> {
  const s = useCitiesStore.getState();
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    seed: s.seed,
    viewMode: s.viewMode,
    sceneNodes: s.sceneNodes,
    sunAngle: s.sunAngle,
    sunElevation: s.sunElevation,
    sunColor: s.sunColor,
    ambientIntensity: s.ambientIntensity,
    directionalIntensity: s.directionalIntensity,
    mapStyle: s.mapStyle,
    timeOfDay: s.timeOfDay,
    timeSpeed: s.timeSpeed,
    simulationDate: s.simulationDate,
    fogDensity: s.fogDensity,
    fogNear: s.fogNear,
    fogFar: s.fogFar,
    fogColor: s.fogColor,
    terrainEnabled: s.terrainEnabled,
    terrainExaggeration: s.terrainExaggeration,
    vignetteIntensity: s.vignetteIntensity,
    vignetteOffset: s.vignetteOffset,
    toneMappingExposure: s.toneMappingExposure,
    wireframeColor: s.wireframeColor,
    buildingsEnabled: s.buildingsEnabled,
    roadsEnabled: s.roadsEnabled,
    parksEnabled: s.parksEnabled,
    riverEnabled: s.riverEnabled,
    seaEnabled: s.seaEnabled,
    roadsConfig: s.roadsConfig,
    coastlineConfig: s.coastlineConfig,
    riverConfig: s.riverConfig,
    parksConfig: s.parksConfig,
    buildingsConfig: s.buildingsConfig,
  };
}

/** Apply a snapshot to the store */
export function applySnapshot(data: Record<string, unknown>): void {
  const s = useCitiesStore.getState();
  // Only apply known keys to avoid overwriting runtime state
  const setters: Record<string, (v: unknown) => void> = {
    seed: v => s.setSeed(String(v)),
    viewMode: v => s.setViewMode(v as any),
    sunAngle: v => s.setSunAngle(Number(v)),
    sunElevation: v => s.setSunElevation(Number(v)),
    sunColor: v => s.setSunColor(String(v)),
    ambientIntensity: v => s.setAmbientIntensity(Number(v)),
    directionalIntensity: v => s.setDirectionalIntensity(Number(v)),
    mapStyle: v => s.setMapStyle(v as any),
    timeOfDay: v => s.setTimeOfDay(Number(v)),
    timeSpeed: v => s.setTimeSpeed(Number(v)),
    simulationDate: v => s.setSimulationDate(v as string | null),
    fogDensity: v => s.setFogDensity(Number(v)),
    fogNear: v => s.setFogNear(Number(v)),
    fogFar: v => s.setFogFar(Number(v)),
    fogColor: v => s.setFogColor(String(v)),
    terrainEnabled: v => s.setTerrainEnabled(Boolean(v)),
    terrainExaggeration: v => s.setTerrainExaggeration(Number(v)),
    vignetteIntensity: v => s.setVignetteIntensity(Number(v)),
    vignetteOffset: v => s.setVignetteOffset(Number(v)),
    toneMappingExposure: v => s.setToneMappingExposure(Number(v)),
    wireframeColor: v => s.setWireframeColor(String(v)),
    buildingsEnabled: v => s.setBuildingsEnabled(Boolean(v)),
    roadsEnabled: v => s.setRoadsEnabled(Boolean(v)),
    parksEnabled: v => s.setParksEnabled(Boolean(v)),
    riverEnabled: v => s.setRiverEnabled(Boolean(v)),
    seaEnabled: v => s.setSeaEnabled(Boolean(v)),
  };

  // sceneNodes restored via setSceneNodes (skipped if data.sceneNodes is absent or empty)
  if (Array.isArray(data.sceneNodes) && data.sceneNodes.length > 0) {
    s.setSceneNodes(data.sceneNodes as any);
  }

  for (const [key, setter] of Object.entries(setters)) {
    if (key in data && data[key] !== undefined) {
      setter(data[key]);
    }
  }
}

// ─── Component ─────────────────────────────────────────────────────────────

export const SettingsPanel: FC = () => {
  const [status, setStatus] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // Store values
  const simulationDate = useCitiesStore(s => s.simulationDate);
  const setSimulationDate = useCitiesStore(s => s.setSimulationDate);
  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  const setTimeOfDay = useCitiesStore(s => s.setTimeOfDay);
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);

  // ── Save ───────────────────────────────────────────────────────────────

  const handleSave = useCallback(() => {
    try {
      const snapshot = buildSnapshot();
      const json = JSON.stringify(snapshot, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `cities-config-${snapshot.seed}-${Date.now()}.json`;
      a.click();

      URL.revokeObjectURL(url);
      setStatus({ type: 'success', message: 'Configuration saved successfully' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: `Failed to save: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
    // buildSnapshot uses getState() (stable), setStatus is useState setter (stable)
  }, []);

  // ── Load via FileInput ─────────────────────────────────────────────────

  const handleFileLoad = useCallback((file: File | null) => {
    if (!file) return;
    const reader = new FileReader();

    reader.onload = e => {
      try {
        const text = e.target?.result as string;
        const data = JSON.parse(text) as Record<string, unknown>;
        applySnapshot(data);
        setStatus({ type: 'success', message: `Loaded ${file.name} successfully` });
      } catch (err) {
        setStatus({
          type: 'error',
          message: `Invalid file: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    };

    reader.onerror = () => {
      setStatus({ type: 'error', message: 'Failed to read file' });
    };

    reader.readAsText(file);
    // applySnapshot is module-level, setStatus is useState setter (stable)
  }, []);

  // ── Load via drag & drop ───────────────────────────────────────────────

  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    // setIsDragging is useState setter (stable)
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    // setIsDragging is useState setter (stable)
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length === 0) return;

    const file = files[0];
    if (!file.name.endsWith('.json')) {
      setStatus({ type: 'error', message: 'Only .json files are supported' });
      return;
    }

    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const text = ev.target?.result as string;
        const data = JSON.parse(text) as Record<string, unknown>;
        applySnapshot(data);
        setStatus({ type: 'success', message: `Loaded ${file.name} successfully` });
      } catch (err) {
        setStatus({
          type: 'error',
          message: `Invalid file: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    };
    reader.onerror = () => setStatus({ type: 'error', message: 'Failed to read file' });
    reader.readAsText(file);
    // applySnapshot is module-level, setStatus is useState setter (stable)
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <Box
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        minWidth: 0,
        padding: 8,
      }}
    >
      <Text
        size="xs"
        fw={600}
        tt="uppercase"
        c="dimmed"
        style={{ letterSpacing: '0.06em', padding: '4px 0 8px' }}
      >
        Settings
      </Text>

      <ScrollArea style={{ flex: 1 }}>
        <Stack gap="md" pb="md">
          {/* ── About ─────────────────────────────────────────────────────── */}
          <Card withBorder padding="md" radius="md">
            <Text fw={600} size="sm" mb={4}>
              About Cities
            </Text>
            <Text size="xs" c="dimmed" mb="xs">
              Procedural 3D city generator powered by deck.gl and Mapbox.
            </Text>
            <Text size="xs" c="dimmed">
              Part of{' '}
              <Text component="span" inherit fw={600}>
                FDE Desktop
              </Text>
              — Fran Desktop Environment
            </Text>
          </Card>

          {/* ── Date & Time ────────────────────────────────────────────────── */}
          <Card withBorder padding="md" radius="md">
            <Text fw={600} size="sm" mb={4}>
              Date &amp; Time
            </Text>
            <Text size="xs" c="dimmed" mb="sm">
              Set the simulation date and time of day. The sun position is calculated using SunCalc
              based on the city's geographic location, date, and time.
            </Text>

            <Stack gap="sm">
              {/* Simulation date */}
              <Group gap="xs" align="flex-end">
                <Text size="xs" c="dimmed" style={{ minWidth: 80 }}>
                  Date
                </Text>
                <Box
                  component="input"
                  type="date"
                  value={simulationDate ?? ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSimulationDate(e.target.value || null)
                  }
                  style={{
                    fontSize: 12,
                    padding: '4px 8px',
                    borderRadius: 4,
                    border: '1px solid var(--cities-border, var(--mantine-color-default-border))',
                    background: 'transparent',
                    color: 'inherit',
                    width: 160,
                  }}
                />
                {simulationDate && (
                  <ActionIcon
                    size="xs"
                    variant="subtle"
                    c="dimmed"
                    onClick={() => setSimulationDate(null)}
                  >
                    ✕
                  </ActionIcon>
                )}
              </Group>

              {/* Time of day slider */}
              <Group gap="xs" align="flex-end">
                <Text size="xs" c="dimmed" style={{ minWidth: 80 }}>
                  Time
                </Text>
                <Slider
                  size="xs"
                  min={0}
                  max={24}
                  step={0.05}
                  value={timeOfDay}
                  onChange={setTimeOfDay}
                  style={{ flex: 1, minWidth: 60 }}
                  color="blue"
                  label={null}
                />
                <NumberInput
                  size="xs"
                  value={timeOfDay}
                  onChange={v => {
                    const n = typeof v === 'number' ? v : parseFloat(String(v));
                    if (!isNaN(n)) setTimeOfDay(n);
                  }}
                  step={0.05}
                  min={0}
                  max={24}
                  maw={65}
                  decimalScale={2}
                />
              </Group>

              {/* Geographic location (read-only) */}
              {geoCoordinates && (
                <Text size="xs" c="dimmed">
                  Location: {geoCoordinates.lat.toFixed(4)}°N,{' '}
                  {Math.abs(geoCoordinates.lon).toFixed(4)}°{geoCoordinates.lon >= 0 ? 'E' : 'W'}
                </Text>
              )}
            </Stack>
          </Card>

          {/* ── Save Configuration ────────────────────────────────────────── */}
          <Card withBorder padding="md" radius="md">
            <Text fw={600} size="sm" mb={4}>
              Save Configuration
            </Text>
            <Text size="xs" c="dimmed" mb="sm">
              Export the current city settings (lighting, fog, scene nodes, generation params) as a
              JSON file. You can share this file or reload it later.
            </Text>
            <Button size="xs" variant="light" onClick={handleSave}>
              Download JSON
            </Button>
          </Card>

          {/* ── Load Configuration ────────────────────────────────────────── */}
          <Card withBorder padding="md" radius="md">
            <Text fw={600} size="sm" mb={4}>
              Load Configuration
            </Text>
            <Text size="xs" c="dimmed" mb="sm">
              Load a previously saved <Code>.json</Code> configuration file. You can browse or drag
              & drop a file onto the area below.
            </Text>

            {/* FileInput via hidden input + drop zone */}
            <FileInput
              accept=".json"
              placeholder="Click to select a .json file"
              onChange={handleFileLoad}
              size="xs"
              clearable
            />

            <Box
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              style={{
                marginTop: 8,
                border: `2px dashed ${isDragging ? 'var(--mantine-primary-color-filled)' : 'var(--cities-border, var(--mantine-color-default-border))'}`,
                borderRadius: 8,
                padding: 24,
                textAlign: 'center',
                cursor: 'pointer',
                background: isDragging ? 'var(--mantine-primary-color-light)' : 'transparent',
                transition: 'all 0.15s',
              }}
            >
              <Text size="xs" c="dimmed">
                {isDragging ? 'Drop file here' : 'or drag & drop a .json file here'}
              </Text>
            </Box>
          </Card>

          {/* ── Status ────────────────────────────────────────────────────── */}
          {status && (
            <Alert
              color={status.type === 'error' ? 'red' : status.type === 'success' ? 'green' : 'blue'}
              variant="light"
              withCloseButton
              closeButtonLabel="Dismiss"
              onClose={() => setStatus(null)}
            >
              <Text size="xs">{status.message}</Text>
            </Alert>
          )}
        </Stack>
      </ScrollArea>
    </Box>
  );
};
