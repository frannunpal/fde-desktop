import { describe, it, expect } from 'vitest';
import { getFourRandomColors } from './getFourRandomColors';
import { PRESET_COLORS } from '../constants/Colors';

describe('getFourRandomColors', () => {
  it('returns 4 colors by default', () => {
    const colors = getFourRandomColors();
    expect(colors).toHaveLength(4);
  });

  it('returns the requested count of colors', () => {
    expect(getFourRandomColors(2)).toHaveLength(2);
    expect(getFourRandomColors(6)).toHaveLength(6);
  });

  it('returns only colors from PRESET_COLORS', () => {
    const colors = getFourRandomColors(PRESET_COLORS.length);
    for (const color of colors) {
      expect(PRESET_COLORS).toContain(color);
    }
  });

  it('returns no duplicates when count <= PRESET_COLORS.length', () => {
    const colors = getFourRandomColors(4);
    const unique = new Set(colors);
    expect(unique.size).toBe(4);
  });

  it('returns valid hex color strings', () => {
    const hexPattern = /^#[0-9a-f]{6}$/i;
    for (const color of getFourRandomColors()) {
      expect(color).toMatch(hexPattern);
    }
  });
});
