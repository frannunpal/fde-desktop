/**
 * BuildingsSection - Building generation parameters
 */
import { type FC, type ReactNode } from 'react';
import { Stack } from '@mantine/core';
import type { TFunction } from 'i18next';
import { CollapsibleSection } from '../../Shared/CollapsibleSection';
import { NumberField } from '../NumberField';
import type { BuildingsConfig } from '../../../../Application/Ports/IMapGenerator';

export interface BuildingsSectionProps {
  buildings: BuildingsConfig;
  onChange: (b: BuildingsConfig) => void;
  t: TFunction;
  SettingsIcon: ReactNode;
}

const BuildingsSection: FC<BuildingsSectionProps> = ({ buildings, onChange, t, SettingsIcon }) => (
  <CollapsibleSection title={t('cities:generation.buildings')} icon={SettingsIcon}>
    <Stack gap="xs">
      <NumberField
        label="Max Length"
        value={buildings.maxLength}
        onChange={v => onChange({ ...buildings, maxLength: v })}
        min={5}
        max={100}
      />
      <NumberField
        label="Min Area"
        value={buildings.minArea}
        onChange={v => onChange({ ...buildings, minArea: v })}
        min={5}
        max={5000}
      />
      <NumberField
        label="Shrink Spacing"
        value={buildings.shrinkSpacing}
        onChange={v => onChange({ ...buildings, shrinkSpacing: v })}
        min={0.5}
        max={20}
        step={0.5}
        precision={1}
      />
      <NumberField
        label="No-Divide Chance"
        value={buildings.chanceNoDivide !== undefined ? buildings.chanceNoDivide * 100 : 5}
        onChange={v => onChange({ ...buildings, chanceNoDivide: v / 100 })}
        min={0}
        max={100}
        step={1}
        precision={0}
      />
    </Stack>
  </CollapsibleSection>
);

export default BuildingsSection;
