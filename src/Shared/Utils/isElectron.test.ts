// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';

describe('isElectron', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return true when userAgent contains Electron', async () => {
    // Arrange
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Electron/28.0.0' });

    // Act
    const { isElectron } = await import('./isElectron');

    // Assert
    expect(isElectron()).toBe(true);
  });

  it('should return false when userAgent does not contain Electron', async () => {
    // Arrange
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Chrome/120.0.0' });

    // Act
    const { isElectron } = await import('./isElectron');

    // Assert
    expect(isElectron()).toBe(false);
  });
});
