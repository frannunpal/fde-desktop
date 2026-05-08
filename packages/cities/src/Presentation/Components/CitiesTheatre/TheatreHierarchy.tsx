/**
 * TheatreHierarchy — Left panel tree of all Theatre section groups
 *
 * Displays all THEATRE_GROUPS as a navigable list.
 * Clicking a group selects it and highlights it in the right panel.
 * 100% Mantine components.
 */

import { type FC } from 'react';
import { Stack, Text, UnstyledButton, Box, ScrollArea, useMantineTheme } from '@mantine/core';
import { THEATRE_GROUP_NAMES } from './theatreSchema';
import type { AnyGroupName } from './CitiesTheatre';
import styles from './CitiesTheatre.module.css';

interface TheatreHierarchyProps {
  selectedGroup: AnyGroupName | null;
  onSelectGroup: (group: AnyGroupName) => void;
}

export const TheatreHierarchy: FC<TheatreHierarchyProps> = ({ selectedGroup, onSelectGroup }) => {
  const theme = useMantineTheme();

  return (
    <Box
      style={{
        width: 180,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        borderRight: `1px solid ${theme.colors.dark[4]}`,
        background: theme.colors.dark[8],
      }}
    >
      {/* Header */}
      <Text
        size="xs"
        fw={600}
        tt="uppercase"
        style={{
          letterSpacing: '0.08em',
          color: theme.colors.dark[2],
          padding: '8px 12px 6px',
          borderBottom: `1px solid ${theme.colors.dark[4]}`,
        }}
      >
        Sections
      </Text>

      {/* List */}
      <ScrollArea className={styles.hierarchyScroll} style={{ flex: 1 }}>
        <Stack gap={0} p={4}>
          {THEATRE_GROUP_NAMES.map(name => (
            <UnstyledButton
              key={name}
              onClick={() => onSelectGroup(name)}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '5px 12px',
                borderRadius: 4,
                background: selectedGroup === name ? `${theme.colors.blue[5]}20` : 'transparent',
                color: selectedGroup === name ? theme.colors.blue[4] : theme.colors.dark[2],
                borderRight:
                  selectedGroup === name
                    ? `2px solid ${theme.colors.blue[5]}`
                    : '2px solid transparent',
                transition: 'background 0.1s, color 0.1s',
              }}
            >
              <Text size="xs" lineClamp={1}>
                {name}
              </Text>
            </UnstyledButton>
          ))}
        </Stack>
      </ScrollArea>
    </Box>
  );
};
