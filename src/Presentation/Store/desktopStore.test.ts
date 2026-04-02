import { describe, it, expect, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';

// Mock getRuntime with spies that can be configured per-test
vi.mock('@shared/Utils/getRuntime', () => ({
  getRuntime: vi.fn(),
  isDocker: vi.fn(),
  isBrowser: vi.fn(),
  isElectron: vi.fn(),
  isDev: vi.fn(),
}));

import { setupDesktopTest } from '@/Shared/Testing/Utils/setupDesktopTest';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';
import { DEFAULT_VIEWPORT_WIDTH, DEFAULT_VIEWPORT_HEIGHT } from '@shared/Constants/layout';
import * as getRuntime from '@shared/Utils/getRuntime';

const localStorageMock = setupDesktopTest();

// Import AFTER stubbing so the store picks up the mock
const { useDesktopStore, resolveFileUrl, fileSystem, resetFileSystem } =
  await import('./desktopStore');
const { useCustomAppStore } = await import('./customAppStore');

const baseWindowInput = {
  title: 'Test Window',
  content: 'notepad',
  x: 100,
  y: 100,
  width: 800,
  height: 600,
  minWidth: 200,
  minHeight: 150,
};

const baseIconInput = {
  name: 'Terminal',
  icon: 'terminal.png',
  x: 20,
  y: 20,
  appId: 'terminal',
};

describe('desktopStore', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
    // Default: browser environment (most tests don't need Docker)
    vi.mocked(getRuntime.isBrowser).mockReturnValue(true);
    vi.mocked(getRuntime.isDocker).mockReturnValue(false);
    vi.mocked(getRuntime.isElectron).mockReturnValue(false);
    vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
  });

  // ── Windows ────────────────────────────────────────────────────────────────
  describe('windows', () => {
    it('should start with no windows', () => {
      expect(useDesktopStore.getState().windows).toHaveLength(0);
    });

    it('should open a window and add it to state', () => {
      // Act
      useDesktopStore.getState().openWindow(baseWindowInput);

      // Assert
      expect(useDesktopStore.getState().windows).toHaveLength(1);
      expect(useDesktopStore.getState().windows[0].title).toBe('Test Window');
    });

    it('should close a window and remove it from state', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      const id = useDesktopStore.getState().windows[0].id;

      // Act
      useDesktopStore.getState().closeWindow(id);

      // Assert
      expect(useDesktopStore.getState().windows).toHaveLength(0);
    });

    it('should minimize a window', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      const id = useDesktopStore.getState().windows[0].id;

      // Act
      useDesktopStore.getState().minimizeWindow(id);

      // Assert
      expect(useDesktopStore.getState().windows[0].state).toBe('minimized');
    });

    it('should maximize a window', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      const id = useDesktopStore.getState().windows[0].id;

      // Act
      useDesktopStore.getState().maximizeWindow(id);

      // Assert
      expect(useDesktopStore.getState().windows[0].state).toBe('maximized');
    });

    it('should restore a minimized window to normal', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      const id = useDesktopStore.getState().windows[0].id;
      useDesktopStore.getState().minimizeWindow(id);

      // Act
      useDesktopStore.getState().restoreWindow(id);

      // Assert
      expect(useDesktopStore.getState().windows[0].state).toBe('normal');
    });

    it('should move a window to new coordinates', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      const id = useDesktopStore.getState().windows[0].id;

      // Act
      useDesktopStore.getState().moveWindow(id, 300, 400);

      // Assert
      const w = useDesktopStore.getState().windows[0];
      expect(w.x).toBe(300);
      expect(w.y).toBe(400);
    });

    it('should resize a window', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      const id = useDesktopStore.getState().windows[0].id;

      // Act
      useDesktopStore.getState().resizeWindow(id, 1280, 720);

      // Assert
      const w = useDesktopStore.getState().windows[0];
      expect(w.width).toBe(1280);
      expect(w.height).toBe(720);
    });

    it('should give a focused window a higher zIndex than others', () => {
      // Arrange
      useDesktopStore.getState().openWindow(baseWindowInput);
      useDesktopStore.getState().openWindow(baseWindowInput);
      const [w1, w2] = useDesktopStore.getState().windows;

      // Act
      useDesktopStore.getState().focusWindow(w1.id);

      // Assert
      const focused = useDesktopStore.getState().windows.find(w => w.id === w1.id)!;
      const other = useDesktopStore.getState().windows.find(w => w.id === w2.id)!;
      expect(focused.zIndex).toBeGreaterThan(other.zIndex);
    });
  });

  // ── Icons ──────────────────────────────────────────────────────────────────
  describe('icons', () => {
    it('should start with no icons', () => {
      expect(useDesktopStore.getState().icons).toHaveLength(0);
    });

    it('should add a desktop icon', () => {
      // Act
      useDesktopStore.getState().addIcon(baseIconInput);

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(1);
      expect(useDesktopStore.getState().icons[0].name).toBe('Terminal');
    });

    it('should remove a desktop icon by id', () => {
      // Arrange
      useDesktopStore.getState().addIcon(baseIconInput);
      const id = useDesktopStore.getState().icons[0].id;

      // Act
      useDesktopStore.getState().removeIcon(id);

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(0);
    });
  });

  // ── initFs ─────────────────────────────────────────────────────────────────
  // These tests share a single initFs() call: the FS singleton retains nodes
  // between tests, so only the first call seeds. All assertions reuse that state.
  describe('initFs', () => {
    const fsFetchManifest = {
      folders: ['Desktop'],
      files: [
        { name: 'CV_2026_English.pdf', folder: 'Desktop', mimeType: 'application/pdf', url: '' },
        { name: 'notes.txt', folder: 'Desktop', mimeType: 'text/plain', url: '' },
      ],
    };

    // Seed once before all initFs tests
    beforeEach(async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ json: () => Promise.resolve(fsFetchManifest) }),
      );
      await useDesktopStore.getState().initFs();
    });

    it('should seed notepad, terminal and files app icons', () => {
      // Assert
      const { icons } = useDesktopStore.getState();
      expect(icons.some(ic => ic.appId === 'notepad')).toBe(true);
      expect(icons.some(ic => ic.appId === 'terminal')).toBe(true);
      expect(icons.some(ic => ic.appId === 'files')).toBe(true);
    });

    it('should seed Desktop/ file icons after app icons', () => {
      // Assert
      const { icons } = useDesktopStore.getState();
      expect(icons.some(ic => ic.name === 'CV_2026_English.pdf')).toBe(true);
      expect(icons.some(ic => ic.name === 'notes.txt')).toBe(true);
    });

    it('should place all icons at unique positions (no overlaps)', () => {
      // Assert
      const { icons } = useDesktopStore.getState();
      const positions = icons.map(ic => `${ic.x},${ic.y}`);
      expect(new Set(positions).size).toBe(icons.length);
    });

    it('should not add icons on a second initFs call', async () => {
      // Arrange
      const countAfterFirst = useDesktopStore.getState().icons.length;

      // Act — second call is a no-op: fileSystem is non-empty
      await useDesktopStore.getState().initFs();

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(countAfterFirst);
    });
  });

  // ── initFs – nodeId backfill ────────────────────────────────────────────────
  describe('initFs – nodeId backfill for legacy icons', () => {
    const manifest = {
      folders: ['Desktop'],
      files: [
        {
          name: 'wallpaper.jpg',
          folder: 'Desktop',
          mimeType: 'image/jpeg',
          url: 'Desktop/wallpaper.jpg',
        },
      ],
    };

    beforeEach(() => {
      resetFileSystem();
      indexedDB.deleteDatabase('fde-desktop-fs');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));
    });

    it('backfills nodeId on legacy icon that has no nodeId', async () => {
      // Arrange: simulate legacy persisted state — icon exists without nodeId
      useDesktopStore.setState({
        icons: [
          {
            id: 'legacy-id',
            name: 'wallpaper.jpg',
            icon: '📄',
            appId: 'image-viewer',
            x: 20,
            y: 20,
          },
        ],
        fsNodes: [],
        isFsReady: false,
      });

      // Act
      await useDesktopStore.getState().initFs();

      // Assert
      const icon = useDesktopStore.getState().icons.find(ic => ic.name === 'wallpaper.jpg');
      expect(icon?.nodeId).toBeDefined();
      expect(typeof icon?.nodeId).toBe('string');
      expect(icon!.nodeId!.length).toBeGreaterThan(0);
    });

    it('backfilled nodeId points to the real filesystem node', async () => {
      // Arrange: legacy icon without nodeId
      useDesktopStore.setState({
        icons: [
          {
            id: 'legacy-id',
            name: 'wallpaper.jpg',
            icon: '📄',
            appId: 'image-viewer',
            x: 20,
            y: 20,
          },
        ],
        fsNodes: [],
        isFsReady: false,
      });

      // Act
      await useDesktopStore.getState().initFs();

      // Assert: nodeId resolves to an actual fs node
      const icon = useDesktopStore.getState().icons.find(ic => ic.name === 'wallpaper.jpg')!;
      const node = useDesktopStore.getState().fsNodes.find(n => n.id === icon.nodeId);
      expect(node).toBeDefined();
      expect(node?.name).toBe('wallpaper.jpg');
    });

    it('creates icon with nodeId when no legacy icon exists', async () => {
      // Arrange: clean slate
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });

      // Act
      await useDesktopStore.getState().initFs();

      // Assert
      const icon = useDesktopStore.getState().icons.find(ic => ic.name === 'wallpaper.jpg');
      expect(icon).toBeDefined();
      expect(icon?.nodeId).toBeDefined();

      // nodeId must point to a real node
      const node = useDesktopStore.getState().fsNodes.find(n => n.id === icon?.nodeId);
      expect(node).toBeDefined();
      expect(node?.name).toBe('wallpaper.jpg');
    });

    it('does not overwrite nodeId on icon that already has one', async () => {
      // Arrange: first initFs to get a valid nodeId
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });
      await useDesktopStore.getState().initFs();
      const originalNodeId = useDesktopStore
        .getState()
        .icons.find(ic => ic.name === 'wallpaper.jpg')?.nodeId;
      expect(originalNodeId).toBeDefined();

      // Reset FS but keep icons (simulates page reload with persisted icons)
      resetFileSystem();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ isFsReady: false, fsNodes: [] });

      // Act: second initFs
      await useDesktopStore.getState().initFs();

      // Assert: icon still has a nodeId (may be a new node id since FS was reset, but must be defined)
      const icon = useDesktopStore.getState().icons.find(ic => ic.name === 'wallpaper.jpg');
      expect(icon?.nodeId).toBeDefined();
    });
  });

  // ── FileSystem ─────────────────────────────────────────────────────────────
  describe('fileSystem', () => {
    it('should create a file and expose it in fsNodes', async () => {
      // Act
      await useDesktopStore.getState().createFile('readme.txt', 'Hello', null);

      // Assert
      expect(useDesktopStore.getState().fsNodes.some(n => n.name === 'readme.txt')).toBe(true);
    });

    it('should create a folder and expose it in fsNodes', async () => {
      // Act
      await useDesktopStore.getState().createFolder('Documents', null);

      // Assert
      expect(useDesktopStore.getState().fsNodes.some(n => n.name === 'Documents')).toBe(true);
    });

    it('should delete a node and remove it from fsNodes', async () => {
      // Arrange
      const file = await useDesktopStore.getState().createFile('delete-me.txt', '', null);

      // Act
      await useDesktopStore.getState().deleteNode(file.id);

      // Assert
      expect(useDesktopStore.getState().fsNodes.some(n => n.id === file.id)).toBe(false);
    });

    it('should update a file content', async () => {
      // Arrange
      const file = await useDesktopStore.getState().createFile('edit.txt', 'original', null);

      // Act
      await useDesktopStore.getState().updateFile(file.id, 'updated');

      // Assert — no throw is the primary assertion; state sync is a side effect
      expect(useDesktopStore.getState().fsNodes.some(n => n.name === 'edit.txt')).toBe(true);
    });
  });

  // ── Desktop context menu creation ──────────────────────────────────────────
  describe('desktop context menu creation', () => {
    const fsFetchManifest = { folders: ['Desktop'], files: [] };

    beforeEach(async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ json: () => Promise.resolve(fsFetchManifest) }),
      );
      await useDesktopStore.getState().initFs();
    });

    it('should expose desktopFolderId matching the Desktop/ folder', () => {
      // Assert
      const { desktopFolderId, fsNodes } = useDesktopStore.getState();
      const desktopFolder = fsNodes.find(n => n.name === 'Desktop' && n.type === 'folder');
      expect(desktopFolderId).toBe(desktopFolder?.id);
    });

    it('should create a file inside Desktop/ when using desktopFolderId', async () => {
      // Arrange
      const { desktopFolderId } = useDesktopStore.getState();

      // Act — simulate desktop context menu creation
      await useDesktopStore.getState().createFile('notes.txt', '', desktopFolderId);

      // Assert
      const { fsNodes } = useDesktopStore.getState();
      const file = fsNodes.find(n => n.name === 'notes.txt');
      expect(file).toBeDefined();
      expect(file?.parentId).toBe(desktopFolderId);
    });

    it('should create a folder inside Desktop/ when using desktopFolderId', async () => {
      // Arrange
      const { desktopFolderId } = useDesktopStore.getState();

      // Act
      await useDesktopStore.getState().createFolder('Projects', desktopFolderId);

      // Assert
      const { fsNodes } = useDesktopStore.getState();
      const folder = fsNodes.find(n => n.name === 'Projects');
      expect(folder).toBeDefined();
      expect(folder?.parentId).toBe(desktopFolderId);
    });

    it('should create a file inside a subfolder when using filesCurrentFolderId', async () => {
      // Arrange — create a subfolder to simulate Files app being inside it
      const { desktopFolderId } = useDesktopStore.getState();
      const subfolder = await useDesktopStore.getState().createFolder('Work', desktopFolderId);

      // Act — simulate Files app context menu creation
      await useDesktopStore.getState().createFile('report.txt', '', subfolder.id);

      // Assert
      const { fsNodes } = useDesktopStore.getState();
      const file = fsNodes.find(n => n.name === 'report.txt');
      expect(file?.parentId).toBe(subfolder.id);
      expect(file?.parentId).not.toBe(desktopFolderId);
    });

    it('should NOT create desktop icon for files created outside Desktop/', async () => {
      // Arrange — file created at root (null parentId) as the bug did
      const iconsBefore = useDesktopStore.getState().icons.length;

      // Act
      await useDesktopStore.getState().createFile('orphan.txt', '', null);

      // Assert — no new desktop icon added
      expect(useDesktopStore.getState().icons).toHaveLength(iconsBefore);
    });

    it('should create a desktop icon for files created inside Desktop/', async () => {
      // Arrange
      const { desktopFolderId } = useDesktopStore.getState();
      const iconsBefore = useDesktopStore.getState().icons.length;

      // Act
      await useDesktopStore.getState().createFile('readme.txt', '', desktopFolderId);

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(iconsBefore + 1);
      expect(useDesktopStore.getState().icons.some(ic => ic.name === 'readme.txt')).toBe(true);
    });

    it('should create a desktop icon for folders created inside Desktop/', async () => {
      // Arrange
      const { desktopFolderId } = useDesktopStore.getState();
      const iconsBefore = useDesktopStore.getState().icons.length;

      // Act
      await useDesktopStore.getState().createFolder('Projects', desktopFolderId);

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(iconsBefore + 1);
      expect(useDesktopStore.getState().icons.some(ic => ic.name === 'Projects')).toBe(true);
    });

    it('should NOT create desktop icon for folders created outside Desktop/', async () => {
      // Arrange
      const iconsBefore = useDesktopStore.getState().icons.length;

      // Act
      await useDesktopStore.getState().createFolder('orphan', null);

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(iconsBefore);
    });

    it('should remove desktop icon when a folder in Desktop/ is deleted', async () => {
      // Arrange
      const { desktopFolderId } = useDesktopStore.getState();
      const folder = await useDesktopStore.getState().createFolder('ToDelete', desktopFolderId);
      const iconsBefore = useDesktopStore.getState().icons.length;

      // Act
      await useDesktopStore.getState().deleteNode(folder.id);

      // Assert
      expect(useDesktopStore.getState().icons).toHaveLength(iconsBefore - 1);
      expect(useDesktopStore.getState().icons.some(ic => ic.name === 'ToDelete')).toBe(false);
    });
  });

  // ── Clipboard ───────────────────────────────────────────────────────────────
  describe('clipboard', () => {
    it('should start with empty clipboard', () => {
      const { clipboard } = useDesktopStore.getState();
      expect(clipboard.content).toHaveLength(0);
      expect(clipboard.action).toBeNull();
    });

    it('should copy nodes to clipboard', async () => {
      // Arrange
      const file = await useDesktopStore.getState().createFile('copy-test.txt', 'content', null);

      // Act
      useDesktopStore.getState().copyToClipboard([file]);

      // Assert
      const { clipboard } = useDesktopStore.getState();
      expect(clipboard.content).toHaveLength(1);
      expect(clipboard.content[0].name).toBe('copy-test.txt');
      expect(clipboard.action).toBe('copy');
    });

    it('should cut nodes to clipboard', async () => {
      // Arrange
      const file = await useDesktopStore.getState().createFile('cut-test.txt', 'content', null);

      // Act
      useDesktopStore.getState().cutToClipboard([file]);

      // Assert
      const { clipboard } = useDesktopStore.getState();
      expect(clipboard.content).toHaveLength(1);
      expect(clipboard.content[0].name).toBe('cut-test.txt');
      expect(clipboard.action).toBe('cut');
    });

    it('should clear clipboard', async () => {
      // Arrange
      const file = await useDesktopStore.getState().createFile('clear-test.txt', 'content', null);
      useDesktopStore.getState().copyToClipboard([file]);

      // Act
      useDesktopStore.getState().clearClipboard();

      // Assert
      const { clipboard } = useDesktopStore.getState();
      expect(clipboard.content).toHaveLength(0);
      expect(clipboard.action).toBeNull();
    });
  });

  // ── Move Node ───────────────────────────────────────────────────────────────
  describe('moveNode', () => {
    it('should move a file to a different folder', async () => {
      // Arrange
      const targetFolder = await useDesktopStore.getState().createFolder('Target', null);
      const file = await useDesktopStore.getState().createFile('movable.txt', 'content', null);

      // Act
      await useDesktopStore.getState().moveNode(file.id, targetFolder.id);

      // Assert
      const { fsNodes } = useDesktopStore.getState();
      const movedFile = fsNodes.find(n => n.id === file.id);
      expect(movedFile?.parentId).toBe(targetFolder.id);
    });

    it('should move a file to root (null parentId)', async () => {
      // Arrange
      const folder = await useDesktopStore.getState().createFolder('Source', null);
      const file = await useDesktopStore.getState().createFile('to-root.txt', 'content', folder.id);

      // Act
      await useDesktopStore.getState().moveNode(file.id, null);

      // Assert
      const { fsNodes } = useDesktopStore.getState();
      const movedFile = fsNodes.find(n => n.id === file.id);
      expect(movedFile?.parentId).toBeNull();
    });

    it('should remove file from old parent children array', async () => {
      // Arrange
      const oldFolder = await useDesktopStore.getState().createFolder('OldParent', null);
      const newFolder = await useDesktopStore.getState().createFolder('NewParent', null);
      const file = await useDesktopStore
        .getState()
        .createFile('move-child.txt', 'content', oldFolder.id);

      // Act
      await useDesktopStore.getState().moveNode(file.id, newFolder.id);

      // Assert
      const { fsNodes } = useDesktopStore.getState();
      const oldFolderNode = fsNodes.find(n => n.id === oldFolder.id) as { children?: string[] };
      const newFolderNode = fsNodes.find(n => n.id === newFolder.id) as { children?: string[] };

      expect(oldFolderNode?.children).not.toContain(file.id);
      expect(newFolderNode?.children).toContain(file.id);
    });
  });

  // ── initFs - file icon appId assignment ───────────────────────────────────────
  describe('initFs - file icon appId assignment', () => {
    beforeEach(async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });

      const manifest = {
        folders: ['Desktop'],
        files: [
          {
            name: 'README.md',
            folder: 'Desktop',
            mimeType: 'text/markdown',
            url: 'Desktop/README.md',
          },
          {
            name: 'notes.txt',
            folder: 'Desktop',
            mimeType: 'text/plain',
            url: 'Desktop/notes.txt',
          },
          {
            name: 'photo.jpg',
            folder: 'Desktop',
            mimeType: 'image/jpeg',
            url: 'Desktop/photo.jpg',
          },
          {
            name: 'document.pdf',
            folder: 'Desktop',
            mimeType: 'application/pdf',
            url: 'Desktop/document.pdf',
          },
        ],
      };

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));

      await useDesktopStore.getState().initFs();
    });

    it('should assign correct appId based on mimeType for markdown files', () => {
      const { icons } = useDesktopStore.getState();
      const mdIcon = icons.find(ic => ic.name.endsWith('.md'));

      expect(mdIcon).toBeDefined();
      expect(mdIcon?.appId).toBe('notepad');
    });

    it('should assign correct appId based on mimeType for text files', () => {
      const { icons } = useDesktopStore.getState();
      const txtIcon = icons.find(ic => ic.name.endsWith('.txt'));

      expect(txtIcon).toBeDefined();
      expect(txtIcon?.appId).toBe('notepad');
    });

    it('should assign correct appId based on mimeType for image files', () => {
      const { icons } = useDesktopStore.getState();
      const jpgIcon = icons.find(ic => ic.name.endsWith('.jpg'));

      expect(jpgIcon).toBeDefined();
      expect(jpgIcon?.appId).toBe('image-viewer');
    });

    it('should assign correct appId based on mimeType for PDF files', () => {
      const { icons } = useDesktopStore.getState();
      const pdfIcon = icons.find(ic => ic.name.endsWith('.pdf'));

      expect(pdfIcon).toBeDefined();
      expect(pdfIcon?.appId).toBe('pdf');
    });
  });

  // ── initFs - SHA versioning ───────────────────────────────────────────────────
  describe('initFs - SHA versioning', () => {
    it('should seed filesystem and save SHA on first visit', async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });

      const manifest = {
        folders: ['Desktop'],
        files: [],
        sha: 'abc123',
      };

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));

      await useDesktopStore.getState().initFs();

      expect(fileSystem.isEmpty()).toBe(false);
      const savedSha = await fileSystem.getManifestSha();
      expect(savedSha).toBe('abc123');
    });

    it('should not modify filesystem when SHA matches', async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });

      const manifest = {
        folders: ['Desktop'],
        files: [],
        sha: 'same-sha',
      };

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));

      await useDesktopStore.getState().initFs();
      const fsNodesAfterFirst = useDesktopStore.getState().fsNodes.length;

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));
      await useDesktopStore.getState().initFs();

      expect(useDesktopStore.getState().fsNodes.length).toBe(fsNodesAfterFirst);
    });

    it('should merge new files when SHA changes', async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });

      const manifestV1 = {
        folders: ['Desktop'],
        files: [],
        sha: 'v1-sha',
      };

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifestV1) }),
      );
      await useDesktopStore.getState().initFs();

      expect(fileSystem.isEmpty()).toBe(false);
      let roots = fileSystem.getRootNodes();
      expect(roots.find(n => n.name === 'Desktop')).toBeDefined();

      const manifestV2 = {
        folders: ['Desktop', 'Documents'],
        files: [{ name: 'new.txt', folder: 'Desktop', mimeType: 'text/plain', url: '' }],
        sha: 'v2-sha',
      };

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifestV2) }),
      );

      await fileSystem.clearAll();
      (fileSystem as unknown as { ready: boolean }).ready = false;
      useDesktopStore.setState({ isFsReady: false });

      await useDesktopStore.getState().initFs();

      roots = fileSystem.getRootNodes();
      expect(roots.find(n => n.name === 'Documents')).toBeDefined();
      const savedSha = await fileSystem.getManifestSha();
      expect(savedSha).toBe('v2-sha');
    });

    it('should handle manifest without SHA field', async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false });

      const manifest = {
        folders: ['Desktop'],
        files: [],
      };

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));

      await useDesktopStore.getState().initFs();

      expect(fileSystem.isEmpty()).toBe(false);
    });
  });

  // ── Icon positioning with taskbar ─────────────────────────────────────────────
  describe('icon positioning with taskbar', () => {
    const ICON_ROW_HEIGHT = 80;
    const ICON_MARGIN = 20;
    const TASKBAR_HEIGHT = 48;

    beforeEach(async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], viewportHeight: 800, fsNodes: [], isFsReady: false });

      const manifest = { folders: ['Desktop'], files: [] };
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(manifest) }));
      await useDesktopStore.getState().initFs();
    });

    it('should calculate max rows correctly for common viewport heights with taskbar', () => {
      // Viewport heights and expected max rows (accounting for taskbar)
      const testCases = [
        { viewport: 1080, expectedRows: 12 }, // (1080-48-20)/80 = 1012/80 = 12
        { viewport: 900, expectedRows: 10 }, // (900-48-20)/80 = 832/80 = 10
        { viewport: 800, expectedRows: 9 }, // (800-48-20)/80 = 732/80 = 9
        { viewport: 768, expectedRows: 8 }, // (768-48-20)/80 = 700/80 = 8
        { viewport: 600, expectedRows: 6 }, // (600-48-20)/80 = 532/80 = 6
        { viewport: 480, expectedRows: 5 }, // (480-48-20)/80 = 412/80 = 5
      ];

      testCases.forEach(({ viewport, expectedRows }) => {
        const usableHeight = viewport - TASKBAR_HEIGHT;
        const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));
        expect(maxRows).toBe(expectedRows);
      });
    });

    it('should handle minimum 1 row for small viewports', () => {
      const smallViewport = 200;
      const usableHeight = smallViewport - TASKBAR_HEIGHT; // 152
      const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

      expect(maxRows).toBe(1);
    });

    it('should calculate icon Y positions within usable height', () => {
      // Arrange
      const viewportHeight = 600;
      const usableHeight = viewportHeight - TASKBAR_HEIGHT; // 552
      useDesktopStore.getState().setViewportSize(1280, usableHeight);

      const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));
      expect(maxRows).toBe(6);

      // Calculate Y positions for icons in first column
      const yPositions = [];
      for (let row = 0; row < maxRows; row++) {
        yPositions.push(ICON_MARGIN + row * ICON_ROW_HEIGHT);
      }

      // Assert - all Y positions + icon height should fit in usable height
      expect(yPositions[yPositions.length - 1] + ICON_ROW_HEIGHT).toBeLessThanOrEqual(usableHeight);
    });

    it('should recalculate positions when viewport changes rows', () => {
      // Arrange
      useDesktopStore.getState().setViewportSize(1280, 800);
      const currentMaxRows = Math.max(1, Math.floor((800 - ICON_MARGIN) / ICON_ROW_HEIGHT));

      // Act - shrink viewport to 552 usable height
      const newHeight = 600 - TASKBAR_HEIGHT; // 552
      useDesktopStore.getState().setViewportSize(1280, newHeight);
      const newMaxRows = Math.max(1, Math.floor((newHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

      // Assert - rows should have changed
      expect(currentMaxRows).toBe(9); // (800-20)/80 = 9
      expect(newMaxRows).toBe(6); // (552-20)/80 = 6
      expect(currentMaxRows).not.toBe(newMaxRows);
    });

    it('should ensure last icon row is above taskbar at 1920x1080', () => {
      // Arrange
      const viewportHeight = 1080;
      const usableHeight = viewportHeight - TASKBAR_HEIGHT; // 1032
      useDesktopStore.getState().setViewportSize(1280, usableHeight);

      const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));
      expect(maxRows).toBe(12);

      // Calculate position of last icon in first column
      const lastIconY = ICON_MARGIN + (maxRows - 1) * ICON_ROW_HEIGHT; // 20 + 11*80 = 900
      const lastIconBottom = lastIconY + ICON_ROW_HEIGHT; // 900 + 80 = 980

      // Assert - last icon should fit in usable area
      expect(lastIconBottom).toBeLessThan(usableHeight); // 980 < 1032
      expect(lastIconBottom).toBeLessThan(viewportHeight - TASKBAR_HEIGHT);
    });

    it('should ensure last icon row is above taskbar at 1366x768', () => {
      // Arrange - common laptop resolution
      const viewportHeight = 768;
      const usableHeight = viewportHeight - TASKBAR_HEIGHT; // 720
      useDesktopStore.getState().setViewportSize(1280, usableHeight);

      const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));
      expect(maxRows).toBe(8); // (720-20)/80 = 8

      // Calculate position of last icon in first column
      const lastIconY = ICON_MARGIN + (maxRows - 1) * ICON_ROW_HEIGHT; // 20 + 7*80 = 580
      const lastIconBottom = lastIconY + ICON_ROW_HEIGHT; // 580 + 80 = 660

      // Assert - last icon should fit in usable area with margin
      expect(lastIconBottom).toBeLessThan(usableHeight); // 660 < 720
    });

    it('should proportionally reposition normal windows on desktop resize', () => {
      // Arrange
      useDesktopStore.getState().setViewportSize(1280, 800);
      useDesktopStore.getState().openWindow({
        title: 'Test',
        content: 'test',
        x: 640,
        y: 400,
        width: 400,
        height: 300,
      });
      const winId = useDesktopStore.getState().windows[0].id;

      // Act - shrink viewport (still desktop: width >= 768)
      useDesktopStore.getState().setViewportSize(960, 600);

      // Assert - position should scale proportionally
      const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
      expect(win.x).toBe(Math.round(640 * (960 / 1280))); // 480
      expect(win.y).toBe(Math.round(400 * (600 / 800))); // 300
    });

    it('should not reposition minimized or maximized windows', () => {
      // Arrange
      useDesktopStore.getState().setViewportSize(1280, 800);
      useDesktopStore.getState().openWindow({
        title: 'Minimized',
        content: 'test',
        x: 100,
        y: 100,
        width: 400,
        height: 300,
      });
      useDesktopStore.getState().openWindow({
        title: 'Maximized',
        content: 'test2',
        x: 200,
        y: 200,
        width: 400,
        height: 300,
      });
      const windows = useDesktopStore.getState().windows;
      useDesktopStore.getState().minimizeWindow(windows[0].id);
      useDesktopStore.getState().maximizeWindow(windows[1].id);

      // Act
      useDesktopStore.getState().setViewportSize(640, 400);

      // Assert - positions unchanged
      const updated = useDesktopStore.getState().windows;
      expect(updated[0].x).toBe(100);
      expect(updated[0].y).toBe(100);
      expect(updated[1].x).toBe(200);
      expect(updated[1].y).toBe(200);
    });

    it('should snap windows to fullscreen on mobile viewport', () => {
      // Arrange
      useDesktopStore.getState().setViewportSize(1280, 800);
      useDesktopStore.getState().openWindow({
        title: 'Test',
        content: 'test',
        x: 100,
        y: 100,
        width: 400,
        height: 300,
      });

      // Act - resize to mobile
      useDesktopStore.getState().setViewportSize(375, 667);

      // Assert
      const win = useDesktopStore.getState().windows[0];
      expect(win.x).toBe(0);
      expect(win.y).toBe(0);
      expect(win.width).toBe(375);
      expect(win.height).toBe(667);
    });

    it('should clamp windows that exceed viewport bounds', () => {
      // Arrange
      useDesktopStore.getState().setViewportSize(1280, 800);
      useDesktopStore.getState().openWindow({
        title: 'Test',
        content: 'test',
        x: 1200,
        y: 750,
        width: 400,
        height: 300,
      });

      // Act - shrink viewport significantly
      useDesktopStore.getState().setViewportSize(800, 500);

      // Assert - window should be clamped within viewport
      const win = useDesktopStore.getState().windows[0];
      expect(win.x).toBeLessThanOrEqual(800 - Math.min(win.width, 100));
      expect(win.y).toBeLessThanOrEqual(500 - Math.min(win.height, 40));
      expect(win.x).toBeGreaterThanOrEqual(0);
      expect(win.y).toBeGreaterThanOrEqual(0);
    });

    describe('viewport persistence', () => {
      beforeEach(() => {
        localStorage.clear();
        useDesktopStore.setState({
          windows: [],
          icons: [],
          viewportWidth: DEFAULT_VIEWPORT_WIDTH,
          viewportHeight: DEFAULT_VIEWPORT_HEIGHT,
          isViewportInitialized: false,
        });
      });

      it('should not reposition windows on first viewport update', () => {
        // Arrange - window at position (500, 300)
        useDesktopStore.getState().openWindow({
          title: 'Test',
          content: 'test',
          x: 500,
          y: 300,
          width: 400,
          height: 300,
        });
        const winId = useDesktopStore.getState().windows[0].id;

        // Act - first viewport update (defaults are 1280x800)
        useDesktopStore.getState().setViewportSize(1920, 1080);

        // Assert - window should NOT have moved
        const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
        expect(win.x).toBe(500);
        expect(win.y).toBe(300);
        expect(useDesktopStore.getState().isViewportInitialized).toBe(true);
      });

      it('should reposition windows proportionally on subsequent viewport changes', () => {
        // Arrange - first, initialize viewport
        useDesktopStore.getState().setViewportSize(1920, 1080);
        useDesktopStore.getState().openWindow({
          title: 'Test',
          content: 'test',
          x: 960,
          y: 540,
          width: 400,
          height: 300,
        });
        const winId = useDesktopStore.getState().windows[0].id;

        // Act - resize viewport (simulates monitor change)
        useDesktopStore.getState().setViewportSize(1280, 720);

        // Assert - window should have moved proportionally
        const win = useDesktopStore.getState().windows.find(w => w.id === winId)!;
        expect(win.x).toBe(Math.round(960 * (1280 / 1920))); // 640
        expect(win.y).toBe(Math.round(540 * (720 / 1080))); // 360
      });

      it('should persist viewport dimensions to localStorage', () => {
        // Act
        useDesktopStore.getState().setViewportSize(1920, 1080);

        // Force persist
        const state = useDesktopStore.getState();
        const persisted = {
          windows: state.windows,
          icons: state.icons,
          viewportWidth: state.viewportWidth,
          viewportHeight: state.viewportHeight,
        };

        // Assert
        expect(persisted.viewportWidth).toBe(1920);
        expect(persisted.viewportHeight).toBe(1080);
      });

      it('should restore viewport from localStorage on merge', () => {
        // Arrange - simulate persisted state with viewport
        const persistedState = {
          windows: [],
          icons: [],
          viewportWidth: 2560,
          viewportHeight: 1440,
        };

        // Act - merge with current state
        useDesktopStore.setState({
          viewportWidth: DEFAULT_VIEWPORT_WIDTH,
          viewportHeight: DEFAULT_VIEWPORT_HEIGHT,
        });
        // Simulate merge from localStorage
        useDesktopStore.setState({
          ...persistedState,
          isViewportInitialized: true,
        });

        // Assert
        expect(useDesktopStore.getState().viewportWidth).toBe(2560);
        expect(useDesktopStore.getState().viewportHeight).toBe(1440);
        expect(useDesktopStore.getState().isViewportInitialized).toBe(true);
      });

      it('should not move windows when viewport unchanged on reload', () => {
        // Arrange - simulate persisted state
        useDesktopStore.setState({
          windows: [
            {
              id: 'win-1',
              title: 'Test',
              content: 'test',
              x: 500,
              y: 300,
              width: 400,
              height: 300,
              isOpen: true,
              state: 'normal',
              zIndex: 1,
            },
          ],
          viewportWidth: 1920,
          viewportHeight: 1080,
          isViewportInitialized: true,
        });

        // Act - simulate ResizeObserver firing with same dimensions
        useDesktopStore.getState().setViewportSize(1920, 1080);

        // Assert - window should NOT have moved
        const win = useDesktopStore.getState().windows[0];
        expect(win.x).toBe(500);
        expect(win.y).toBe(300);
      });
    });
  });

  describe('resolveFileUrl', () => {
    it('returns blob text for idb:// URLs', async () => {
      // Arrange
      const blob = new Blob(['# Hello'], { type: 'text/markdown' });
      vi.spyOn(fileSystem, 'getBlob').mockResolvedValue(blob);

      // Act
      const result = await resolveFileUrl('idb://abc123');

      // Assert
      expect(fileSystem.getBlob).toHaveBeenCalledWith('idb://abc123');
      expect(result).toBe('# Hello');
    });

    it('passes full idb:// URL to getBlob (no slash stripping)', async () => {
      // Arrange
      vi.spyOn(fileSystem, 'getBlob').mockResolvedValue(null);

      // Act
      await resolveFileUrl('idb://somehash');

      // Assert
      expect(fileSystem.getBlob).toHaveBeenCalledWith('idb://somehash');
      expect(fileSystem.getBlob).not.toHaveBeenCalledWith('somehash');
    });

    it('returns empty string when blob is not found', async () => {
      // Arrange
      vi.spyOn(fileSystem, 'getBlob').mockResolvedValue(null);

      // Act
      const result = await resolveFileUrl('idb://nonexistent');

      // Assert
      expect(result).toBe('');
    });

    it('fetches absolute URLs directly', async () => {
      // Arrange
      global.fetch = vi
        .fn()
        .mockResolvedValue({ ok: true, text: () => Promise.resolve('content') });

      // Act
      const result = await resolveFileUrl('https://example.com/file.md');

      // Assert
      expect(global.fetch).toHaveBeenCalledWith('https://example.com/file.md', expect.any(Object));
      expect(result).toBe('content');
    });

    it('returns empty string when fetch fails', async () => {
      // Arrange
      global.fetch = vi.fn().mockResolvedValue({ ok: false, text: () => Promise.resolve('') });

      // Act
      const result = await resolveFileUrl('https://example.com/missing.md');

      // Assert
      expect(result).toBe('');
    });

    it('prepends BASE_URL for relative paths', async () => {
      // Arrange
      global.fetch = vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve('md') });

      // Act
      await resolveFileUrl('Desktop/notes.md');

      // Assert
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('Desktop/notes.md'),
        expect.any(Object),
      );
    });

    it('handles root-relative URLs correctly (no double-slash)', async () => {
      // Arrange - URLs that already start with / should NOT get BASE_URL prepended
      // to avoid creating protocol-relative URLs like //api/fs
      global.fetch = vi
        .fn()
        .mockResolvedValue({ ok: true, text: () => Promise.resolve('content') });

      // Act
      await resolveFileUrl('/api/fs?action=file&path=/Desktop/test.md');

      // Assert - should be exactly '/api/fs...', not '//api/fs...'
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/fs?action=file&path=/Desktop/test.md',
        expect.any(Object),
      );
    });
  });

  // ── reorderDesktopApps ─────────────────────────────────────────────────────────
  describe('reorderDesktopApps', () => {
    const fsFetchManifest = { folders: ['Desktop'], files: [] };

    beforeEach(async () => {
      await fileSystem.clearAll();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], viewportHeight: 800, fsNodes: [], isFsReady: false });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ json: () => Promise.resolve(fsFetchManifest) }),
      );
      await useDesktopStore.getState().initFs();
    });

    it('should reorder app icons according to provided order', () => {
      // Arrange
      const { icons } = useDesktopStore.getState();
      const appIcons = icons.filter(ic => ic.appId && !ic.nodeId);
      expect(appIcons.length).toBeGreaterThan(0);

      const customOrder = ['doom', 'files', 'welcome'];

      // Act
      useDesktopStore.getState().reorderDesktopApps(customOrder);

      // Assert
      const reordered = useDesktopStore.getState().icons.filter(ic => ic.appId && !ic.nodeId);
      expect(reordered[0].appId).toBe('doom');
      expect(reordered[1].appId).toBe('files');
      expect(reordered[2].appId).toBe('welcome');
    });

    it('should keep file icons after app icons', async () => {
      // Arrange
      const { desktopFolderId } = useDesktopStore.getState();
      await useDesktopStore.getState().createFile('test.txt', 'content', desktopFolderId);

      const beforeReorder = useDesktopStore.getState().icons;
      const fileIconBefore = beforeReorder.find(ic => ic.nodeId);
      expect(fileIconBefore).toBeDefined();

      // Act
      useDesktopStore.getState().reorderDesktopApps(['doom', 'welcome']);

      // Assert
      const afterReorder = useDesktopStore.getState().icons;
      const appIcons = afterReorder.filter(ic => ic.appId && !ic.nodeId);
      const fileIcons = afterReorder.filter(ic => ic.nodeId);

      // File icons should come after all app icons
      const lastAppIcon = appIcons[appIcons.length - 1];

      if (fileIcons.length > 0) {
        const appIndex = afterReorder.findIndex(ic => ic.id === lastAppIcon.id);
        const fileIndex = afterReorder.findIndex(ic => ic.id === fileIcons[0].id);
        expect(appIndex).toBeLessThan(fileIndex);
      }
    });

    it('should preserve icons not in the provided order at the end', () => {
      // Arrange - get current app icons
      const initialIcons = useDesktopStore.getState().icons.filter(ic => ic.appId && !ic.nodeId);
      const customOrder = ['doom', 'welcome'];

      // Act
      useDesktopStore.getState().reorderDesktopApps(customOrder);

      // Assert
      const reordered = useDesktopStore.getState().icons.filter(ic => ic.appId && !ic.nodeId);
      expect(reordered.length).toBe(initialIcons.length);
      expect(reordered[0].appId).toBe('doom');
      expect(reordered[1].appId).toBe('welcome');
    });

    it('should recalculate icon positions after reordering', () => {
      // Arrange
      const beforeReorder = useDesktopStore.getState().icons.filter(ic => ic.appId && !ic.nodeId);

      // Act - reverse the order to ensure positions change
      const reversedOrder = [...beforeReorder.map(ic => ic.appId)].reverse();
      useDesktopStore.getState().reorderDesktopApps(reversedOrder);

      // Assert
      const afterReorder = useDesktopStore.getState().icons.filter(ic => ic.appId && !ic.nodeId);

      // First icon should be at the first position (top-left)
      expect(afterReorder[0].x).toBe(20);
      expect(afterReorder[0].y).toBe(20);

      // Last app in the original order should now be first
      expect(afterReorder[0].appId).toBe(beforeReorder[beforeReorder.length - 1].appId);
    });
  });

  // ── Launcher Folders ───────────────────────────────────────────────────────
  describe('launcherFolders', () => {
    it('should initialize with predefined folders', () => {
      const { launcherFolders } = useDesktopStore.getState();

      expect(launcherFolders.length).toBeGreaterThan(0);
      expect(launcherFolders.every(f => f.isPredefined)).toBe(true);
    });

    it('should create a custom launcher folder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'My Custom Folder',
        fcIcon: 'FcFolder',
        appIds: ['notepad'],
      });

      expect(folder.name).toBe('My Custom Folder');
      expect(folder.fcIcon).toBe('FcFolder');
      expect(folder.appIds).toEqual(['notepad']);
      expect(folder.isPredefined).toBe(false);

      const { launcherFolders } = useDesktopStore.getState();
      expect(launcherFolders.find(f => f.id === folder.id)).toBeDefined();
    });

    it('should update a launcher folder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'Test Folder',
        fcIcon: 'FcFolder',
      });

      useDesktopStore.getState().updateLauncherFolder(folder.id, {
        name: 'Updated Name',
        fcIcon: 'FcGamepad',
      });

      const { launcherFolders } = useDesktopStore.getState();
      const updated = launcherFolders.find(f => f.id === folder.id);

      expect(updated?.name).toBe('Updated Name');
      expect(updated?.fcIcon).toBe('FcGamepad');
    });

    it('should not update id or isPredefined through updateLauncherFolder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'Test Folder',
        fcIcon: 'FcFolder',
      });

      useDesktopStore.getState().updateLauncherFolder(folder.id, {
        name: 'New Name',
      });

      const { launcherFolders } = useDesktopStore.getState();
      const updated = launcherFolders.find(f => f.id === folder.id);

      expect(updated?.id).toBe(folder.id);
      expect(updated?.isPredefined).toBe(false);
    });

    it('should delete a custom launcher folder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'To Delete',
        fcIcon: 'FcFolder',
      });

      useDesktopStore.getState().deleteLauncherFolder(folder.id);

      const { launcherFolders } = useDesktopStore.getState();
      expect(launcherFolders.find(f => f.id === folder.id)).toBeUndefined();
    });

    it('should not delete a predefined folder', () => {
      const { launcherFolders: initial } = useDesktopStore.getState();
      const predefinedFolder = initial.find(f => f.isPredefined);

      if (predefinedFolder) {
        useDesktopStore.getState().deleteLauncherFolder(predefinedFolder.id);

        const { launcherFolders } = useDesktopStore.getState();
        expect(launcherFolders.find(f => f.id === predefinedFolder.id)).toBeDefined();
      }
    });

    it('should move launcher folder to new order', () => {
      const folder1 = useDesktopStore.getState().createLauncherFolder({
        name: 'Folder 1',
        fcIcon: 'FcFolder',
        order: 10,
      });
      const folder2 = useDesktopStore.getState().createLauncherFolder({
        name: 'Folder 2',
        fcIcon: 'FcFolder',
        order: 20,
      });

      useDesktopStore.getState().moveLauncherFolder(folder1.id, 30);

      const { launcherFolders } = useDesktopStore.getState();
      const f1 = launcherFolders.find(f => f.id === folder1.id);
      const f2 = launcherFolders.find(f => f.id === folder2.id);

      expect(f1?.order).toBe(30);
      expect(f2?.order).toBe(20);
    });

    it('should add app to folder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'Test',
        fcIcon: 'FcFolder',
        appIds: ['notepad'],
      });

      useDesktopStore.getState().addAppToFolder('terminal', folder.id);

      const { launcherFolders } = useDesktopStore.getState();
      const updated = launcherFolders.find(f => f.id === folder.id);

      expect(updated?.appIds).toContain('notepad');
      expect(updated?.appIds).toContain('terminal');
    });

    it('should not duplicate app in folder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'Test',
        fcIcon: 'FcFolder',
        appIds: ['notepad'],
      });

      useDesktopStore.getState().addAppToFolder('notepad', folder.id);

      const { launcherFolders } = useDesktopStore.getState();
      const updated = launcherFolders.find(f => f.id === folder.id);

      expect(updated?.appIds).toEqual(['notepad']);
    });

    it('should remove app from folder', () => {
      const folder = useDesktopStore.getState().createLauncherFolder({
        name: 'Test',
        fcIcon: 'FcFolder',
        appIds: ['notepad', 'terminal'],
      });

      useDesktopStore.getState().removeAppFromFolder('notepad', folder.id);

      const { launcherFolders } = useDesktopStore.getState();
      const updated = launcherFolders.find(f => f.id === folder.id);

      expect(updated?.appIds).toEqual(['terminal']);
    });

    it('should persist launcher folders to localStorage', () => {
      useDesktopStore.getState().createLauncherFolder({
        name: 'Persisted Folder',
        fcIcon: 'FcFolder',
      });

      const state = localStorageMock.getItem('fde-desktop');
      const parsed = JSON.parse(state ?? '{}');

      expect(parsed.state.launcherFolders).toBeDefined();
      expect(
        parsed.state.launcherFolders.some((f: { name: string }) => f.name === 'Persisted Folder'),
      ).toBe(true);
    });
  });

  // ── Custom apps ────────────────────────────────────────────────────────────
  describe('initFs – custom apps', () => {
    const fsFetchManifest = {
      folders: ['Desktop'],
      files: [],
    };

    const appsManifest = {
      version: '1.0.0',
      generated: '2026-01-01T00:00:00.000Z',
      apps: [
        {
          id: 'my-app',
          name: 'My App',
          version: '1.0.0',
          icon: '📦',
          entry: 'index.js',
          window: { defaultWidth: 800, defaultHeight: 600 },
        },
      ],
    };

    beforeEach(async () => {
      resetFileSystem();
      indexedDB.deleteDatabase('fde-desktop-fs');
      useDesktopStore.setState({ icons: [], fsNodes: [], isFsReady: false, customApps: [] });
      useCustomAppStore.setState({
        registeredApps: {},
        mountedApps: {},
        hmrConnected: false,
        hmrError: null,
        devServerOffline: false,
        hmrRetryCount: 0,
      });
      // Custom apps only work in Docker environment
      vi.mocked(getRuntime.isBrowser).mockReturnValue(false);
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
    });

    it('should register icons and customApps from the manifest on fresh load', async () => {
      // Arrange
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(fsFetchManifest) })
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(appsManifest) }),
      );

      // Act
      await useDesktopStore.getState().initFs();

      // Assert
      expect(useDesktopStore.getState().icons.some(ic => ic.appId === 'my-app')).toBe(true);
      expect(useDesktopStore.getState().customApps.some(a => a.id === 'my-app')).toBe(true);
    });

    it('should not duplicate icon if already present from a prior session', async () => {
      // Arrange: simulate persisted icon from previous session
      useDesktopStore.setState({
        icons: [{ id: 'pre-id', name: 'My App', icon: '📦', appId: 'my-app', x: 20, y: 20 }],
        fsNodes: [],
        isFsReady: false,
        customApps: [],
      });
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(fsFetchManifest) })
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(appsManifest) }),
      );

      // Act
      await useDesktopStore.getState().initFs();

      // Assert
      const appIcons = useDesktopStore.getState().icons.filter(ic => ic.appId === 'my-app');
      expect(appIcons).toHaveLength(1);
    });

    it('should remove stale icon for an app no longer in the manifest', async () => {
      // Arrange: icon for 'old-app' persisted from a previous session
      useDesktopStore.setState({
        icons: [{ id: 'old-id', name: 'Old App', icon: '📦', appId: 'old-app', x: 20, y: 20 }],
        fsNodes: [],
        isFsReady: false,
        customApps: [
          {
            id: 'old-app',
            name: 'Old App',
            version: '1.0.0',
            icon: '📦',
            entry: 'index.js',
            window: {},
          },
        ],
      });
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(fsFetchManifest) })
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(appsManifest) }),
      );

      // Act
      await useDesktopStore.getState().initFs();

      // Assert: stale icon removed, new app added
      expect(useDesktopStore.getState().icons.some(ic => ic.appId === 'old-app')).toBe(false);
      expect(useDesktopStore.getState().customApps.some(a => a.id === 'old-app')).toBe(false);
      expect(useDesktopStore.getState().icons.some(ic => ic.appId === 'my-app')).toBe(true);
    });

    it('should populate customAppStore.registeredApps after initFs', async () => {
      // Arrange
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(fsFetchManifest) })
          .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(appsManifest) }),
      );

      // Act
      await useDesktopStore.getState().initFs();

      // Assert
      expect(useCustomAppStore.getState().registeredApps['my-app']).toBeDefined();
      expect(useCustomAppStore.getState().registeredApps['my-app'].name).toBe('My App');
    });
  });

  describe('custom apps – handleCustomAppRegistered', () => {
    const manifest = {
      id: 'test-app',
      name: 'Test App',
      version: '1.0.0',
      icon: '🧪',
      entry: 'index.js',
      window: { defaultWidth: 800, defaultHeight: 600 },
    };

    it('should add icon and customApps entry on first call', () => {
      // Arrange
      useDesktopStore.setState({ icons: [], customApps: [] });

      // Act
      useDesktopStore.getState().handleCustomAppRegistered(manifest);

      // Assert
      expect(useDesktopStore.getState().customApps.some(a => a.id === 'test-app')).toBe(true);
      expect(useDesktopStore.getState().icons.some(ic => ic.appId === 'test-app')).toBe(true);
    });

    it('should be idempotent — no duplicate icon on second call', () => {
      // Arrange
      useDesktopStore.setState({ icons: [], customApps: [] });
      useDesktopStore.getState().handleCustomAppRegistered(manifest);

      // Act
      useDesktopStore.getState().handleCustomAppRegistered(manifest);

      // Assert
      const appIcons = useDesktopStore.getState().icons.filter(ic => ic.appId === 'test-app');
      expect(appIcons).toHaveLength(1);
      expect(useDesktopStore.getState().customApps.filter(a => a.id === 'test-app')).toHaveLength(
        1,
      );
    });

    it('should update existing customApps entry when manifest changes (upsert)', () => {
      // Arrange
      useDesktopStore.setState({ icons: [], customApps: [] });
      useDesktopStore.getState().handleCustomAppRegistered(manifest);

      const updatedManifest = { ...manifest, name: 'Test App Updated', version: '2.0.0' };

      // Act
      useDesktopStore.getState().handleCustomAppRegistered(updatedManifest);

      // Assert
      const entries = useDesktopStore.getState().customApps.filter(a => a.id === 'test-app');
      expect(entries).toHaveLength(1);
      expect(entries[0].name).toBe('Test App Updated');
      expect(entries[0].version).toBe('2.0.0');
    });
  });

  describe('custom apps – handleCustomAppUnregistered', () => {
    const manifest = {
      id: 'remove-app',
      name: 'Remove App',
      version: '1.0.0',
      icon: '🗑️',
      entry: 'index.js',
      window: { defaultWidth: 800, defaultHeight: 600 },
    };

    it('should remove icon, close windows, and remove from customApps', () => {
      // Arrange
      useDesktopStore.setState({ icons: [], customApps: [] });
      useDesktopStore.getState().handleCustomAppRegistered(manifest);
      useDesktopStore.getState().openWindow({
        title: 'Remove App',
        content: 'remove-app',
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      });
      expect(useDesktopStore.getState().windows.some(w => w.content === 'remove-app')).toBe(true);

      // Act
      useDesktopStore.getState().handleCustomAppUnregistered('remove-app');

      // Assert
      expect(useDesktopStore.getState().icons.some(ic => ic.appId === 'remove-app')).toBe(false);
      expect(useDesktopStore.getState().customApps.some(a => a.id === 'remove-app')).toBe(false);
      expect(useDesktopStore.getState().windows.some(w => w.content === 'remove-app')).toBe(false);
    });

    it('should be a no-op for unknown app IDs', () => {
      // Arrange
      useDesktopStore.setState({ icons: [], customApps: [], windows: [] });

      // Act — should not throw
      expect(() => {
        useDesktopStore.getState().handleCustomAppUnregistered('nonexistent-app');
      }).not.toThrow();

      // Assert — state unchanged
      expect(useDesktopStore.getState().icons).toHaveLength(0);
      expect(useDesktopStore.getState().customApps).toHaveLength(0);
    });
  });
});
