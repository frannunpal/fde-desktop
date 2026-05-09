import { describe, it, expect, vi, beforeEach } from 'vitest';

// --- Mocks ---

vi.mock('../utils/getBaseUrl', () => ({
  resolveUrl: (path: string) => `http://localhost/${path}`,
}));

// Import after mocks
import { fetchFsManifest, useDesktopStore } from './desktopStore';
import { makeWindowInput } from '../test/Utils/makeWindowInput';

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

// ============================================================================
// Parent-Child Window Cascade — Release 5.0 (F1)
// ============================================================================

describe('closeWindow - parent-child cascade', () => {
  beforeEach(() => {
    useDesktopStore.setState({ windows: [] });
  });

  it('closes direct children when parent window is closed', () => {
    // Arrange: parent -> child
    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Parent', content: 'cities' }),
    );
    const parentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Child', content: 'cities-theatre', parentId }),
    );

    expect(useDesktopStore.getState().windows).toHaveLength(2);

    // Act
    useDesktopStore.getState().closeWindow(parentId);

    // Assert: both parent and child are gone
    expect(useDesktopStore.getState().windows).toHaveLength(0);
  });

  it('closes grandchildren recursively (grandparent -> parent -> child)', () => {
    // Arrange: three-level hierarchy
    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Grandparent', content: 'app-a' }),
    );
    const grandparentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Parent', content: 'app-b', parentId: grandparentId }),
    );
    const parentId = useDesktopStore.getState().windows[1].id;

    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Child', content: 'app-c', parentId }),
    );

    expect(useDesktopStore.getState().windows).toHaveLength(3);

    // Act
    useDesktopStore.getState().closeWindow(grandparentId);

    // Assert: entire tree is gone
    expect(useDesktopStore.getState().windows).toHaveLength(0);
  });

  it('does NOT close the parent when a child is closed', () => {
    // Arrange
    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Parent', content: 'cities' }),
    );
    const parentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Child', content: 'cities-theatre', parentId }),
    );
    const childId = useDesktopStore.getState().windows[1].id;

    expect(useDesktopStore.getState().windows).toHaveLength(2);

    // Act: close child only
    useDesktopStore.getState().closeWindow(childId);

    // Assert: parent survives
    const windows = useDesktopStore.getState().windows;
    expect(windows).toHaveLength(1);
    expect(windows[0].id).toBe(parentId);
  });

  it('does NOT close sibling windows when one child is closed', () => {
    // Arrange: parent -> child1 + child2
    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Parent', content: 'cities' }),
    );
    const parentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Child 1', content: 'panel-a', parentId }),
    );
    const child1Id = useDesktopStore.getState().windows[1].id;

    useDesktopStore.getState().openWindow(
      makeWindowInput({ title: 'Child 2', content: 'panel-b', parentId }),
    );

    expect(useDesktopStore.getState().windows).toHaveLength(3);

    // Act: close child1 only
    useDesktopStore.getState().closeWindow(child1Id);

    // Assert: parent and child2 survive, child1 gone
    const windows = useDesktopStore.getState().windows;
    expect(windows).toHaveLength(2);
    const contents = windows.map(w => w.content).sort();
    expect(contents).toEqual(['cities', 'panel-b']);
    expect(windows.some(w => w.id === child1Id)).toBe(false);
  });
});
