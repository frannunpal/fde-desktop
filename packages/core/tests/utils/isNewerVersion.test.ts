import { describe, it, expect } from 'vitest';
import { isNewerVersion } from '../../src/utils/isNewerVersion';

describe('isNewerVersion', () => {
  it.each([
    ['v0.1.4', '0.1.3', true],
    ['0.2.0', '0.1.9', true],
    ['1.0.0', '0.9.9', true],
    ['0.1.3', '0.1.3', false],
    ['v0.1.3', 'v0.1.3', false],
    ['0.1.2', '0.1.3', false],
    ['0.0.1', '0.1.0', false],
    ['v1.0.0', '0.99.99', true],
    ['0.1', '0.1.0', false],
    ['0.1.0.1', '0.1.0', true],
  ])('isNewerVersion("%s", "%s") should be %s', (latest, current, expected) => {
    expect(isNewerVersion(latest, current)).toBe(expected);
  });
});
