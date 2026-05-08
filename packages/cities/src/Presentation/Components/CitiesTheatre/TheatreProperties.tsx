/**
 * TheatreProperties — Right panel that shows property editors for the selected group
 *
 * Reads directly from Zustand store — no Theatre.js dependency.
 * 100% Mantine components.
 */

import { type FC } from 'react';
import { Text, ScrollArea, Box, useMantineTheme } from '@mantine/core';
import { type TheatreGroupName } from './theatreSchema';
import { TheatreSection } from './TheatreSection';
import { SceneOutliner } from './SceneOutliner';
import type { AnyGroupName } from './CitiesTheatre';
import styles from './CitiesTheatre.module.css';

interface TheatrePropertiesProps {
  selectedGroup: AnyGroupName;
}

export const TheatreProperties: FC<TheatrePropertiesProps> = ({ selectedGroup }) => {
  const theme = useMantineTheme();

  if (selectedGroup === 'Scene') {
    return (
      <Box
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minWidth: 0,
          padding: 8,
        }}
      >
        <SceneOutliner />
      </Box>
    );
  }

  return (
    <Box
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        minWidth: 0,
        padding: 8,
      }}
    >
      <Text
        size="xs"
        fw={600}
        tt="uppercase"
        style={{
          letterSpacing: '0.06em',
          color: theme.colors.dark[3],
          padding: '4px 0 8px',
        }}
      >
        {selectedGroup}
      </Text>
      <ScrollArea className={styles.propertiesScroll} style={{ flex: 1 }}>
        <TheatreSection groupName={selectedGroup as TheatreGroupName} defaultOpen={true} />
      </ScrollArea>
    </Box>
  );
};
