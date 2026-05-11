/**
 * WaterSection - Coastline and River parameters
 */
import { type FC, type ReactNode } from 'react';
import { Stack, Switch, Text, Divider } from '@mantine/core';
import type { TFunction } from 'i18next';
import { CollapsibleSection } from '../../Shared/CollapsibleSection';
import { NumberField } from '../NumberField';
import type { CoastlineConfig, RiverConfig } from '../../../../Application/Ports/IMapGenerator';

export interface WaterSectionProps {
  coastline: CoastlineConfig;
  river: RiverConfig;
  onCoastline: (c: CoastlineConfig) => void;
  onRiver: (r: RiverConfig) => void;
  t: TFunction;
  SettingsIcon: ReactNode;
}

const WaterSection: FC<WaterSectionProps> = ({
  coastline,
  river,
  onCoastline,
  onRiver,
  t,
  SettingsIcon,
}) => (
  <CollapsibleSection title={t('cities:generation.water')} icon={SettingsIcon}>
    <Stack gap="xs">
      <Text size="xs" fw={500} c="dimmed">
        Coastline
      </Text>
      <Switch
        label={t('cities:generation.waterEnabled')}
        checked={coastline.enabled}
        onChange={e => onCoastline({ ...coastline, enabled: e.currentTarget.checked })}
        size="xs"
      />
      <Switch
        label={t('cities:generation.waterNoise')}
        checked={coastline.noise.enabled}
        onChange={e =>
          onCoastline({
            ...coastline,
            noise: { ...coastline.noise, enabled: e.currentTarget.checked },
          })
        }
        size="xs"
      />
      <NumberField
        label={t('cities:generation.waterNoiseSize')}
        value={coastline.noise.size}
        onChange={v => onCoastline({ ...coastline, noise: { ...coastline.noise, size: v } })}
        min={10}
        max={500}
      />
      <NumberField
        label={t('cities:generation.waterNoiseAngle')}
        value={coastline.noise.angle}
        onChange={v => onCoastline({ ...coastline, noise: { ...coastline.noise, angle: v } })}
        min={0}
        max={90}
      />

      <Divider my={4} />
      <Text size="xs" fw={500} c="dimmed">
        River
      </Text>
      <Switch
        label={t('cities:generation.waterEnabled')}
        checked={river.enabled}
        onChange={e => onRiver({ ...river, enabled: e.currentTarget.checked })}
        size="xs"
      />
      <Switch
        label={t('cities:generation.waterNoise')}
        checked={river.noise.enabled}
        onChange={e =>
          onRiver({ ...river, noise: { ...river.noise, enabled: e.currentTarget.checked } })
        }
        size="xs"
      />
      <NumberField
        label={t('cities:generation.waterNoiseSize')}
        value={river.noise.size}
        onChange={v => onRiver({ ...river, noise: { ...river.noise, size: v } })}
        min={10}
        max={500}
      />
      <NumberField
        label={t('cities:generation.waterNoiseAngle')}
        value={river.noise.angle}
        onChange={v => onRiver({ ...river, noise: { ...river.noise, angle: v } })}
        min={0}
        max={90}
      />
      <NumberField
        label={t('cities:generation.bankSize')}
        value={river.bankSize}
        onChange={v => onRiver({ ...river, bankSize: v })}
        min={1}
        max={100}
      />
      <NumberField
        label={t('cities:generation.riverSize')}
        value={river.size}
        onChange={v => onRiver({ ...river, size: v })}
        min={1}
        max={100}
      />
    </Stack>
  </CollapsibleSection>
);

export default WaterSection;
