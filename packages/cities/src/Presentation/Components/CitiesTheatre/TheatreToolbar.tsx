/**
 * TheatreToolbar — Top toolbar with search + playback controls
 * 100% Mantine components
 */

import { type FC, useState } from 'react';
import { Box, TextInput, ActionIcon, Group, useMantineTheme } from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useTheatreAnimation } from './useTheatreAnimation';
import styles from './CitiesTheatre.module.css';

interface TheatreToolbarProps {
  onSearchChange?: (query: string) => void;
}

export const TheatreToolbar: FC<TheatreToolbarProps> = ({ onSearchChange }) => {
  const [search, setSearch] = useState('');
  const { isPlaying, play, pause, reset } = useTheatreAnimation();
  const theme = useMantineTheme();

  const PlayIcon = useFiIconElement(isPlaying ? 'FiPause' : 'FiPlay', { size: 14 });
  const ResetIcon = useFiIconElement('FiRefresh', { size: 14 });

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    onSearchChange?.(e.target.value);
  };

  return (
    <Box className={styles.toolbar}>
      <TextInput
        placeholder="Search sections..."
        value={search}
        onChange={handleSearchChange}
        size="xs"
        leftSection={
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        }
        styles={{
          input: {
            backgroundColor: 'transparent',
            border: 'none',
            color: theme.colors.dark[0],
            fontFamily: 'inherit',
            fontSize: '11px',
          },
          root: {
            flex: 1,
          },
        }}
      />
      <Group gap={4} style={{ flexShrink: 0 }}>
        <ActionIcon
          variant={isPlaying ? 'filled' : 'subtle'}
          color={isPlaying ? 'blue' : 'gray'}
          size="sm"
          onClick={isPlaying ? pause : play}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {PlayIcon}
        </ActionIcon>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="sm"
          onClick={reset}
          title="Reset to defaults"
        >
          {ResetIcon}
        </ActionIcon>
      </Group>
    </Box>
  );
};
