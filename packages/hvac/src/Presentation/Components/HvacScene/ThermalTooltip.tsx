/**
 * ThermalTooltip — overlay div positioned over the scene (patron
 * BuildingTooltipOverlay de cities). Shows thermal data for the hovered
 * element: floor temp + ETA, duct/grill air temp, AHU info, extra stats.
 */
import { useTranslation } from 'react-i18next';
import { Box, Group, Stack, Text } from '@mantine/core';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { FLOOR_VOLUME, BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import {
  computeTau,
  computeEta,
  TEMPERATURE_CUTOFF,
} from '../../../Domain/Services/ThermalModel';
import {
  useHvacStore,
  useFloorTemps,
  useFloorReachedAt,
  useTargetTemperature,
  useFanSpeed,
  useAirFlowRate,
  useSimSpeed,
  useGrillOpen,
  useReturnGrillOpen,
  openSupplyGrillsFor,
  openSupplyGrillsTotal,
  type HoverableElement,
} from '../../../Infrastructure/Stores';
import { BASE_SPEED } from '../../../Application/Services/AirflowSimulationService';

/** ETA → display value: null = never, number<60 = secs, else "Xm Ys". */
export function formatEta(eta: number | null): number | string | null {
  if (eta === null) return null;
  if (eta < 60) return Math.max(0, Math.round(eta));
  const mins = Math.floor(eta / 60);
  const secs = Math.round(eta % 60);
  return `${mins}m ${secs}s`;
}

export function formatTemperature(t: number): string {
  return `${t.toFixed(1)}°C`;
}

/**
 * Which element the tooltip shows: hover takes priority over selection,
 * else the persistent selection. Returns null when neither is set.
 */
export function resolveTooltipElement(
  hovered: HoverableElement | null,
  selected: HoverableElement | null,
): HoverableElement | null {
  if (hovered) return hovered;
  if (selected) return selected;
  return null;
}

/** Stats shared by several tooltip variants. */
interface TooltipData {
  title: string;
  rows: { label: string; value: string }[];
}

function useTooltipData(el: HoverableElement): TooltipData | null {
  const { t } = useTranslation('hvac');
  const floorTemps = useFloorTemps();
  const floorReachedAt = useFloorReachedAt();
  const target = useTargetTemperature();
  const fanSpeed = useFanSpeed();
  const airFlowRate = useAirFlowRate();
  const simSpeed = useSimSpeed();
  const grillOpen = useGrillOpen();
  const returnGrillOpen = useReturnGrillOpen();

  if (el.type === 'floor') {
    const floor = Number(el.id);
    const temp = floorTemps[floor] ?? target;
    const openGrills = openSupplyGrillsFor(floor, grillOpen);
    const totalOpen = openSupplyGrillsTotal(grillOpen);
    const tau = computeTau({
      targetTemperature: target,
      ambientTemperature: target,
      fanSpeed,
      openSupplyGrills: Math.max(openGrills, 1),
      floorVolume: FLOOR_VOLUME,
      airFlowRate,
      totalOpenSupplyGrills: Math.max(totalOpen, openGrills, 1),
    });
    const reached = floorReachedAt[floor] ?? null;
    // ETA in SIMULATED time: the thermal clock advances dt·simSpeed, so the
    // displayed ETA must scale too (τ/simSpeed) — Fran 2026-08-26.
    const eta = computeEta({ temperature: temp, elapsed: 0, reachedAt: reached }, target, tau / simSpeed);

    return {
      title: t('tooltip.label', { floor }),
      rows: [
        // Floor geometry (Fran, 2026-08-28)
        {
          label: t('tooltip.floorSize'),
          value: `${BUILDING_PLAN.width} × ${BUILDING_PLAN.depth} × ${BUILDING_PLAN.floorHeight} m`,
        },
        // Floor area, right after size (Fran, 2026-08-28)
        {
          label: t('tooltip.floorArea'),
          value: `${BUILDING_PLAN.width} × ${BUILDING_PLAN.depth} = ${BUILDING_PLAN.width * BUILDING_PLAN.depth} m²`,
        },
        { label: t('tooltip.tempCurrent'), value: formatTemperature(temp) },
        { label: t('tooltip.target'), value: formatTemperature(target) },
        reached !== null
          ? { label: t('tooltip.reached', { time: `${Math.round(reached)}s` }), value: '✓' }
          : { label: t('tooltip.eta'), value: formatEta(eta) === null ? t('tooltip.never') : String(formatEta(eta)) },
        // Extra stat: effective flow to this floor (real AHU rate share)
        {
          label: t('tooltip.flow'),
          value: `${(fanSpeed * airFlowRate * (openGrills / Math.max(totalOpen, openGrills, 1))).toFixed(2)} m³/s`,
        },
      ],
    };
  }

  if (el.type === 'grill') {
    const node = DUCT_NETWORK.nodes[el.id];
    const isSupply = node.isSupply ?? el.id.startsWith('grill-s-');
    const open = isSupply ? grillOpen[el.id] !== false : returnGrillOpen[el.id] !== false;
    return {
      title: el.id,
      rows: [
        { label: isSupply ? t('tooltip.supply') : t('tooltip.return'), value: open ? t('tooltip.open') : t('tooltip.closed') },
        { label: t('tooltip.airTemp'), value: formatTemperature(target) },
      ],
    };
  }

  if (el.type === 'duct') {
    const seg = DUCT_NETWORK.segments.find(s => s.id === el.id);
    const isSupply = seg ? DUCT_NETWORK.nodes[seg.to].isSupply : true;
    return {
      title: el.id,
      rows: [
        { label: isSupply ? t('tooltip.supply') : t('tooltip.return'), value: '' },
        { label: t('tooltip.airTemp'), value: formatTemperature(target) },
        { label: t('tooltip.velocity'), value: `${(BASE_SPEED * fanSpeed).toFixed(1)} m/s` },
      ],
    };
  }

  if (el.type === 'unit') {
    return {
      title: t('tooltip.unitTitle'),
      rows: [
        { label: t('tooltip.generates'), value: formatTemperature(target) },
        {
          label: t('tooltip.mode'),
          value: target > TEMPERATURE_CUTOFF ? t('tooltip.heatMode') : t('tooltip.coolMode'),
        },
        { label: t('tooltip.flow'), value: `${(fanSpeed * airFlowRate).toFixed(2)} m³/s` },
      ],
    };
  }

  return null;
}

export function ThermalTooltip() {
  const hovered = useHvacStore(s => s.hoveredElement);
  const selected = useHvacStore(s => s.selectedElement);
  const el = resolveTooltipElement(hovered, selected);
  const data = useTooltipData(el ?? { type: 'floor', id: '0' });

  if (!el || !data) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 12,
        left: 12,
        zIndex: 10,
        pointerEvents: 'none',
        maxWidth: 300,
      }}
    >
      <Box
        className="hvac-tooltip"
        style={{
          background: 'var(--mantine-color-body)',
          border: '1px solid var(--mantine-color-default-border)',
          borderRadius: 'var(--mantine-radius-sm)',
          padding: '8px 12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        }}
      >
        <Stack gap={2}>
          <Text size="xs" fw={700} mb={1}>
            {data.title}
          </Text>
          {data.rows.map(row => (
            <Group key={row.label} gap={4} wrap="nowrap">
              <Text size="xs" c="dimmed" style={{ minWidth: 110 }}>
                {row.label}:
              </Text>
              <Text size="xs">{row.value}</Text>
            </Group>
          ))}
        </Stack>
      </Box>
    </div>
  );
}