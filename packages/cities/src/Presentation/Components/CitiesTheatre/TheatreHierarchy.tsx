/**
 * TheatreHierarchy — Left panel tree of all Theatre section groups
 *
 * Displays all THEATRE_GROUPS as a navigable list.
 * Clicking a group selects it and highlights it in the right panel.
 * 100% Mantine components.
 */

import { type FC } from 'react';
import { Stack, Text, UnstyledButton, Box, ScrollArea } from '@mantine/core';
import { THEATRE_GROUP_NAMES } from './theatreSchema';
import type { AnyGroupName } from './CitiesTheatre';
import styles from './CitiesTheatre.module.css';

interface TheatreHierarchyProps {
  selectedGroup: AnyGroupName | null;
  onSelectGroup: (group: AnyGroupName) => void;
}

export const TheatreHierarchy: FC<TheatreHierarchyProps> = ({ selectedGroup, onSelectGroup }) => {
  return (
    <Box
      style={{
        width: 180,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--cities-bg, var(--mantine-color-default))',
        borderRight: '1px solid var(--cities-border, var(--mantine-color-default-border))',
      }}
    >
      {/* Header */}
      <Text
        size="xs"
        fw={600}
        tt="uppercase"
        c="dimmed"
        style={{
          letterSpacing: '0.08em',
          padding: '8px 12px 6px',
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
                background:
                  selectedGroup === name ? 'var(--mantine-primary-color-light)' : 'transparent',
                color:
                  selectedGroup === name
                    ? 'var(--mantine-primary-color-filled)'
                    : 'var(--mantine-color-dimmed)',
                borderRight:
                  selectedGroup === name
                    ? '2px solid var(--mantine-primary-color-filled)'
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
