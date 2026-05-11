/**
 * ParksSection - Park generation parameters
 */
import { type FC, type ReactNode } from 'react';
import { Stack, Switch } from '@mantine/core';
import type { TFunction } from 'i18next';
import { CollapsibleSection } from '../../Shared/CollapsibleSection';
import { NumberField } from '../NumberField';
import type { ParksConfig } from '../../../../Application/Ports/IMapGenerator';

export interface ParksSectionProps {
  parks: ParksConfig;
  onChange: (p: ParksConfig) => void;
  t: TFunction;
  SettingsIcon: ReactNode;
}

const ParksSection: FC<ParksSectionProps> = ({ parks, onChange, t, SettingsIcon }) => (
  <CollapsibleSection title={t('cities:generation.parks')} icon={SettingsIcon}>
    <Stack gap="xs">
      <Switch
        label={t('cities:generation.waterEnabled')}
        checked={parks.enabled ?? true}
        onChange={e => onChange({ ...parks, enabled: e.currentTarget.checked })}
        size="xs"
      />
      <NumberField
        label="Big Parks"
        value={parks.numBigParks}
        onChange={v => onChange({ ...parks, numBigParks: v })}
        min={0}
        max={20}
      />
      <NumberField
        label="Small Parks"
        value={parks.numSmallParks}
        onChange={v => onChange({ ...parks, numSmallParks: v })}
        min={0}
        max={20}
      />
      <Switch
        label="Cluster Big Parks"
        checked={parks.clusterBigParks ?? false}
        onChange={e => onChange({ ...parks, clusterBigParks: e.currentTarget.checked })}
        size="xs"
      />
      <NumberField
        label="Min Park Area"
        value={parks.minParkArea}
        onChange={v => onChange({ ...parks, minParkArea: v })}
        min={10}
        max={5000}
        step={10}
      />
    </Stack>
  </CollapsibleSection>
);

export default ParksSection;
