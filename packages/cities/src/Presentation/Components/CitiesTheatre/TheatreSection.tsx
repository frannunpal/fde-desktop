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
  Select,
  Stack,
  Group,
  useMantineTheme,
} from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { type TheatreGroupName, THEATRE_GROUPS, type TheatrePropertyConfig } from './theatreSchema';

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

  // Drawer content (always render the same hooks regardless of group)
  const groupContent =
    groupName === 'Debug' ? (
      <StandardGroupContent open={open} groupProps={groupProps} />
    ) : (
      <StandardGroupContent open={open} groupProps={groupProps} />
    );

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
      {groupContent}
    </Paper>
  );
};

// ─── Standard group content (separate component = own hook scope) ─────────

interface StandardGroupContentProps {
  open: boolean;
  groupProps: Record<string, TheatrePropertyConfig>;
}

const StandardGroupContent: FC<StandardGroupContentProps> = ({ open, groupProps }) => {
  if (!open) return null;

  return (
    <Box p="xs" style={{ borderTop: `1px solid rgba(0,0,0,0.2)` }}>
      <Stack gap={6}>
        {Object.entries(groupProps).map(([key, config]) => {
          if (config.kind === 'boolean') {
            return <BooleanRow key={key} propKey={key} config={config} />;
          }
          if (config.kind === 'color') {
            return <StringRow key={key} propKey={key} />;
          }
          if (config.kind === 'select') {
            return <SelectRow key={key} propKey={key} config={config} />;
          }
          return <NumberRow key={key} propKey={key} config={config} />;
        })}
      </Stack>
    </Box>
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

  // Special color swatch for sunColor
  if (propKey === 'sunColor') {
    return (
      <Group justify="space-between" gap="xs">
        <Text size="xs" c="dimmed" lineClamp={1} style={{ fontFamily: 'monospace' }}>
          {propKey}
        </Text>
        <Group gap={6}>
          <Box
            style={{
              width: 20,
              height: 14,
              borderRadius: 3,
              backgroundColor: value,
              border: `1px solid ${theme.colors.dark[4]}`,
              flexShrink: 0,
            }}
          />
          <Text size="xs" style={{ fontFamily: 'monospace', color: theme.colors.dark[2] }}>
            {value}
          </Text>
        </Group>
      </Group>
    );
  }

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

interface SelectRowProps {
  propKey: string;
  config: Extract<TheatrePropertyConfig, { kind: 'select' }>;
}

const SelectRow: FC<SelectRowProps> = ({ propKey, config }) => {
  const value = useTheatreStoreValue(propKey) as string;
  const setter = useStoreSetter(config.storeSetter) as (v: string) => void;
  const theme = useMantineTheme();

  return (
    <Group justify="space-between" gap="xs">
      <Text size="xs" c="dimmed" lineClamp={1} style={{ fontFamily: 'monospace' }}>
        {propKey}
      </Text>
      <Select
        size="xs"
        value={value}
        onChange={v => {
          if (v) setter(v);
        }}
        data={config.options.map(o => ({ value: o, label: o }))}
        w={130}
        styles={{
          input: {
            fontFamily: 'monospace',
            fontSize: 10,
            background: theme.colors.dark[8],
            borderColor: theme.colors.dark[4],
            color: theme.colors.dark[0],
          },
          dropdown: {
            background: theme.colors.dark[7],
            borderColor: theme.colors.dark[4],
          },
          option: {
            fontSize: 10,
            fontFamily: 'monospace',
          },
        }}
      />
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
