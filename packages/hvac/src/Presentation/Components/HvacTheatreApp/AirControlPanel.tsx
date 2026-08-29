/**
 * AirControlPanel — the HVAC control panel (floating theatre window).
 *
 * Reads/writes the shared hvacStore: mode, target temperature, fan speed,
 * per-floor supply AND return grills and simulation speed. (Exploded view
 * removed 2026-08-26.) All labels come from the `hvac` i18n namespace.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  ColorSwatch,
  Divider,
  Group,
  SegmentedControl,
  Slider,
  Stack,
  Switch,
  Text,
} from '@mantine/core';
import {
  MAX_TEMPERATURE,
  MIN_TEMPERATURE,
  SIM_SPEEDS,
  useHvacStore,
} from '../../../Infrastructure/Stores';
import { AIRFLOW_MIN, AIRFLOW_MAX, AIRFLOW_STEP } from '../../../Domain/Services/ThermalModel';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { temperatureColor } from '../../../Application/Services/temperatureColor';

/** Grills grouped by floor index. */
function grillsByFloor(kind: 'supply' | 'return'): Record<number, string[]> {
  const groups: Record<number, string[]> = { 0: [], 1: [], 2: [] };
  const ids = kind === 'supply' ? DUCT_NETWORK.supplyGrillIds : DUCT_NETWORK.returnGrillIds;
  for (const id of ids) {
    const floor = DUCT_NETWORK.floorOfGrill(id);
    groups[floor] ??= [];
    groups[floor].push(id);
  }
  return groups;
}

const FLOOR_KEY: Record<number, string> = {
  0: 'panel.floor0',
  1: 'panel.floor1',
  2: 'panel.floor2',
};

interface FloorSectionProps {
  floor: number;
  grillIds: string[];
  kind: 'supply' | 'return';
}

function FloorSection({ floor, grillIds, kind }: FloorSectionProps) {
  const { t } = useTranslation('hvac');
  const grillOpen = useHvacStore(s => (kind === 'supply' ? s.grillOpen : s.returnGrillOpen));
  const toggleGrill = useHvacStore(s =>
    kind === 'supply' ? s.toggleGrill : s.toggleReturnGrill,
  );
  const suffix = kind === 'return' ? ' ↩' : '';

  return (
    <Box>
      <Text size="xs" fw={600} c="dimmed">
        {t(FLOOR_KEY[floor] ?? `panel.floor${floor}`)}
      </Text>
      <Stack gap={4} mt={2}>
        {grillIds.map((id, idx) => {
          const open = grillOpen[id] !== false;
          return (
            <Group key={id} justify="space-between" wrap="nowrap">
              <Text size="xs">
                {idx === 0 ? `${t('panel.grillA')}${suffix}` : `${t('panel.grillB')}${suffix}`}
              </Text>
              <Switch
                size="xs"
                checked={open}
                onChange={() => toggleGrill(id)}
                label={open ? t('panel.open') : t('panel.closed')}
                color={open ? (kind === 'supply' ? 'green' : 'yellow') : 'red'}
              />
            </Group>
          );
        })}
      </Stack>
    </Box>
  );
}

