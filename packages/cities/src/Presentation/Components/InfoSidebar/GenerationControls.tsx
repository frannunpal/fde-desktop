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
  Badge,
  Group,
  Tooltip,
  Button,
  Divider,
  CopyButton,
  ActionIcon,
  Text,
} from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useTranslation } from 'react-i18next';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { callGenerate } from '../../../Infrastructure/Stores/generateCallbackRef';
import WaterSection from './sections/WaterSection';
import RoadsSection from './sections/RoadsSection';
import ParksSection from './sections/ParksSection';
import BuildingsSection from './sections/BuildingsSection';

export const GenerationControls: FC = () => {
  const { t } = useTranslation('cities');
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
  const CheckIcon = useFiIconElement('FiCheck', { size: 16 });
  const CopyIcon = useFiIconElement('FiCopy', { size: 16 });
  const RedoIcon = useFiIconElement('FiRotateCw', { size: 16 });
  const PlayIcon = useFiIconElement('FiPlay', { size: 16 });
  const SettingsIcon = useFiIconElement('FiSettings', { size: 16 });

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
              {copied ? CheckIcon : CopyIcon}
            </ActionIcon>
          )}
        </CopyButton>

        <Tooltip label="Reset all params to defaults">
          <ActionIcon size="xs" variant="subtle" color="gray" onClick={resetGenerationParams}>
            {RedoIcon}
          </ActionIcon>
        </Tooltip>

        <Button
          size="xs"
          variant="filled"
          color="violet"
          leftSection={PlayIcon}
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
        t={t}
        SettingsIcon={SettingsIcon}
      />

      <RoadsSection
        roads={roadsConfig}
        onChange={setRoadsConfig}
        t={t}
        SettingsIcon={SettingsIcon}
      />

      <ParksSection
        parks={parksConfig}
        onChange={setParksConfig}
        t={t}
        SettingsIcon={SettingsIcon}
      />

      <BuildingsSection
        buildings={buildingsConfig}
        onChange={setBuildingsConfig}
        t={t}
        SettingsIcon={SettingsIcon}
      />
    </Stack>
  );
};
