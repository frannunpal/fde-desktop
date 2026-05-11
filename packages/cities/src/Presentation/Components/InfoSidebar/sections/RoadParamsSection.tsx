/**
 * RoadParamsSection - Single road type (streamline) parameters
 */
import { type FC, type ReactNode } from 'react';
import { Stack } from '@mantine/core';
import { CollapsibleSection } from '../../Shared/CollapsibleSection';
import { NumberField } from '../NumberField';
import type { StreamlineParams } from '../../../../Domain/Geometry';

export interface RoadParamsSectionProps {
  title: string;
  params: Partial<StreamlineParams>;
  onChange: (p: Partial<StreamlineParams>) => void;
  SettingsIcon: ReactNode;
}

const RoadParamsSection: FC<RoadParamsSectionProps> = ({
  title,
  params,
  onChange,
  SettingsIcon,
}) => (
  <CollapsibleSection title={title} icon={SettingsIcon}>
    <Stack gap="xs">
      <NumberField
        label="dsep"
        value={params.dsep}
        onChange={v => onChange({ ...params, dsep: v })}
        min={5}
        max={500}
      />
      <NumberField
        label="dtest"
        value={params.dtest}
        onChange={v => onChange({ ...params, dtest: v })}
        min={1}
        max={400}
      />
      <NumberField
        label="dlookahead"
        value={params.dlookahead}
        onChange={v => onChange({ ...params, dlookahead: v })}
        min={10}
        max={1000}
      />
    </Stack>
  </CollapsibleSection>
);

export default RoadParamsSection;
