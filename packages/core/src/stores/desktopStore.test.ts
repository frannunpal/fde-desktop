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
// setViewportSize — Mobile maximizado + off-screen reposition (I7)
// ============================================================================

describe('setViewportSize - mobile maximize + off-screen reposition', () => {
  beforeEach(() => {
    useDesktopStore.setState({
      windows: [],
      icons: [],
      viewportWidth: 1280,
      viewportHeight: 720,
      isViewportInitialized: true,
    });
  });

  it('snaps normal windows to fullscreen on mobile viewport (width < 768)', () => {
    // Arrange: open a window at desktop size
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: resize to mobile
    useDesktopStore.getState().setViewportSize(375, 667);

    // Assert: window snapped to fullscreen
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.x).toBe(0);
    expect(win.y).toBe(0);
    expect(win.width).toBe(375);
    expect(win.height).toBe(667);
    expect(win.state).toBe('normal');
  });

  it('does NOT affect minimized windows on mobile resize', () => {
    // Arrange
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;
    useDesktopStore.getState().minimizeWindow(winId);

    // Act: resize to mobile
    useDesktopStore.getState().setViewportSize(375, 667);

    // Assert: minimized window untouched
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.state).toBe('minimized');
    expect(win.x).toBe(100);
    expect(win.y).toBe(100);
  });

  it('does NOT affect maximized windows on mobile resize', () => {
    // Arrange
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;
    useDesktopStore.getState().maximizeWindow(winId);

    // Act: resize to mobile
    useDesktopStore.getState().setViewportSize(375, 667);

    // Assert: maximized window untouched
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.state).toBe('maximized');
    expect(win.x).toBe(100);
    expect(win.y).toBe(100);
  });

  it('repositions windows within bounds when viewport shrinks on desktop', () => {
    // Arrange: window near the edge
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 1000,
        y: 500,
        width: 400,
        height: 300,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: shrink viewport (still desktop, not mobile)
    useDesktopStore.getState().setViewportSize(960, 540);

    // Assert: window repositioned within bounds (x/y clamped, width may extend)
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.x).toBeGreaterThanOrEqual(0);
    expect(win.y).toBeGreaterThanOrEqual(0);
    // x is clamped to not go past viewport edge (with at least 100px visible)
    expect(win.x).toBeLessThanOrEqual(960 - 100);
  });

  it('repositions windows within bounds when viewport grows', () => {
    // Arrange: window at small viewport
    useDesktopStore.setState({ viewportWidth: 800, viewportHeight: 600 });
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 700,
        y: 500,
        width: 200,
        height: 150,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: grow viewport
    useDesktopStore.getState().setViewportSize(1600, 900);

    // Assert: window still within bounds
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.x).toBeGreaterThanOrEqual(0);
    expect(win.y).toBeGreaterThanOrEqual(0);
    expect(win.x).toBeLessThan(1600);
    expect(win.y).toBeLessThan(900);
  });

  it('clamps window width to viewport width when window is wider', () => {
    // Arrange: window wider than new viewport
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Wide',
        content: 'notepad',
        x: 0,
        y: 0,
        width: 1200,
        height: 600,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: shrink to smaller viewport
    useDesktopStore.getState().setViewportSize(800, 600);

    // Assert: width clamped
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.width).toBeLessThanOrEqual(800);
  });

  it('clamps window height to viewport height when window is taller', () => {
    // Arrange: window taller than new viewport
    useDesktopStore
      .getState()
      .openWindow(
        makeWindowInput({ title: 'Tall', content: 'notepad', x: 0, y: 0, width: 400, height: 800 }),
      );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: shrink to smaller viewport
    useDesktopStore.getState().setViewportSize(1024, 600);

    // Assert: height clamped
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.height).toBeLessThanOrEqual(600);
  });

  it('does NOT reposition on first initialization (isViewportInitialized=false)', () => {
    // Arrange: not yet initialized
    useDesktopStore.setState({ isViewportInitialized: false });
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: set viewport size (first init)
    useDesktopStore.getState().setViewportSize(375, 667);

    // Assert: window NOT repositioned (first init skips reposition)
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.x).toBe(100);
    expect(win.y).toBe(100);
    expect(useDesktopStore.getState().isViewportInitialized).toBe(true);
  });

  it('repositions icons when viewport height changes row count', () => {
    // Arrange: add some icons
    useDesktopStore.setState({
      icons: [
        { id: 'i1', name: 'Icon 1', icon: '📄', x: 20, y: 20, appId: 'files' },
        { id: 'i2', name: 'Icon 2', icon: '📄', x: 100, y: 20, appId: 'notepad' },
        { id: 'i3', name: 'Icon 3', icon: '📄', x: 20, y: 100, appId: 'settings' },
      ],
    });

    // Act: change height significantly
    useDesktopStore.getState().setViewportSize(1280, 400);

    // Assert: icons repositioned in columns
    const icons = useDesktopStore.getState().icons;
    expect(icons).toHaveLength(3);
    // All icons should have valid positions
    for (const icon of icons) {
      expect(icon.x).toBeGreaterThanOrEqual(0);
      expect(icon.y).toBeGreaterThanOrEqual(0);
    }
  });

  it('handles multiple windows on mobile resize', () => {
    // Arrange: open two windows
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      }),
    );
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Files',
        content: 'files',
        x: 200,
        y: 200,
        width: 600,
        height: 400,
      }),
    );

    // Act: resize to mobile
    useDesktopStore.getState().setViewportSize(375, 667);

    // Assert: both windows snapped to fullscreen
    const windows = useDesktopStore.getState().windows;
    expect(windows).toHaveLength(2);
    for (const win of windows) {
      expect(win.x).toBe(0);
      expect(win.y).toBe(0);
      expect(win.width).toBe(375);
      expect(win.height).toBe(667);
    }
  });

  it('no-op when viewport size does not change', () => {
    // Arrange
    useDesktopStore.getState().openWindow(
      makeWindowInput({
        title: 'Notepad',
        content: 'notepad',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      }),
    );
    const winId = useDesktopStore.getState().windows[0].id;

    // Act: set same size
    useDesktopStore.getState().setViewportSize(1280, 720);

    // Assert: window unchanged
    const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
    expect(win.x).toBe(100);
    expect(win.y).toBe(100);
  });
});

