/**
 * NumberField - Shared number input with label
 */
import { type FC } from 'react';
import { Group, Text, NumberInput } from '@mantine/core';

export interface NumberFieldProps {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
}

export const NumberField: FC<NumberFieldProps> = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  precision = 0,
}) => (
  <Group justify="space-between" align="center" gap="xs">
    <Text size="xs" c="dimmed" style={{ flex: 1 }}>
      {label}
    </Text>
    <NumberInput
      value={value ?? 0}
      onChange={v => typeof v === 'number' && onChange(v)}
      min={min}
      max={max}
      step={step}
      decimalScale={precision}
      size="xs"
      style={{ width: 80 }}
      styles={{ input: { textAlign: 'right', fontSize: 11 } }}
    />
  </Group>
);