export function AirControlPanel() {
  const { t } = useTranslation('hvac');
  const mode = useHvacStore(s => s.mode);
  const setMode = useHvacStore(s => s.setMode);
  const targetTemperature = useHvacStore(s => s.targetTemperature);
  const setTargetTemperature = useHvacStore(s => s.setTargetTemperature);
  const fanSpeed = useHvacStore(s => s.fanSpeed);
  const setFanSpeed = useHvacStore(s => s.setFanSpeed);
  const airFlowRate = useHvacStore(s => s.airFlowRate);
  const setAirFlowRate = useHvacStore(s => s.setAirFlowRate);
  const simSpeed = useHvacStore(s => s.simSpeed);
  const setSimSpeed = useHvacStore(s => s.setSimSpeed);

  // Mode is auto-synced to the 22° cutoff when the temperature changes, and
  // the shown swatch reflects the CURRENT air temperature color (absolute).
  const currentColor = useMemo(
    () => temperatureColor(targetTemperature),
    [targetTemperature],
  );

  const floors = useMemo(
    () => ({ supply: grillsByFloor('supply'), return: grillsByFloor('return') }),
    [],
  );

  const floorEntries = (group: 'supply' | 'return') =>
    (Object.entries(floors[group]) as [string, string[]][]).sort(
      ([a], [b]) => Number(a) - Number(b),
    );

  return (
    <Stack gap="md" p="md" style={{ width: '100%', height: '100%', overflow: 'auto' }}>
      {/* Mode */}
      <Box>
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" fw={600} c="dimmed">
            {t('panel.mode')}
          </Text>
          <ColorSwatch color={`rgb(${currentColor.map(c => Math.round(c * 255)).join(',')})`} size={14} />
        </Group>
        <SegmentedControl
          size="xs"
          fullWidth
          mt={4}
          value={mode}
          onChange={v => setMode(v as 'cool' | 'heat')}
          data={[
            { label: `❄️ ${t('panel.cool')}`, value: 'cool' },
            { label: `🔥 ${t('panel.heat')}`, value: 'heat' },
          ]}
        />
        <Text size="xs" c="dimmed" mt={4}>
          {t('panel.cutoffNote', { temp: targetTemperature })}
        </Text>
      </Box>

      {/* Temperature */}
      <Box>
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" fw={600} c="dimmed">
            {t('panel.temperature')}
          </Text>
          <Text size="sm" fw={600}>
            {targetTemperature}°C
          </Text>
        </Group>
        <Slider
          mt={6}
          size="xs"
          min={MIN_TEMPERATURE}
          max={MAX_TEMPERATURE}
          step={0.5}
          value={targetTemperature}
          onChange={setTargetTemperature}
          label={v => `${v}°C`}
        />
      </Box>

      {/* Fan speed */}
      <Box>
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" fw={600} c="dimmed">
            {t('panel.fanSpeed')}
          </Text>
          <Text size="sm" fw={600}>
            {Math.round(fanSpeed * 100)}%
          </Text>
        </Group>
        <Slider
          mt={6}
          size="xs"
          min={0}
          max={1}
          step={0.05}
          value={fanSpeed}
          onChange={setFanSpeed}
          label={v => `${Math.round(v * 100)}%`}
        />
      </Box>

      {/* AHU airflow rate (climatizador) — below fan speed (Fran) */}
      <Box>
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" fw={600} c="dimmed">
            {t('panel.airFlow')}
          </Text>
          <Text size="sm" fw={600}>
            {airFlowRate.toFixed(2)} m³/s
          </Text>
        </Group>
        <Slider
          mt={6}
          size="xs"
          min={AIRFLOW_MIN}
          max={AIRFLOW_MAX}
          step={AIRFLOW_STEP}
          value={airFlowRate}
          onChange={setAirFlowRate}
          label={v => `${v.toFixed(2)} m³/s`}
        />
      </Box>

      <Divider />

      {/* Supply grills per floor */}
      <Box>
        <Text size="xs" fw={600} c="dimmed" mb={6}>
          {t('panel.grills')}
        </Text>
        <Stack gap="sm">
          {floorEntries('supply').map(([floorStr, grillIds]) => (
            <FloorSection
              key={`s-${floorStr}`}
              floor={Number(floorStr)}
              grillIds={grillIds}
              kind="supply"
            />
          ))}
        </Stack>
      </Box>

      {/* Return grills per floor */}
      <Box>
        <Text size="xs" fw={600} c="dimmed" mb={6}>
          ↩ {t('panel.returnGrills')}
        </Text>
        <Stack gap="sm">
          {floorEntries('return').map(([floorStr, grillIds]) => (
            <FloorSection
              key={`r-${floorStr}`}
              floor={Number(floorStr)}
              grillIds={grillIds}
              kind="return"
            />
          ))}
        </Stack>
      </Box>

      <Divider />

      {/* Simulation */}
      <Box>
        <Text size="xs" fw={600} c="dimmed" mb={4}>
          {t('panel.simSpeed')}
        </Text>
        <SegmentedControl
          size="xs"
          fullWidth
          value={String(simSpeed)}
          onChange={v => setSimSpeed(Number(v))}
          data={SIM_SPEEDS.map(s => ({ label: `${s}x`, value: String(s) }))}
        />
      </Box>
    </Stack>
  );
}