/**
 * RoadsSection - Main / Major / Minor road parameters
 */
import { type FC, type ReactNode } from 'react';
import { Stack } from '@mantine/core';
import type { TFunction } from 'i18next';
import { CollapsibleSection } from '../../Shared/CollapsibleSection';
import type { RoadsConfig } from '../../../../Application/Ports/IMapGenerator';
import RoadParamsSection from './RoadParamsSection';

export interface RoadsSectionProps {
  roads: RoadsConfig;
  onChange: (r: RoadsConfig) => void;
  t: TFunction;
  SettingsIcon: ReactNode;
}

const RoadsSection: FC<RoadsSectionProps> = ({ roads, onChange, t, SettingsIcon }) => (
  <CollapsibleSection title={t('cities:generation.roads')} icon={SettingsIcon}>
    <Stack gap={4}>
      <RoadParamsSection
        title={t('cities:generation.main')}
        params={roads.main ?? {}}
        onChange={p => onChange({ ...roads, main: p })}
        SettingsIcon={SettingsIcon}
      />
      <RoadParamsSection
        title={t('cities:generation.major')}
        params={roads.major ?? {}}
        onChange={p => onChange({ ...roads, major: p })}
        SettingsIcon={SettingsIcon}
      />
      <RoadParamsSection
        title="Minor"
        params={roads.minor ?? {}}
        onChange={p => onChange({ ...roads, minor: p })}
        SettingsIcon={SettingsIcon}
      />
    </Stack>
  </CollapsibleSection>
);

export default RoadsSection;
