/**
 * propertyRowPrimitives — Shared property editor row components.
 *
 * Used by both SceneGraphProperties (live Object3D inspector) and
 * SceneElementProperties (schema-driven node editor).
 *
 * All components follow the same pattern: a label on the left and an
 * interactive control on the right, styled for a compact inspector panel.
 */
import { type FC } from 'react';
import {
  Box,
  Text,
  Group,
  ActionIcon,
  Tooltip,
  Slider,
  NumberInput,
  Switch,
  ColorInput,
  TextInput,
  Select,
} from '@mantine/core';

// ── Section header ─────────────────────────────────────────────────────────

export const SectionTitle: FC<{ title: string; onReset?: () => void }> = ({ title, onReset }) => (
  <Group justify="space-between" align="center" gap={0} mt={4} mb={2}>
    <Text size="xs" fw={600} c="blue">
      {title}
    </Text>
    {onReset && (
      <Tooltip label="Reset to defaults" withArrow position="left">
        <ActionIcon size="xs" variant="subtle" color="gray" onClick={onReset}>
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 .49-4.88" />
          </svg>
        </ActionIcon>
      </Tooltip>
    )}
  </Group>
);

// ── Read-only text row ─────────────────────────────────────────────────────

export const PropReadonly: FC<{ label: string; value: string }> = ({ label, value }) => (
  <Group justify="space-between" gap="xs">
    <Text size="xs" c="dimmed" lineClamp={1}>
      {label}
    </Text>
    <Text
      size="xs"
      style={{
        fontFamily: 'monospace',
        fontSize: 10,
        color: 'var(--mantine-color-dimmed)',
        maxWidth: 160,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {value}
    </Text>
  </Group>
);

// ── Editable text row ─────────────────────────────────────────────────────

export const PropText: FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <Group justify="space-between" gap="xs">
    <Text size="xs" c="dimmed" lineClamp={1}>
      {label}
    </Text>
    <TextInput size="xs" value={value} onChange={e => onChange(e.currentTarget.value)} w={160} />
  </Group>
);

// ── Boolean toggle ────────────────────────────────────────────────────────

export const PropSwitch: FC<{ label: string; value: boolean; onChange: (v: boolean) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <Group justify="space-between" gap="xs">
    <Text size="xs" c="dimmed" lineClamp={1}>
      {label}
    </Text>
    <Switch
      size="xs"
      checked={value}
      onChange={e => onChange(e.currentTarget.checked)}
      color="blue"
      label={value ? 'On' : 'Off'}
    />
  </Group>
);

// ── Ranged number: slider + number input ──────────────────────────────────

export const PropSlider: FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
}> = ({ label, value, min = 0, max = 1, step = (max - min) / 200, onChange }) => (
  <Group gap="xs" align="flex-end">
    <Text size="xs" c="dimmed" lineClamp={1} style={{ minWidth: 90 }}>
      {label}
    </Text>
    <Slider
      size="xs"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={v => onChange(v)}
      style={{ flex: 1, minWidth: 50 }}
      color="blue"
      label={null}
    />
    <NumberInput
      size="xs"
      value={value}
      onChange={v => {
        const n = typeof v === 'number' ? v : parseFloat(String(v));
        if (!isNaN(n)) onChange(n);
      }}
      step={step}
      min={min}
      max={max}
      maw={65}
      decimalScale={3}
    />
  </Group>
);

// ── Free number input ─────────────────────────────────────────────────────

export const PropNumber: FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <Group justify="space-between" gap="xs">
    <Text size="xs" c="dimmed" lineClamp={1}>
      {label}
    </Text>
    <NumberInput
      size="xs"
      value={value}
      onChange={v => {
        const n = typeof v === 'number' ? v : parseFloat(String(v));
        if (!isNaN(n)) onChange(n);
      }}
      step={step ?? 0.1}
      min={min}
      max={max}
      maw={100}
      decimalScale={3}
    />
  </Group>
);

// ── Color picker ──────────────────────────────────────────────────────────

export const PROP_COLOR_SWATCHES = [
  '#ffee88',
  '#ffdd44',
  '#ffaa00',
  '#ffffff',
  '#ff8844',
  '#ff6666',
  '#66ccff',
  '#88dd88',
];

export const PropColor: FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <Group justify="space-between" gap="xs">
    <Text size="xs" c="dimmed" lineClamp={1}>
      {label}
    </Text>
    <ColorInput
      size="xs"
      format="hex"
      value={value}
      onChange={onChange}
      swatches={PROP_COLOR_SWATCHES}
      swatchesPerRow={4}
      w={130}
    />
  </Group>
);

// ── XYZ vector (3 number inputs) ──────────────────────────────────────────

export const PropVector3: FC<{
  label: string;
  x: number;
  y: number;
  z: number;
  step?: number;
  min?: number;
  suffix?: string;
  onChange: (component: 'x' | 'y' | 'z', value: number) => void;
}> = ({ label, x, y, z, step = 1, min, suffix = '', onChange }) => {
  const handle = (comp: 'x' | 'y' | 'z') => (v: number | string) => {
    const n = typeof v === 'number' ? v : parseFloat(String(v));
    if (!isNaN(n)) onChange(comp, n);
  };

  return (
    <Group gap={4} align="flex-end">
      <Text size="xs" c="dimmed" lineClamp={1} style={{ minWidth: 70 }}>
        {label}
      </Text>
      <Text size="xs" c="red" style={{ minWidth: 10 }}>
        X
      </Text>
      <NumberInput
        size="xs"
        value={x}
        onChange={handle('x')}
        step={step}
        min={min}
        maw={55}
        decimalScale={2}
        hideControls
        styles={{ input: { fontSize: 10, padding: '0 4px' } }}
      />
      <Text size="xs" c="green" style={{ minWidth: 10 }}>
        Y
      </Text>
      <NumberInput
        size="xs"
        value={y}
        onChange={handle('y')}
        step={step}
        min={min}
        maw={55}
        decimalScale={2}
        hideControls
        styles={{ input: { fontSize: 10, padding: '0 4px' } }}
      />
      <Text size="xs" c="blue" style={{ minWidth: 10 }}>
        Z
      </Text>
      <NumberInput
        size="xs"
        value={z}
        onChange={handle('z')}
        step={step}
        min={min}
        maw={55}
        decimalScale={2}
        hideControls
        styles={{ input: { fontSize: 10, padding: '0 4px' } }}
      />
      {suffix && (
        <Text size="xs" c="dimmed">
          {suffix}
        </Text>
      )}
    </Group>
  );
};

// ── Dropdown / enum selector ──────────────────────────────────────────────

export const PropSelect: FC<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}> = ({ label, value, options, onChange }) => (
  <Group justify="space-between" gap="xs">
    <Text size="xs" c="dimmed" lineClamp={1}>
      {label}
    </Text>
    <Box style={{ width: 160 }}>
      <Select
        size="xs"
        value={value}
        onChange={v => v && onChange(v)}
        data={options}
        searchable
        allowDeselect={false}
      />
    </Box>
  </Group>
);
