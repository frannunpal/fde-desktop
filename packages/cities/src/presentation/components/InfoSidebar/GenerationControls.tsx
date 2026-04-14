/**
 * GenerationControls - Full generation parameter panel
 *
 * Allows editing Water, Roads, Parks and Buildings params.
 * Changing any param derives a new seed automatically (inverse-seed logic).
 * The derived seed is shown so users can share/reproduce a param combination.
 *
 * @see citiesStore.ts - setRoadsConfig, setParksConfig, etc.
 * @see MapGenerator/src/ts/ui/main_gui.ts - reference for param names
 */

import { type FC } from 'react';
import {
  Stack,
  Switch,
  NumberInput,
  Text,
  Badge,
  Group,
  Tooltip,
  Button,
  Divider,
  CopyButton,
  ActionIcon,
} from '@mantine/core';
import { FaCopy, FaCheck, FaRedo, FaCog, FaPlay } from 'react-icons/fa';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { callGenerate } from '../../../infrastructure/stores/generateCallbackRef';
import { CollapsibleSection } from './InfoSidebar';
import type {
  RoadsConfig,
  CoastlineConfig,
  RiverConfig,
  ParksConfig,
  BuildingsConfig,
} from '../../../application/interfaces/IMapGenerator';
import type { StreamlineParams } from '../../../domain/geometry';

// ============================================================================
// Shared helpers
// ============================================================================

interface NumberFieldProps {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
}

const NumberField: FC<NumberFieldProps> = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  precision = 0,
}) => (
  <Group justify="space-between" align="center" gap="xs">
    <Text size="xs" c="dimmed" style={{ flex: 1 }}>
      {label}
    </Text>
    <NumberInput
      value={value ?? 0}
      onChange={v => typeof v === 'number' && onChange(v)}
      min={min}
      max={max}
      step={step}
      decimalScale={precision}
      size="xs"
      style={{ width: 80 }}
      styles={{ input: { textAlign: 'right', fontFamily: 'monospace', fontSize: 11 } }}
    />
  </Group>
);

// ============================================================================
// Water section
// ============================================================================

interface WaterSectionProps {
  coastline: CoastlineConfig;
  river: RiverConfig;
  onCoastline: (c: CoastlineConfig) => void;
  onRiver: (r: RiverConfig) => void;
}

const WaterSection: FC<WaterSectionProps> = ({ coastline, river, onCoastline, onRiver }) => (
  <CollapsibleSection title="Water" icon={<FaCog size={12} />}>
    <Stack gap="xs">
      <Text size="xs" fw={500} c="dimmed">
        Coastline
      </Text>
      <Switch
        label="Enabled"
        checked={coastline.enabled}
        onChange={e => onCoastline({ ...coastline, enabled: e.currentTarget.checked })}
        size="xs"
      />
      <Switch
        label="Noise"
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
        label="Noise Size"
        value={coastline.noise.size}
        onChange={v => onCoastline({ ...coastline, noise: { ...coastline.noise, size: v } })}
        min={10}
        max={500}
      />
      <NumberField
        label="Noise Angle"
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
        label="Enabled"
        checked={river.enabled}
        onChange={e => onRiver({ ...river, enabled: e.currentTarget.checked })}
        size="xs"
      />
      <Switch
        label="Noise"
        checked={river.noise.enabled}
        onChange={e =>
          onRiver({ ...river, noise: { ...river.noise, enabled: e.currentTarget.checked } })
        }
        size="xs"
      />
      <NumberField
        label="Noise Size"
        value={river.noise.size}
        onChange={v => onRiver({ ...river, noise: { ...river.noise, size: v } })}
        min={10}
        max={500}
      />
      <NumberField
        label="Noise Angle"
        value={river.noise.angle}
        onChange={v => onRiver({ ...river, noise: { ...river.noise, angle: v } })}
        min={0}
        max={90}
      />
      <NumberField
        label="Bank Size"
        value={river.bankSize}
        onChange={v => onRiver({ ...river, bankSize: v })}
        min={1}
        max={100}
      />
      <NumberField
        label="River Size"
        value={river.size}
        onChange={v => onRiver({ ...river, size: v })}
        min={1}
        max={100}
      />
    </Stack>
  </CollapsibleSection>
);

// ============================================================================
// Single road type section
// ============================================================================

interface RoadParamsSectionProps {
  title: string;
  params: Partial<StreamlineParams>;
  onChange: (p: Partial<StreamlineParams>) => void;
}

