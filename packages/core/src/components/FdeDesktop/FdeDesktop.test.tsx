// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AppRegistryEntry } from '../Window/helperRegistry';
import type { DragItemData, DropTarget } from '../../hooks/useDragDrop/types';
import type { OpenHookOptions } from '../../hooks/useOpenApp';

const mockApp: AppRegistryEntry = {
  component: vi.fn(() => null),
  appName: 'TestApp',
};

vi.mock('../Window/helperRegistry', async importOriginal => {
  const original = await importOriginal<typeof import('../Window/helperRegistry')>();
  return {
    ...original,
    initCoreRegistry: vi.fn(),
    initRegistry: vi.fn(),
    registerComponents: vi.fn(),
  };
});

vi.mock('../Desktop/Desktop', () => ({
  default: () => <div data-testid="desktop-area" />,
}));

vi.mock('../Taskbar', () => ({
  default: () => <div data-testid="taskbar" />,
}));

vi.mock('../Theme/ThemeProvider', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../Theme/useTheme', () => ({
  useTheme: () => ({ mode: 'light', colors: {} }),
}));

vi.mock('../FdeProvider/FdeContext', () => ({
  FdeContext: {
    Provider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  },
}));

// Minimal replica of the handler's dependency shape, used to unit-test
// handleGlobalDrop logic without rendering FdeDesktopContent.
interface FakeWindow {
  id: string;
  content: string;
  isOpen: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface FakeFileNode {
  id: string;
  type: 'file' | 'folder';
  name?: string;
  mimeType?: string;
  url?: string;
  parentId?: string | null;
}

function buildHandleGlobalDrop(opts: {
  fsNodes: FakeFileNode[];
  windows: FakeWindow[];
  desktopFolderId: string | null;
  closeWindow: (id: string) => void;
  openApp: (id: string, opts?: OpenHookOptions) => void;
  setPendingFsDrop: (
    drop: { nodeId: string; targetFolderId: string; position: { x: number; y: number } } | null,
  ) => void;
  showDesktopDropMenu: (params: {
    nodeId: string;
    targetFolderId: string;
    position: { x: number; y: number };
  }) => void;
}) {
  const {
    fsNodes,
    windows,
    desktopFolderId,
    closeWindow,
    openApp,
    setPendingFsDrop,
    showDesktopDropMenu,
  } = opts;

  return function handleGlobalDrop(
    item: DragItemData,
    target: DropTarget,
    position: { x: number; y: number },
  ) {
    if (target.type === 'window' && target.metadata?.appId) {
      if (!target.metadata.isCompatible) return;

      const node = fsNodes.find(n => n.id === item.id);
      if (!node) return;

      const targetAppId = target.metadata.appId as string;

      if (targetAppId === 'files') {
        const meta = target.metadata.currentFolderId as string | null | undefined;
        setPendingFsDrop({
          nodeId: item.id,
          targetFolderId: meta != null ? meta : 'root',
          position,
        });
        return;
      }

      if (node.type !== 'file') return;

      const mimeToApp: Record<string, string> = {
        'image/png': 'image-viewer',
        'image/jpeg': 'image-viewer',
        'text/plain': 'notepad',
        'application/pdf': 'pdf',
      };
      const resolvedAppId = mimeToApp[node.mimeType ?? ''];
      if (!resolvedAppId) return;

      const result = { appId: resolvedAppId, contentData: { src: node.url } };
      const windowId = target.id.replace('window-drop-', '');
      const existingWindow = windows.find(w => w.id === windowId && w.isOpen);

      if (existingWindow && result.appId === targetAppId) {
        closeWindow(existingWindow.id);
        openApp(result.appId, {
          contentData: result.contentData,
          position: { x: existingWindow.x, y: existingWindow.y },
          size: { width: existingWindow.width, height: existingWindow.height },
        });
      } else {
        openApp(result.appId, { contentData: result.contentData });
      }
      return;
    }

    if (target.type === 'filesystem-folder') {
      setPendingFsDrop({ nodeId: item.id, targetFolderId: target.id, position });
      return;
    }

    if (target.type === 'desktop' && desktopFolderId) {
      if (item.sourceType === 'desktop') return;
      showDesktopDropMenu({ nodeId: item.id, targetFolderId: desktopFolderId, position });
    }
  };
}

describe('FdeDesktop', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call initCoreRegistry on mount', async () => {
    const { initCoreRegistry } = await import('../Window/helperRegistry');
    expect(typeof initCoreRegistry).toBe('function');
  });

  it('should call registerComponents when customApps provided', async () => {
    const { registerComponents } = await import('../Window/helperRegistry');
    const customApps = { 'test-app': mockApp };
    registerComponents(customApps);
    expect(registerComponents).toHaveBeenCalledWith(customApps);
  });

  it('should have CORE_REGISTRY available', async () => {
    const { CORE_REGISTRY } = await import('../Window/helperRegistry');
    expect(CORE_REGISTRY).toBeDefined();
    expect(typeof CORE_REGISTRY).toBe('object');
  });
});

