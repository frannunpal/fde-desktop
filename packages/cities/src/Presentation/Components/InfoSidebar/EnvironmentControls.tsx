/**
 * EnvironmentControls - HDR environment preset selector for 3D view
 *
 * Shows a dropdown to pick from the built-in @react-three/drei Environment presets.
 * Includes toggle for performance overlay.
 * Only rendered when viewMode === '3d'.
 */

import { type FC } from 'react';
import { Select, Switch, Stack } from '@mantine/core';
import { FaGlobe } from 'react-icons/fa';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { CollapsibleSection } from './InfoSidebar';
import { ENVIRONMENT_PRESETS } from '../../../Shared/Constants';

const ENVIRONMENT_PRESET_OPTIONS = ENVIRONMENT_PRESETS.map(value => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

export const EnvironmentControls: FC = () => {
  const preset = useCitiesStore(s => s.environmentPreset);
  const setPreset = useCitiesStore(s => s.setEnvironmentPreset);
  const showPerfOverlay = useCitiesStore(s => s.showPerfOverlay);
  const setShowPerfOverlay = useCitiesStore(s => s.setShowPerfOverlay);

  return (
    <CollapsibleSection title="Environment" icon={<FaGlobe size={14} />} defaultOpen>
      <Stack gap="xs">
        <Select
          size="xs"
          data={ENVIRONMENT_PRESET_OPTIONS}
          value={preset}
          onChange={v => v && setPreset(v)}
          allowDeselect={false}
          label="HDR Preset"
        />
        <Switch
          size="xs"
          label="Show Performance"
          checked={showPerfOverlay}
          onChange={e => setShowPerfOverlay(e.currentTarget.checked)}
        />
      </Stack>
    </CollapsibleSection>
  );
};
