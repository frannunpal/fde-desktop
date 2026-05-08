/**
 * TheatreSection — Collapsible accordion section for one Theatre property group
 *
 * Reads values DIRECTLY from the Zustand store (no Theatre.js dependency).
 * Renders a header (clickable to expand/collapse) and a body with all
 * parameter editors for that group.
 * 100% Mantine components.
 */

import { type FC, useState } from 'react';
import {
  Box,
  Text,
  UnstyledButton,
  Paper,
  Slider,
  NumberInput,
  Switch,
  Stack,
  Group,
  useMantineTheme,
} from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import {
  type TheatreGroupName,
  THEATRE_GROUPS,
  type TheatrePropertyConfig,
} from './theatreSchema';

interface TheatreSectionProps {
  groupName: TheatreGroupName;
  /** Default open state (first section open by default) */
  defaultOpen?: boolean;
}

// Map theatre property keys to their store getters
function useTheatreStoreValue(key: string): number | boolean | string {
  return useCitiesStore(
    s => (s as unknown as Record<string, unknown>)[key] as number | boolean | string,
  );
}

function useStoreSetter(key: string): (v: number | boolean | string) => void {
  return useCitiesStore(s => (s as unknown as Record<string, (v: unknown) => void>)[key]);
}

export const TheatreSection: FC<TheatreSectionProps> = ({ groupName, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  const theme = useMantineTheme();
  const groupProps = THEATRE_GROUPS[groupName] as Record<string, TheatrePropertyConfig>;

  const ChevronIcon = useFiIconElement(open ? 'FiChevronDown' : 'FiChevronRight', { size: 12 });

  // Special rendering for Debug group: show BBox/Wire toggles as switches
  if (groupName === 'Debug') {
    const showBoundingBox = useCitiesStore(s => s.showBoundingBox);
    const showWireframe = useCitiesStore(s => s.showWireframe);
    const setShowBoundingBox = useCitiesStore(s => s.setShowBoundingBox);
    const setShowWireframe = useCitiesStore(s => s.setShowWireframe);

    return (
      <Paper
        shadow="xs"
        p={0}
        withBorder
        style={{
          marginBottom: 4,
          background: theme.colors.dark[8],
          borderColor: theme.colors.dark[4],
          overflow: 'hidden',
        }}
      >
        <UnstyledButton
          onClick={() => setOpen(o => !o)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 10px',
            background: theme.colors.dark[7],
            width: '100%',
          }}
        >
          <Box style={{ color: theme.colors.dark[3] }}>{ChevronIcon}</Box>
          <Text size="sm" fw={600} style={{ letterSpacing: '0.04em', color: theme.colors.dark[0] }}>
            {groupName}
          </Text>
        </UnstyledButton>
        {open && (
          <Box p="xs" style={{ borderTop: `1px solid ${theme.colors.dark[4]}` }}>
            <Group gap="xs">
              <Switch
                label="BBox"
                size="xs"
                checked={showBoundingBox}
                onChange={e => setShowBoundingBox(e.currentTarget.checked)}
                color="blue"
              />
              <Switch
                label="Wire"
                size="xs"
                checked={showWireframe}
                onChange={e => setShowWireframe(e.currentTarget.checked)}
                color="blue"
              />
            </Group>
          </Box>
        )}
      </Paper>
    );
  }

  return (
    <Paper
      shadow="xs"
      p={0}
      withBorder
      style={{
        marginBottom: 4,
        background: theme.colors.dark[8],
        borderColor: theme.colors.dark[4],
        overflow: 'hidden',
      }}
    >
      <UnstyledButton
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 10px',
          background: theme.colors.dark[7],
          width: '100%',
        }}
      >
        <Box style={{ color: theme.colors.dark[3] }}>{ChevronIcon}</Box>
        <Text size="sm" fw={600} style={{ letterSpacing: '0.04em', color: theme.colors.dark[0] }}>
          {groupName}
        </Text>
      </UnstyledButton>
      {open && (
        <Box p="xs" style={{ borderTop: `1px solid ${theme.colors.dark[4]}` }}>
          <Stack gap={6}>
            {Object.entries(groupProps).map(([key, config]) => {
              // Boolean rendering: Switch
              if (config.kind === 'boolean') {
                return <BooleanRow key={key} propKey={key} config={config} />;
              }

              // Color or select (string): read-only display
              if (config.kind === 'color' || config.kind === 'select') {
                return <StringRow key={key} propKey={key} />;
              }

              // Number rendering: slider + number input
              return <NumberRow key={key} propKey={key} config={config} />;
            })}
          </Stack>
        </Box>
      )}
    </Paper>
  );
};

// ─── Row components (each reads its own store value) ──────────────────────────

interface BooleanRowProps {
  propKey: string;
  config: Extract<TheatrePropertyConfig, { kind: 'boolean' }>;
}

const BooleanRow: FC<BooleanRowProps> = ({ propKey, config }) => {
  const value = useTheatreStoreValue(propKey) as boolean;
  const setter = useStoreSetter(config.storeSetter) as (v: boolean) => void;
  const theme = useMantineTheme();

  return (
    <Group justify="space-between" gap="xs">
      <Text size="xs" c="dimmed" lineClamp={1} style={{ fontFamily: 'monospace' }}>
        {propKey}
      </Text>
      <Switch
        size="xs"
        checked={value}
        onChange={e => setter(e.currentTarget.checked)}
        color="blue"
        label={value ? 'On' : 'Off'}
        styles={{ label: { fontSize: 10, color: theme.colors.dark[2] } }}
      />
    </Group>
  );
};

interface StringRowProps {
  propKey: string;
}

const StringRow: FC<StringRowProps> = ({ propKey }) => {
  const value = useTheatreStoreValue(propKey) as string;
  const theme = useMantineTheme();

  return (
    <Group justify="space-between" gap="xs">
      <Text size="xs" c="dimmed" lineClamp={1} style={{ fontFamily: 'monospace' }}>
        {propKey}
      </Text>
      <Text size="xs" style={{ fontFamily: 'monospace', color: theme.colors.dark[2] }}>
        {String(value)}
      </Text>
    </Group>
  );
};

interface NumberRowProps {
  propKey: string;
  config: Extract<TheatrePropertyConfig, { kind: 'number' }>;
}

const NumberRow: FC<NumberRowProps> = ({ propKey, config }) => {
  const value = useTheatreStoreValue(propKey) as number;
  const setter = useStoreSetter(config.storeSetter) as (v: number) => void;
  const theme = useMantineTheme();
  const step = (config.max - config.min) / 200;

  return (
    <Group gap="xs" align="flex-end">
      <Text size="xs" c="dimmed" lineClamp={1} style={{ fontFamily: 'monospace', minWidth: 100 }}>
        {propKey}
      </Text>
      <Slider
        size="xs"
        min={config.min}
        max={config.max}
        step={step}
        value={value}
        onChange={setter}
        style={{ flex: 1, minWidth: 60 }}
        color="blue"
        label={null}
      />
      <NumberInput
        size="xs"
        value={value}
        onChange={v => {
          const n = typeof v === 'number' ? v : parseFloat(String(v));
          if (!isNaN(n)) setter(n);
        }}
        step={step}
        min={config.min}
        max={config.max}
        maw={65}
        decimalScale={3}
        styles={{
          input: {
            fontFamily: 'monospace',
            fontSize: 10,
            textAlign: 'right',
            background: theme.colors.dark[8],
            borderColor: theme.colors.dark[4],
            color: theme.colors.dark[0],
          },
        }}
      />
    </Group>
  );
};
