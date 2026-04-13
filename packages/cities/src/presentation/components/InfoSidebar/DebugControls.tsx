/**
 * DebugControls - Controls for tensor field debug visualization
 *
 * Shows toggles for tensors, centers, grid lines and spacing slider.
 * Only visible when viewMode === 'debug'.
 */

import { type FC } from 'react';
import { Stack, Switch, Slider, Text } from '@mantine/core';
import { FaCog } from 'react-icons/fa';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { CollapsibleSection } from './InfoSidebar';

// ============================================================================
// Component
// ============================================================================

/**
 * Debug controls for tensor field visualization.
 */
export const DebugControls: FC = () => {
  const debugShowTensors = useCitiesStore(s => s.debugShowTensors);
  const debugShowCenters = useCitiesStore(s => s.debugShowCenters);
  const debugShowGridLines = useCitiesStore(s => s.debugShowGridLines);
  const tensorSpacing = useCitiesStore(s => s.tensorSpacing);

  const setDebugShowTensors = useCitiesStore(s => s.setDebugShowTensors);
  const setDebugShowCenters = useCitiesStore(s => s.setDebugShowCenters);
  const setDebugShowGridLines = useCitiesStore(s => s.setDebugShowGridLines);
  const setTensorSpacing = useCitiesStore(s => s.setTensorSpacing);

  return (
    <CollapsibleSection title="Tensor Field" icon={<FaCog size={14} />} defaultOpen>
      <Stack gap="xs">
        <Switch
          label="Show Tensors"
          checked={debugShowTensors}
          onChange={e => setDebugShowTensors(e.currentTarget.checked)}
          size="xs"
        />
        <Switch
          label="Show Centers"
          checked={debugShowCenters}
          onChange={e => setDebugShowCenters(e.currentTarget.checked)}
          size="xs"
        />
        <Switch
          label="Show Grid Lines"
          checked={debugShowGridLines}
          onChange={e => setDebugShowGridLines(e.currentTarget.checked)}
          size="xs"
        />
        <Text size="xs" mt="xs">
          Tensor Spacing
        </Text>
        <Slider
          value={tensorSpacing}
          onChange={setTensorSpacing}
          min={10}
          max={100}
          step={5}
          size="xs"
        />
      </Stack>
    </CollapsibleSection>
  );
};
