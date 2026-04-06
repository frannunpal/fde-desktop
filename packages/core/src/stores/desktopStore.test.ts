import { describe, it, expect, vi, beforeEach } from 'vitest';

// --- Mocks ---

vi.mock('../utils/getBaseUrl', () => ({
  resolveUrl: (path: string) => `http://localhost/${path}`,
}));

// Import after mocks
import { fetchFsManifest } from './desktopStore';

// ---

describe('fetchFsManifest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return parsed manifest when response is ok', async () => {
    // Arrange
    const manifest = {
      folders: ['Desktop', 'Documents'],
      files: [{ name: 'readme.md', folder: 'Documents', mimeType: 'text/markdown', url: 'Documents/readme.md' }],
      sha: 'abc123',
    };
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => manifest,
    } as Response);

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toEqual(manifest);
    expect(global.fetch).toHaveBeenCalledWith('http://localhost/fs-manifest.json');
  });

  it('should return null when response is not ok (404)', async () => {
    // Arrange
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 404,
    } as Response);

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toBeNull();
  });

  it('should return null when response is not ok (500)', async () => {
    // Arrange
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 500,
    } as Response);

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toBeNull();
  });

  it('should return manifest without sha field', async () => {
    // Arrange
    const manifest = {
      folders: ['Desktop'],
      files: [],
    };
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => manifest,
    } as Response);

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toEqual(manifest);
    expect(result?.sha).toBeUndefined();
  });

  it('should propagate fetch errors', async () => {
    // Arrange
    global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));

    // Act & Assert
    await expect(fetchFsManifest()).rejects.toThrow('Network error');
  });
});