const RoadParamsSection: FC<RoadParamsSectionProps> = ({ title, params, onChange }) => (
  <CollapsibleSection title={title} icon={<FaCog size={12} />}>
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

// ============================================================================
// Roads section (Main / Major / Minor)
// ============================================================================

interface RoadsSectionProps {
  roads: RoadsConfig;
  onChange: (r: RoadsConfig) => void;
}

const RoadsSection: FC<RoadsSectionProps> = ({ roads, onChange }) => (
  <CollapsibleSection title="Roads" icon={<FaCog size={12} />}>
    <Stack gap={4}>
      <RoadParamsSection
        title="Main"
        params={roads.main ?? {}}
        onChange={p => onChange({ ...roads, main: p })}
      />
      <RoadParamsSection
        title="Major"
        params={roads.major ?? {}}
        onChange={p => onChange({ ...roads, major: p })}
      />
      <RoadParamsSection
        title="Minor"
        params={roads.minor ?? {}}
        onChange={p => onChange({ ...roads, minor: p })}
      />
    </Stack>
  </CollapsibleSection>
);

// ============================================================================
// Parks section
// ============================================================================

interface ParksSectionProps {
  parks: ParksConfig;
  onChange: (p: ParksConfig) => void;
}

const ParksSection: FC<ParksSectionProps> = ({ parks, onChange }) => (
  <CollapsibleSection title="Parks" icon={<FaCog size={12} />}>
    <Stack gap="xs">
      <Switch
        label="Enabled"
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

// ============================================================================
// Buildings section
// ============================================================================

interface BuildingsSectionProps {
  buildings: BuildingsConfig;
  onChange: (b: BuildingsConfig) => void;
}

const BuildingsSection: FC<BuildingsSectionProps> = ({ buildings, onChange }) => (
  <CollapsibleSection title="Buildings" icon={<FaCog size={12} />}>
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

// ============================================================================
// Main component
// ============================================================================

export const GenerationControls: FC = () => {
  const seed = useCitiesStore(s => s.seed);
  const seedDerivedFromParams = useCitiesStore(s => s.seedDerivedFromParams);
  const roadsConfig = useCitiesStore(s => s.roadsConfig);
  const coastlineConfig = useCitiesStore(s => s.coastlineConfig);
  const riverConfig = useCitiesStore(s => s.riverConfig);
  const parksConfig = useCitiesStore(s => s.parksConfig);
  const buildingsConfig = useCitiesStore(s => s.buildingsConfig);

  const setRoadsConfig = useCitiesStore(s => s.setRoadsConfig);
  const setCoastlineConfig = useCitiesStore(s => s.setCoastlineConfig);
  const setRiverConfig = useCitiesStore(s => s.setRiverConfig);
  const setParksConfig = useCitiesStore(s => s.setParksConfig);
  const setBuildingsConfig = useCitiesStore(s => s.setBuildingsConfig);
  const resetGenerationParams = useCitiesStore(s => s.resetGenerationParams);

  return (
    <Stack gap="xs">
      {/* Seed indicator */}
      <Group gap="xs" align="center">
        <Tooltip
          label={
            seedDerivedFromParams
              ? 'Seed derived from current parameters — share this seed to reproduce the same generation'
              : 'Seed typed manually — editing params will replace it with a derived seed'
          }
          multiline
          w={220}
        >
          <Badge
            variant={seedDerivedFromParams ? 'filled' : 'outline'}
            color={seedDerivedFromParams ? 'violet' : 'gray'}
            size="sm"
            style={{
              cursor: 'default',
              fontFamily: 'monospace',
              maxWidth: 140,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {seed}
          </Badge>
        </Tooltip>

        <CopyButton value={seed} timeout={1500}>
          {({ copied, copy }) => (
            <ActionIcon size="xs" variant="subtle" color={copied ? 'green' : 'gray'} onClick={copy}>
              {copied ? <FaCheck size={10} /> : <FaCopy size={10} />}
            </ActionIcon>
          )}
        </CopyButton>

        <Tooltip label="Reset all params to defaults">
          <ActionIcon size="xs" variant="subtle" color="gray" onClick={resetGenerationParams}>
            <FaRedo size={10} />
          </ActionIcon>
        </Tooltip>

        <Button
          size="xs"
          variant="filled"
          color="violet"
          leftSection={<FaPlay size={9} />}
          onClick={callGenerate}
          disabled={false}
          ml="auto"
        >
          Generate
        </Button>
      </Group>

      <Text size="xs" c="dimmed">
        {seedDerivedFromParams
          ? 'Params → seed. Copy the seed to share this city.'
          : 'Edit params to generate a derived seed.'}
      </Text>

      <Divider />

      <WaterSection
        coastline={coastlineConfig}
        river={riverConfig}
        onCoastline={setCoastlineConfig}
        onRiver={setRiverConfig}
      />

      <RoadsSection roads={roadsConfig} onChange={setRoadsConfig} />

      <ParksSection parks={parksConfig} onChange={setParksConfig} />

      <BuildingsSection buildings={buildingsConfig} onChange={setBuildingsConfig} />
    </Stack>
  );
};
