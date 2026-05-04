/**
 * CitiesAppMenuBar - Menu bar component for fde-desktop
 *
 * Provides controls for city generation and view mode selection.
 *
 * @see packages/core/src/components/AppMenuBar for reference
 */

import { type FC, useMemo, useState, useCallback } from 'react';
import {
  Group,
  Autocomplete,
  SegmentedControl,
  ActionIcon,
  Tooltip,
  Select,
  Badge,
  Text,
  Switch,
} from '@mantine/core';
import { useFcIconElement } from '@fde-desktop/fde-core';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { COLOUR_SCHEMES, getSchemeIds } from '../Domain/Entities';

// ============================================================================
// Component
// ============================================================================

/**
 * Menu bar with generation controls and view mode switcher.
 */
export const CitiesAppMenuBar: FC = () => {
  const { status, generate, cancel, loadFromCache } = useMapGeneration();
  const seed = useCitiesStore(s => s.seed);
  const setSeed = useCitiesStore(s => s.setSeed);
  const viewMode = useCitiesStore(s => s.viewMode);
  const setViewMode = useCitiesStore(s => s.setViewMode);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const setColorSchemeId = useCitiesStore(s => s.setColorSchemeId);
  const generationHistory = useCitiesStore(s => s.generationHistory);

  const [inputSeed, setInputSeed] = useState(seed);

  const seedOptions = useMemo(
    () =>
      generationHistory.map(h => ({
        value: h.seed,
        timestamp: h.timestamp,
        derived: h.derivedFromParams,
      })),
    [generationHistory],
  );
  const seedData = useMemo(() => seedOptions.map(o => o.value), [seedOptions]);

  // Dynamic icons to avoid static imports that break code-splitting
  const refreshIcon = useFcIconElement('FcRefresh', { size: 16 });
  const cancelIcon = useFcIconElement('FcCancel', { size: 16 });
  const downloadIcon = useFcIconElement('FcDownload', { size: 16 });

  const isGenerating = status === 'generating';
  const isDone = status === 'done';
  const canExport = isDone && viewMode === '2d';

  const handleGenerate = useCallback(() => {
    if (isGenerating) return;
    setSeed(inputSeed); // Sync with store so sidebar shows correct seed
    generate({ seed: inputSeed, width: 800, height: 600 });
  }, [inputSeed, isGenerating, generate, setSeed]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleGenerate();
      }
    },
    [handleGenerate],
  );

  const handleSelectHistorySeed = useCallback(
    async (picked: string) => {
      if (isGenerating) return;
      setInputSeed(picked);
      setSeed(picked);
      const hit = await loadFromCache(picked);
      if (!hit) generate({ seed: picked, width: 800, height: 600 });
    },
    [isGenerating, setSeed, loadFromCache, generate],
  );

  const handleExportPng = useCallback(() => {
    // Find the 2D canvas specifically using data-testid
    const canvas = document.querySelector(
      '[data-testid="map-canvas-2d"]',
    ) as HTMLCanvasElement | null;
    if (!canvas) return;

    // Create download link
    const link = document.createElement('a');
    link.download = `${seed}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [seed]);

  return (
    <Group gap="xs" align="center">
      {/* Seed input — type a new seed (Enter to generate) or pick a previous one */}
      <Autocomplete
        placeholder="City seed"
        value={inputSeed}
        onChange={setInputSeed}
        onKeyDown={handleKeyDown}
        onOptionSubmit={handleSelectHistorySeed}
        data={seedData}
        disabled={isGenerating}
        size="xs"
        style={{ width: 220 }}
        comboboxProps={{ withinPortal: false }}
        renderOption={({ option }) => {
          const meta = seedOptions.find(o => o.value === option.value);
          return (
            <Group justify="space-between" w="100%" wrap="nowrap" gap={4}>
              <Text size="xs" ff="monospace">
                {option.value}
              </Text>
              <Group gap={4} wrap="nowrap">
                {meta?.derived && (
                  <Badge size="xs" color="violet" variant="light">
                    params
                  </Badge>
                )}
                {meta && (
                  <Text size="xs" c="dimmed">
                    {new Date(meta.timestamp).toLocaleTimeString()}
                  </Text>
                )}
              </Group>
            </Group>
          );
        }}
      />

      {/* Generate/Stop button */}
      {isGenerating ? (
        <Tooltip label="Cancel generation">
          <ActionIcon variant="light" color="red" onClick={cancel} size="lg">
            {cancelIcon}
          </ActionIcon>
        </Tooltip>
      ) : (
        <Tooltip label="Generate city">
          <ActionIcon variant="light" color="blue" onClick={handleGenerate} size="lg">
            {refreshIcon}
          </ActionIcon>
        </Tooltip>
      )}

      {/* Export PNG button - only active in 2D view when done */}
      <Tooltip label={canExport ? 'Export as PNG' : 'Available in 2D view'}>
        <ActionIcon
          variant="light"
          color={canExport ? 'green' : 'gray'}
          onClick={handleExportPng}
          disabled={!canExport}
          size="lg"
        >
          {downloadIcon}
        </ActionIcon>
      </Tooltip>

      {/* Theme selector */}
      <Select
        value={colorSchemeId}
        onChange={value => value && setColorSchemeId(value)}
        data={getSchemeIds().map(id => ({ value: id, label: COLOUR_SCHEMES[id].name }))}
        size="xs"
        style={{ width: 150 }}
        comboboxProps={{ withinPortal: false }}
        disabled={!canExport}
      />

      {/* View mode switcher */}
      <SegmentedControl
        value={viewMode}
        onChange={value => setViewMode(value as '2d' | '3d' | 'debug')}
        data={[
          { label: '2D', value: '2d' },
          { label: '3D', value: '3d' },
          { label: 'Debug', value: 'debug' },
        ]}
        size="xs"
      />

      {/* Theatre.js toggle - only visible in 3D or Debug mode */}
      {(viewMode === '3d' || viewMode === 'debug') && <TheatreToggle />}
    </Group>
  );
};

// ============================================================================
// Theatre Toggle Component
// ============================================================================

/**
 * TheatreToggle - Switch to enable/disable Theatre.js Studio
 *
 * When enabled, Theatre.js Studio appears and allows real-time tweaking
 * of render and lighting parameters for rapid iteration.
 */
const TheatreToggle: FC = () => {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);
  const setShowTheatreEditor = useCitiesStore(s => s.setShowTheatreEditor);
  const syncTheatreFromTimeOfDay = useCitiesStore(s => s.syncTheatreFromTimeOfDay);

  const handleToggle = useCallback(() => {
    const newValue = !showTheatreEditor;
    setShowTheatreEditor(newValue);
    // Sync Theatre controls from current timeOfDay when enabling
    if (newValue) {
      syncTheatreFromTimeOfDay();
    }
  }, [showTheatreEditor, setShowTheatreEditor, syncTheatreFromTimeOfDay]);

  return (
    <Tooltip
      label={showTheatreEditor ? 'Theatre.js active - tweak params in panel' : 'Enable Theatre.js'}
      position="bottom"
    >
      <Group gap="xs" align="center">
        <Text size="xs" c={showTheatreEditor ? 'violet' : 'dimmed'}>
          Theatre
        </Text>
        <Switch size="sm" checked={showTheatreEditor} onChange={handleToggle} color="violet" />
      </Group>
    </Tooltip>
  );
};
