/**
 * CitiesAppMenuBar - Menu bar component for fde-desktop
 *
 * Provides controls for city generation and view mode selection.
 *
 * @see packages/core/src/components/AppMenuBar for reference
 */

import { type FC, useState, useCallback } from 'react';
import {
  Group,
  TextInput,
  SegmentedControl,
  ActionIcon,
  Tooltip,
} from '@mantine/core';
import { FcRefresh, FcCancel } from 'react-icons/fc';
import { useCitiesStore } from '../infrastructure/stores/citiesStore';
import { useMapGeneration } from '../presentation/hooks/useMapGeneration';

// ============================================================================
// Component
// ============================================================================

/**
 * Menu bar with generation controls and view mode switcher.
 */
export const CitiesAppMenuBar: FC = () => {
  const { status, generate, cancel } = useMapGeneration();
  const seed = useCitiesStore((s) => s.seed);
  const viewMode = useCitiesStore((s) => s.viewMode);
  const setViewMode = useCitiesStore((s) => s.setViewMode);

  const [inputSeed, setInputSeed] = useState(seed);

  const isGenerating = status === 'generating';

  const handleGenerate = useCallback(() => {
    if (isGenerating) return;
    generate({ seed: inputSeed, width: 800, height: 600 });
  }, [inputSeed, isGenerating, generate]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleGenerate();
      }
    },
    [handleGenerate]
  );

  return (
    <Group gap="xs" align="center">
      {/* Seed input */}
      <TextInput
        placeholder="City seed"
        value={inputSeed}
        onChange={(e) => setInputSeed(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        disabled={isGenerating}
        size="xs"
        style={{ width: 150 }}
      />

      {/* Generate/Stop button */}
      {isGenerating ? (
        <Tooltip label="Cancel generation">
          <ActionIcon variant="light" color="red" onClick={cancel} size="lg">
            <FcCancel size={16} />
          </ActionIcon>
        </Tooltip>
      ) : (
        <Tooltip label="Generate city">
          <ActionIcon variant="light" color="blue" onClick={handleGenerate} size="lg">
            <FcRefresh size={16} />
          </ActionIcon>
        </Tooltip>
      )}

      {/* View mode switcher */}
      <SegmentedControl
        value={viewMode}
        onChange={(value) => setViewMode(value as '2d' | '3d' | 'debug')}
        data={[
          { label: '2D', value: '2d' },
          { label: '3D', value: '3d' },
          { label: 'Debug', value: 'debug' },
        ]}
        size="xs"
      />
    </Group>
  );
};