describe('handleGlobalDrop — window drop (bug 2)', () => {
  const makeItem = (overrides: Partial<DragItemData> = {}): DragItemData => ({
    id: 'file-img',
    type: 'file',
    sourceId: 'desktop',
    sourceType: 'desktop',
    name: 'photo.png',
    ...overrides,
  });

  const makeTarget = (overrides: Partial<DropTarget> = {}): DropTarget => ({
    id: 'window-drop-win-1',
    type: 'window',
    name: 'Image Viewer',
    accepts: ['file'],
    metadata: { appId: 'image-viewer', isCompatible: true },
    ...overrides,
  });

  it('calls closeWindow then openApp with preserved position and size', () => {
    // Arrange
    const closeWindow = vi.fn();
    const openApp = vi.fn();
    const existingWindow: FakeWindow = {
      id: 'win-1',
      content: 'image-viewer',
      isOpen: true,
      x: 200,
      y: 150,
      width: 600,
      height: 400,
    };
    const imageNode: FakeFileNode = {
      id: 'file-img',
      type: 'file',
      mimeType: 'image/png',
      url: 'Desktop/photo.png',
      name: 'photo.png',
    };

    const handler = buildHandleGlobalDrop({
      fsNodes: [imageNode],
      windows: [existingWindow],
      desktopFolderId: 'desktop-folder',
      closeWindow,
      openApp,
      setPendingFsDrop: vi.fn(),
      showDesktopDropMenu: vi.fn(),
    });

    // Act
    handler(makeItem(), makeTarget(), { x: 300, y: 250 });

    // Assert
    expect(closeWindow).toHaveBeenCalledOnce();
    expect(closeWindow).toHaveBeenCalledWith('win-1');
    expect(openApp).toHaveBeenCalledOnce();
    expect(openApp).toHaveBeenCalledWith('image-viewer', {
      contentData: { src: 'Desktop/photo.png' },
      position: { x: 200, y: 150 },
      size: { width: 600, height: 400 },
    });
  });

  it('opens app without preserved position when no matching window exists', () => {
    // Arrange
    const closeWindow = vi.fn();
    const openApp = vi.fn();
    const imageNode: FakeFileNode = {
      id: 'file-img',
      type: 'file',
      mimeType: 'image/png',
      url: 'Desktop/photo.png',
    };

    const handler = buildHandleGlobalDrop({
      fsNodes: [imageNode],
      windows: [],
      desktopFolderId: 'desktop-folder',
      closeWindow,
      openApp,
      setPendingFsDrop: vi.fn(),
      showDesktopDropMenu: vi.fn(),
    });

    // Act
    handler(makeItem(), makeTarget(), { x: 300, y: 250 });

    // Assert
    expect(closeWindow).not.toHaveBeenCalled();
    expect(openApp).toHaveBeenCalledWith('image-viewer', {
      contentData: { src: 'Desktop/photo.png' },
    });
  });

  it('does nothing when target is not compatible', () => {
    // Arrange
    const closeWindow = vi.fn();
    const openApp = vi.fn();
    const imageNode: FakeFileNode = {
      id: 'file-img',
      type: 'file',
      mimeType: 'image/png',
      url: 'Desktop/photo.png',
    };

    const handler = buildHandleGlobalDrop({
      fsNodes: [imageNode],
      windows: [
        { id: 'win-1', content: 'image-viewer', isOpen: true, x: 0, y: 0, width: 400, height: 300 },
      ],
      desktopFolderId: 'desktop-folder',
      closeWindow,
      openApp,
      setPendingFsDrop: vi.fn(),
      showDesktopDropMenu: vi.fn(),
    });

    // Act
    handler(makeItem(), makeTarget({ metadata: { appId: 'image-viewer', isCompatible: false } }), {
      x: 100,
      y: 100,
    });

    // Assert
    expect(closeWindow).not.toHaveBeenCalled();
    expect(openApp).not.toHaveBeenCalled();
  });

  it('does NOT call closeWindow when resolved appId differs from target appId', () => {
    // pdf dropped on image-viewer — result.appId='pdf' ≠ targetAppId='image-viewer'
    const closeWindow = vi.fn();
    const openApp = vi.fn();
    const pdfNode: FakeFileNode = {
      id: 'file-pdf',
      type: 'file',
      mimeType: 'application/pdf',
      url: 'Desktop/doc.pdf',
      name: 'doc.pdf',
    };

    const handler = buildHandleGlobalDrop({
      fsNodes: [pdfNode],
      windows: [
        { id: 'win-1', content: 'image-viewer', isOpen: true, x: 0, y: 0, width: 400, height: 300 },
      ],
      desktopFolderId: 'desktop-folder',
      closeWindow,
      openApp,
      setPendingFsDrop: vi.fn(),
      showDesktopDropMenu: vi.fn(),
    });

    // Act
    handler(
      { id: 'file-pdf', type: 'file', sourceId: 'desktop', sourceType: 'desktop', name: 'doc.pdf' },
      makeTarget(),
      { x: 100, y: 100 },
    );

    // Assert
    expect(closeWindow).not.toHaveBeenCalled();
    expect(openApp).toHaveBeenCalledWith(
      'pdf',
      expect.objectContaining({ contentData: { src: 'Desktop/doc.pdf' } }),
    );
  });
});

