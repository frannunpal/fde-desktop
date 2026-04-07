import { describe, it, expect } from 'vitest';
import { isNewerVersion } from './isNewerVersion';

describe('isNewerVersion', () => {
  it('returns true when latest major is greater', () => {
    expect(isNewerVersion('2.0.0', '1.0.0')).toBe(true);
  });

  it('returns true when latest minor is greater', () => {
    expect(isNewerVersion('1.2.0', '1.1.0')).toBe(true);
  });

  it('returns true when latest patch is greater', () => {
    expect(isNewerVersion('1.0.1', '1.0.0')).toBe(true);
  });

  it('returns false when versions are equal', () => {
    expect(isNewerVersion('1.0.0', '1.0.0')).toBe(false);
  });

  it('returns false when current is newer than latest', () => {
    expect(isNewerVersion('1.0.0', '2.0.0')).toBe(false);
  });

  it('handles "v" prefix in version strings', () => {
    expect(isNewerVersion('v2.0.0', 'v1.0.0')).toBe(true);
    expect(isNewerVersion('v1.0.0', 'v1.0.0')).toBe(false);
  });

  it('handles versions with different number of segments', () => {
    // '1.1' vs '1.0.0' — latest minor is greater
    expect(isNewerVersion('1.1', '1.0.0')).toBe(true);
    // '1.0.0' vs '1.0' — equal (missing segment treated as 0)
    expect(isNewerVersion('1.0.0', '1.0')).toBe(false);
  });
});
