import { describe, it, expect } from 'vitest';
import { formatBytes } from './formatBytes';

describe('formatBytes', () => {
  it('returns "0 B" for zero bytes', () => {
    // Arrange & Act
    const result = formatBytes(0);
    // Assert
    expect(result).toBe('0 B');
  });

  it('formats bytes below 1 KB', () => {
    expect(formatBytes(1)).toBe('1 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1023)).toBe('1023 B');
  });

  it('formats kilobytes', () => {
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('formats megabytes', () => {
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
    expect(formatBytes(1024 * 1024 * 2.5)).toBe('2.5 MB');
  });

  it('formats gigabytes', () => {
    expect(formatBytes(1024 ** 3)).toBe('1 GB');
  });

  it('formats terabytes', () => {
    expect(formatBytes(1024 ** 4)).toBe('1 TB');
  });

  it('caps at TB for very large values', () => {
    // Arrange: a value larger than 1 PB
    const result = formatBytes(1024 ** 5);
    // Assert: still uses TB (last unit), not a new unit
    expect(result).toContain('TB');
  });
});