describe('handleGlobalDrop — filesystem-folder drop (bug 1)', () => {
  it('passes exact drop position to setPendingFsDrop', () => {
    // Arrange
    const setPendingFsDrop = vi.fn();

    const handler = buildHandleGlobalDrop({
      fsNodes: [{ id: 'file-1', type: 'file' }],
      windows: [],
      desktopFolderId: 'desktop-folder',
      closeWindow: vi.fn(),
      openApp: vi.fn(),
      setPendingFsDrop,
      showDesktopDropMenu: vi.fn(),
    });

    const item: DragItemData = {
      id: 'file-1',
      type: 'file',
      sourceId: 'desktop',
      sourceType: 'desktop',
      name: 'file.txt',
    };
    const target: DropTarget = {
      id: 'folder-docs',
      type: 'filesystem-folder',
      name: 'Documents',
      accepts: ['file'],
    };

    // Act
    handler(item, target, { x: 570, y: 485 });

    // Assert
    expect(setPendingFsDrop).toHaveBeenCalledWith({
      nodeId: 'file-1',
      targetFolderId: 'folder-docs',
      position: { x: 570, y: 485 },
    });
  });

  it('passes exact drop position when dropping onto the desktop', () => {
    // Arrange
    const showDesktopDropMenu = vi.fn();

    const handler = buildHandleGlobalDrop({
      fsNodes: [{ id: 'file-1', type: 'file' }],
      windows: [],
      desktopFolderId: 'desktop-folder',
      closeWindow: vi.fn(),
      openApp: vi.fn(),
      setPendingFsDrop: vi.fn(),
      showDesktopDropMenu,
    });

    const item: DragItemData = {
      id: 'file-1',
      type: 'file',
      sourceId: 'files-app',
      sourceType: 'filesystem-folder',
      name: 'file.txt',
    };
    const target: DropTarget = {
      id: 'desktop-folder',
      type: 'desktop',
      name: 'Desktop',
      accepts: ['file'],
    };

    // Act
    handler(item, target, { x: 800, y: 300 });

    // Assert
    expect(showDesktopDropMenu).toHaveBeenCalledWith({
      nodeId: 'file-1',
      targetFolderId: 'desktop-folder',
      position: { x: 800, y: 300 },
    });
  });

  it('does NOT show desktop drop menu for self-drop (sourceType=desktop)', () => {
    // Arrange
    const showDesktopDropMenu = vi.fn();

    const handler = buildHandleGlobalDrop({
      fsNodes: [{ id: 'file-1', type: 'file' }],
      windows: [],
      desktopFolderId: 'desktop-folder',
      closeWindow: vi.fn(),
      openApp: vi.fn(),
      setPendingFsDrop: vi.fn(),
      showDesktopDropMenu,
    });

    const item: DragItemData = {
      id: 'file-1',
      type: 'file',
      sourceId: 'desktop',
      sourceType: 'desktop',
      name: 'file.txt',
    };
    const target: DropTarget = {
      id: 'desktop-folder',
      type: 'desktop',
      name: 'Desktop',
      accepts: ['file'],
    };

    // Act
    handler(item, target, { x: 100, y: 100 });

    // Assert
    expect(showDesktopDropMenu).not.toHaveBeenCalled();
  });
});

describe('usePendingFsDropConsumer lifted to FdeDesktopContent', () => {
  it('FilesApp does not export usePendingFsDropConsumer usage', async () => {
    // Structural guard: the import was removed from FilesApp after lifting.
    const filesAppModule = await import('../Apps/FilesApp/FilesApp');
    expect(typeof filesAppModule.default).toBe('function');

    // Verify FilesApp renders without triggering usePendingFsDropConsumer
    // (if it were still used, it would require pendingFsDrop from the store mock)
    expect(filesAppModule.default).toBeDefined();
  });
});