describe('closeWindow - parent-child cascade', () => {
  beforeEach(() => {
    useDesktopStore.setState({ windows: [] });
  });

  it('closes direct children when parent window is closed', () => {
    // Arrange: parent -> child
    useDesktopStore.getState().openWindow(makeWindowInput({ title: 'Parent', content: 'cities' }));
    const parentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Child', content: 'cities-theatre', parentId }));

    expect(useDesktopStore.getState().windows).toHaveLength(2);

    // Act
    useDesktopStore.getState().closeWindow(parentId);

    // Assert: both parent and child are gone
    expect(useDesktopStore.getState().windows).toHaveLength(0);
  });

  it('closes grandchildren recursively (grandparent -> parent -> child)', () => {
    // Arrange: three-level hierarchy
    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Grandparent', content: 'app-a' }));
    const grandparentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Parent', content: 'app-b', parentId: grandparentId }));
    const parentId = useDesktopStore.getState().windows[1].id;

    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Child', content: 'app-c', parentId }));

    expect(useDesktopStore.getState().windows).toHaveLength(3);

    // Act
    useDesktopStore.getState().closeWindow(grandparentId);

    // Assert: entire tree is gone
    expect(useDesktopStore.getState().windows).toHaveLength(0);
  });

  it('does NOT close the parent when a child is closed', () => {
    // Arrange
    useDesktopStore.getState().openWindow(makeWindowInput({ title: 'Parent', content: 'cities' }));
    const parentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Child', content: 'cities-theatre', parentId }));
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
    useDesktopStore.getState().openWindow(makeWindowInput({ title: 'Parent', content: 'cities' }));
    const parentId = useDesktopStore.getState().windows[0].id;

    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Child 1', content: 'panel-a', parentId }));
    const child1Id = useDesktopStore.getState().windows[1].id;

    useDesktopStore
      .getState()
      .openWindow(makeWindowInput({ title: 'Child 2', content: 'panel-b', parentId }));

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

// ============================================================================
// lastCreatedNodeId — Animation feedback on create (I2)
// ============================================================================

describe('lastCreatedNodeId', () => {
  beforeEach(() => {
    useDesktopStore.setState({ lastCreatedNodeId: null });
  });

  it('starts as null', () => {
    expect(useDesktopStore.getState().lastCreatedNodeId).toBeNull();
  });

  it('setLastCreatedNodeId updates the value', () => {
    useDesktopStore.getState().setLastCreatedNodeId('node-123');
    expect(useDesktopStore.getState().lastCreatedNodeId).toBe('node-123');
  });

  it('setLastCreatedNodeId can reset to null', () => {
    useDesktopStore.getState().setLastCreatedNodeId('node-123');
    useDesktopStore.getState().setLastCreatedNodeId(null);
    expect(useDesktopStore.getState().lastCreatedNodeId).toBeNull();
  });
});
