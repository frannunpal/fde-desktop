/**
 * CitiesAppMenuBar - Menu bar component for fde-desktop
 *
 * Provides controls for city generation and view mode selection.
 *
 * @see packages/core/src/components/AppMenuBar for reference
 */

import { type FC, useMemo, useState, useCallback, useEffect } from 'react';
import {
  Group,
  Autocomplete,
  SegmentedControl,
  ActionIcon,
  Tooltip,
  Select,
  Badge,
  Text,
} from '@mantine/core';
import { useFcIconElement } from '@fde-desktop/fde-core';
import { useTranslation } from 'react-i18next';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { COLOUR_SCHEMES, getSchemeIds } from '../Domain/Entities';
import { GENERATION_SIZES } from '../Shared/Constants';

// ============================================================================
// Component
// ============================================================================

/**
 * Menu bar with generation controls and view mode switcher.
 */
export const CitiesAppMenuBar: FC = () => {
  const { t } = useTranslation('cities');
  const { status, generate, cancel, loadFromCache } = useMapGeneration();
  const seed = useCitiesStore(s => s.seed);
  const setSeed = useCitiesStore(s => s.setSeed);
  const viewMode = useCitiesStore(s => s.viewMode);
  const setViewMode = useCitiesStore(s => s.setViewMode);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const setColorSchemeId = useCitiesStore(s => s.setColorSchemeId);
  const generationHistory = useCitiesStore(s => s.generationHistory);
  const generationWidth = useCitiesStore(s => s.generationWidth);
  const generationHeight = useCitiesStore(s => s.generationHeight);
  const setGenerationSize = useCitiesStore(s => s.setGenerationSize);

  const [inputSeed, setInputSeed] = useState(seed);

  // --- Seed sync: when generation completes, update input with the store's seed ---
  useEffect(() => {
    if (status === 'done') {
      setInputSeed(seed);
    }
  }, [status, seed]);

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
    generate({ seed: inputSeed, width: generationWidth, height: generationHeight });
  }, [inputSeed, isGenerating, generate, setSeed, generationWidth, generationHeight]);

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
        placeholder={t('cities:menuBar.citySeed')}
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
              <Text size="xs">{option.value}</Text>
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

      {/* Generate button */}
      {isGenerating ? (
        <Tooltip label={t('cities:menuBar.cancelGeneration')}>
          <ActionIcon variant="light" color="red" onClick={cancel} size="lg">
            {cancelIcon}
          </ActionIcon>
        </Tooltip>
      ) : (
        <Tooltip label={t('cities:menuBar.generateCity')}>
          <ActionIcon variant="light" color="blue" onClick={handleGenerate} size="lg">
            {refreshIcon}
          </ActionIcon>
        </Tooltip>
      )}

      {/* City size preset selector */}
      <Select
        value={`${generationWidth}×${generationHeight}`}
        onChange={value => {
          if (!value) return;
          const size = GENERATION_SIZES.find(s => `${s.width}×${s.height}` === value);
          if (size) setGenerationSize(size.width, size.height);
        }}
        data={GENERATION_SIZES.map(s => ({
          value: `${s.width}×${s.height}`,
          label: s.label,
        }))}
        size="xs"
        style={{ width: 180 }}
        comboboxProps={{ withinPortal: false }}
      />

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
        onChange={value => setViewMode(value as '2d' | '3d')}
        data={[
          { label: '🏙️ 3D', value: '3d' },
          { label: '🗺️ 2D', value: '2d' },
        ]}
        size="xs"
      />
    </Group>
  );
};
