/**
 * TheatreStatusBar — Status bar for CitiesTheatre
 *
 * Note: FPS/stats are shown via _StatsWidget integrated in DeckGLMap.
 * This component provides a simple status strip at the bottom of the
 * theatre panel showing playback state.
 * 100% Mantine components.
 */

import { type FC } from 'react';
import { Group, Text, Badge, useMantineTheme } from '@mantine/core';
import { useTheatreAnimation } from './useTheatreAnimation';

export const TheatreStatusBar: FC = () => {
  const { isPlaying, timeOfDay } = useTheatreAnimation();
  const theme = useMantineTheme();

  return (
    <Group
      gap="xs"
      justify="space-between"
      style={{
        padding: '4px 12px',
        borderTop: `1px solid ${theme.colors.dark[4]}`,
        background: theme.colors.dark[8],
      }}
    >
      <Text size="xs" c="dimmed">
        {isPlaying ? '▶ Playing' : '⏸ Paused'}
      </Text>
      <Badge size="sm" variant="outline" color="orange">
        {timeOfDay.toFixed(1)}h
      </Badge>
    </Group>
  );
};
