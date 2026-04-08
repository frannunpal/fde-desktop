import { describe, it, expect, vi, beforeEach } from 'vitest';

// --- Mocks ---

vi.mock('../utils/getBaseUrl', () => ({
  resolveUrl: (path: string) => `http://localhost/${path}`,
}));

// Import after mocks
import { fetchFsManifest } from './desktopStore';

// ---

const mockFetch = (response: Partial<Response>) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(response));
};

describe('fetchFsManifest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return parsed manifest when response is ok', async () => {
    // Arrange
    const manifest = {
      folders: ['Desktop', 'Documents'],
      files: [
        {
          name: 'readme.md',
          folder: 'Documents',
          mimeType: 'text/markdown',
          url: 'Documents/readme.md',
        },
      ],
      sha: 'abc123',
    };
    mockFetch({
      ok: true,
      headers: {
        get: (h: string) => (h === 'content-type' ? 'application/json' : null),
      } as unknown as Headers,
      json: async () => manifest,
    });

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toEqual(manifest);
    expect(fetch).toHaveBeenCalledWith('http://localhost/fs-manifest.json');
  });

  it('should return null when response is not ok (404)', async () => {
    // Arrange
    mockFetch({
      ok: false,
      status: 404,
      headers: { get: () => null } as unknown as Headers,
    });

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toBeNull();
  });

  it('should return null when response is not ok (500)', async () => {
    // Arrange
    mockFetch({
      ok: false,
      status: 500,
      headers: { get: () => null } as unknown as Headers,
    });

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toBeNull();
  });

  it('should return null when response is ok but content-type is HTML (SPA fallback)', async () => {
    // Arrange — Vite returns index.html with 200 for unknown routes
    mockFetch({
      ok: true,
      status: 200,
      headers: {
        get: (h: string) => (h === 'content-type' ? 'text/html; charset=utf-8' : null),
      } as unknown as Headers,
    });

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toBeNull();
  });

  it('should return manifest without sha field', async () => {
    // Arrange
    const manifest = { folders: ['Desktop'], files: [] };
    mockFetch({
      ok: true,
      headers: {
        get: (h: string) => (h === 'content-type' ? 'application/json' : null),
      } as unknown as Headers,
      json: async () => manifest,
    });

    // Act
    const result = await fetchFsManifest();

    // Assert
    expect(result).toEqual(manifest);
    expect(result?.sha).toBeUndefined();
  });

  it('should propagate fetch errors', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('Network error')));

    // Act & Assert
    await expect(fetchFsManifest()).rejects.toThrow('Network error');
  });
});
