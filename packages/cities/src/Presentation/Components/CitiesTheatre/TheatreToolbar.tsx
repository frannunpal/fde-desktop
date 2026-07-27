/**
 * TheatreToolbar — Top toolbar with time-of-day slider + playback controls
 * 100% Mantine components
 */

import { type FC, useCallback } from 'react';
import {
  Box,
  Slider,
  Text,
  ActionIcon,
  Badge,
  Tooltip,
  useMantineTheme,
  Grid,
  GridCol,
} from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useTranslation } from 'react-i18next';
import { useTheatreAnimation } from './useTheatreAnimation';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { PHASE_INFO } from '../../../Application/Services/DayNightCycleService';
import styles from './CitiesTheatre.module.css';

function formatHour(h: number): string {
  const total = ((h % 24) + 24) % 24;
  const hh = Math.floor(total);
  const mm = Math.floor((total - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

interface TheatreToolbarProps {
  onSearchChange?: (query: string) => void;
}

export const TheatreToolbar: FC<TheatreToolbarProps> = () => {
  const { t } = useTranslation('cities');
  const { isPlaying, play, pause, reset } = useTheatreAnimation();
  const theme = useMantineTheme();

  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  const useRealTime = useCitiesStore(s => s.useRealTime);
  const setTimeOfDay = useCitiesStore(s => s.setTimeOfDay);
  const setUseRealTime = useCitiesStore(s => s.setUseRealTime);
  const sceneGraphTree = useCitiesStore(s => s.sceneGraphTree);
  const viewMode = useCitiesStore(s => s.viewMode);

  const handleExportJSON = useCallback(() => {
    if (!sceneGraphTree) return;
    const json = JSON.stringify(sceneGraphTree, null, 2);
    navigator.clipboard.writeText(json).catch(() => {
      // Fallback: create a download blob
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'scene-graph.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  }, [sceneGraphTree]);

  const PlayIcon = useFiIconElement(isPlaying ? 'FiPause' : 'FiPlayCircle', { size: 14 });
  const ResetIcon = useFiIconElement('FiStopCircle', { size: 14 });
  const SunIcon = useFiIconElement('FiSun', { size: 16 });
  const MoonIcon = useFiIconElement('FiMoon', { size: 16 });

  const handleTimeChange = useCallback(
    (value: number) => {
      if (useRealTime) setUseRealTime(false);
      if (isPlaying) pause();
      setTimeOfDay(value);
    },
    [useRealTime, setUseRealTime, isPlaying, pause, setTimeOfDay],
  );

  // Derive current phase from timeOfDay
  const hour = ((timeOfDay % 24) + 24) % 24;
  let phase: string = 'night';
  let isDay = false;
  for (const p of Object.keys(PHASE_INFO)) {
    const info = PHASE_INFO[p as keyof typeof PHASE_INFO];
    // Simple phase detection based on hour ranges
    if (p === 'night' && (hour >= 21 || hour < 5)) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'astronomical-dawn' && hour >= 4 && hour < 5) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'blue-hour' && hour >= 5 && hour < 6) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'golden-hour' && hour >= 6 && hour < 8) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'morning' && hour >= 8 && hour < 11) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'midday' && hour >= 11 && hour < 14) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'afternoon' && hour >= 14 && hour < 17) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'golden-hour-evening' && hour >= 17 && hour < 19) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
    if (p === 'dusk' && hour >= 19 && hour < 21) {
      phase = info.label;
      isDay = info.isDay;
      break;
    }
  }

  return (
    <Box className={styles.toolbar}>
      <Grid align="center">
        <GridCol span={2}>
          <Badge
            variant="light"
            color={isDay ? 'yellow' : 'indigo'}
            size="xs"
            leftSection={isDay ? SunIcon : MoonIcon}
            style={{ fontSize: 10 }}
          >
            {phase}
          </Badge>
          <Text size="xs" c={theme.colors.dark[2]}>
            {formatHour(timeOfDay)}
          </Text>
        </GridCol>

        <GridCol span={8}>
          <Slider
            size="xs"
            min={0}
            max={24}
            step={0.25}
            value={timeOfDay}
            onChange={handleTimeChange}
            label={v => formatHour(v)}
            color={isDay ? 'yellow' : 'indigo'}
            marks={[
              { value: 0, label: '0h' },
              { value: 6, label: '6h' },
              { value: 12, label: '12h' },
              { value: 18, label: '18h' },
              { value: 24, label: '24h' },
            ]}
            styles={{ markLabel: { fontSize: 9 } }}
          />
        </GridCol>

        <GridCol span={2}>
          <ActionIcon
            variant={isPlaying ? 'filled' : 'subtle'}
            color={isPlaying ? 'blue' : 'gray'}
            size="lg"
            onClick={isPlaying ? pause : play}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {PlayIcon}
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            onClick={reset}
            title={t('cities:theatre.resetDefaults')}
          >
            {ResetIcon}
          </ActionIcon>
          {viewMode === '3d-three' && sceneGraphTree && (
            <Tooltip label="Export scene graph JSON" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="lg"
                onClick={handleExportJSON}
                title="Export Scene JSON"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </ActionIcon>
            </Tooltip>
          )}
        </GridCol>
      </Grid>
    </Box>
  );
};
