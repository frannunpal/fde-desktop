/**
 * ThermalTooltip tests (Fase E) — pure formatting helpers + overlay content.
 */
import { describe, it, expect } from 'vitest';
import { formatEta, formatTemperature } from './ThermalTooltip';

describe('formatEta', () => {
  it('null → never (∞)', () => {
    expect(formatEta(null)).toBeNull();
  });

  it('0 → immediate', () => {
    expect(formatEta(0)).toBe(0);
  });

  it('sub-second rounds to whole seconds', () => {
    expect(formatEta(0.5)).toBe(1);
  });

  it('under 60s stays in seconds', () => {
    expect(formatEta(42)).toBe(42);
  });

  it('over 60s formats as minutes+seconds', () => {
    expect(formatEta(90)).toBe('1m 30s');
    expect(formatEta(185)).toBe('3m 5s');
  });
});

describe('formatTemperature', () => {
  it('one decimal', () => {
    expect(formatTemperature(23.456)).toBe('23.5°C');
    expect(formatTemperature(16)).toBe('16.0°C');
  });

  it('handles Infinity gracefully', () => {
    expect(formatTemperature(Infinity)).toContain('°C');
  });
});
