/**
 * CitiesAppMenuBar - Menu bar component for fde-desktop
 *
 * Provides controls for city generation and view mode selection.
 *
 * @see packages/core/src/components/AppMenuBar for reference
 */

import { type FC, useState, useCallback } from 'react';
import { Group, TextInput, SegmentedControl, ActionIcon, Tooltip, Select } from '@mantine/core';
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
  const { status, generate, cancel } = useMapGeneration();
  const seed = useCitiesStore(s => s.seed);
  const setSeed = useCitiesStore(s => s.setSeed);
  const viewMode = useCitiesStore(s => s.viewMode);
  const setViewMode = useCitiesStore(s => s.setViewMode);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const setColorSchemeId = useCitiesStore(s => s.setColorSchemeId);
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);
  const setShowTheatreEditor = useCitiesStore(s => s.setShowTheatreEditor);

  const [inputSeed, setInputSeed] = useState(seed);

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
      {/* Seed input */}
      <TextInput
        placeholder="City seed"
        value={inputSeed}
        onChange={e => setInputSeed(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        disabled={isGenerating}
        size="xs"
        style={{ width: 150 }}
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

      {/* Theatre.js editor toggle - dev only */}
      {import.meta.env.DEV && (
        <Tooltip label={showTheatreEditor ? 'Hide Theatre.js editor' : 'Show Theatre.js editor'}>
          <ActionIcon
            variant="light"
            color={showTheatreEditor ? 'orange' : 'gray'}
            onClick={() => setShowTheatreEditor(!showTheatreEditor)}
            size="lg"
          >
            EDITOR
          </ActionIcon>
        </Tooltip>
      )}
    </Group>
  );
};
