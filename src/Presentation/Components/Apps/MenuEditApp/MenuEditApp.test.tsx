import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

vi.mock('react-i18next', () => ({
  useTranslation: (namespace: string) => ({
    t: (key: string, fallback?: string) => {
      const menueditTranslations: Record<string, string> = {
        title: 'Edit Launcher',
        newFolder: 'New Folder',
        predefined: 'Predefined',
        rename: 'Rename',
        delete: 'Delete',
        predefinedFolders: 'Predefined Folders',
        customFolders: 'Custom Folders',
        availableApps: 'Available Apps',
        clickToAdd: 'Click to add to folder',
        addFolder: 'Add folder',
        instructions: 'Right-click to remove apps from folders.',
      };
      const appsTranslations: Record<string, string> = {
        'folders.socialLinks': 'Social Links',
        'folders.office': 'Office and media',
        'folders.programming': 'Programming',
        'folders.games': 'Games',
      };
      if (namespace === 'menuedit') {
        return menueditTranslations[key] ?? fallback ?? key;
      }
      if (namespace === 'apps') {
        return appsTranslations[key] ?? fallback ?? key;
      }
      return key;
    },
  }),
}));

vi.mock('@presentation/Hooks/useFcIcon', () => ({
  useFcIconElement: (name: string) => <span data-testid={`icon-${name}`} />,
}));

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useDesktopStore } = await import('@presentation/Store/desktopStore');
const MenuEditApp = (await import('./MenuEditApp')).default;
const { useMenuEditStore } = await import('./menuEditStore');

const mockWindow = createMockWindowEntity({ content: 'menuedit' });

describe('MenuEditApp', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
  });

  it('should display predefined folders section', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });
    expect(screen.getByText('Predefined Folders')).toBeInTheDocument();
  });

  it('should display custom folders section when there are custom folders', () => {
    useDesktopStore.getState().createLauncherFolder({
      name: 'Test Folder',
      fcIcon: 'FcFolder',
    });
    render(<MenuEditApp window={mockWindow} />, { wrapper });
    expect(screen.getByText('Custom Folders')).toBeInTheDocument();
  });

  it('should display available apps section', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });
    expect(screen.getByText('Available Apps')).toBeInTheDocument();
  });

  it('should have add folder button', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });
    expect(screen.getByLabelText('Add folder')).toBeInTheDocument();
  });

  it('should create a new folder when add button is clicked', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });

    const addBtn = screen.getByLabelText('Add folder');
    fireEvent.click(addBtn);

    const folders = useDesktopStore.getState().launcherFolders;
    const customFolder = folders.find(f => !f.isPredefined);
    expect(customFolder).toBeDefined();
  });

  it('should display predefined folder names', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });

    const folders = useDesktopStore.getState().launcherFolders;
    folders
      .filter(f => f.isPredefined)
      .forEach(folder => {
        expect(screen.getByText(folder.name)).toBeInTheDocument();
      });
  });

  it('should show (Predefined) label for predefined folders', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });
    const predefinedLabels = screen.getAllByText('(Predefined)');
    expect(predefinedLabels.length).toBeGreaterThanOrEqual(1);
  });

  it('should display instructions', () => {
    render(<MenuEditApp window={mockWindow} />, { wrapper });
    expect(screen.getByText('Right-click to remove apps from folders.')).toBeInTheDocument();
  });

  it('should call notifyReady on mount', () => {
    const notifyReady = vi.fn();
    render(<MenuEditApp window={mockWindow} notifyReady={notifyReady} />, { wrapper });
    expect(notifyReady).toHaveBeenCalled();
  });

  describe('useCloseInterceptor integration', () => {
    it('should register a close interceptor on mount', async () => {
      const { getCloseInterceptor } = await import('@presentation/Hooks/useCloseInterceptor');

      render(<MenuEditApp window={mockWindow} />, { wrapper });

      const interceptor = getCloseInterceptor(mockWindow.id!);
      expect(interceptor).toBeDefined();
    });

    it('should return true from interceptor when no changes', async () => {
      const { getCloseInterceptor } = await import('@presentation/Hooks/useCloseInterceptor');

      render(<MenuEditApp window={mockWindow} />, { wrapper });

      await act(async () => {});

      const interceptor = getCloseInterceptor(mockWindow.id!);
      const result = interceptor?.();

      expect(result).toBe(true);
    });

    it('should return false from interceptor when folders have been modified', async () => {
      const { getCloseInterceptor } = await import('@presentation/Hooks/useCloseInterceptor');

      render(<MenuEditApp window={mockWindow} />, { wrapper });

      useDesktopStore.getState().createLauncherFolder({
        name: 'Test Folder',
        fcIcon: 'FcFolder',
      });

      await act(async () => {});

      const interceptor = getCloseInterceptor(mockWindow.id!);
      const result = interceptor?.();

      expect(result).toBe(false);
    });

    it('should revert folders to snapshot when onDiscard is called', async () => {
      const { getCloseInterceptor } = await import('@presentation/Hooks/useCloseInterceptor');
      const { useCloseModalStore } = await import('@presentation/Store/closeModalStore');

      const initialCount = useDesktopStore
        .getState()
        .launcherFolders.filter(f => !f.isPredefined).length;

      render(<MenuEditApp window={mockWindow} />, { wrapper });

      useDesktopStore.getState().createLauncherFolder({
        name: 'Test Folder',
        fcIcon: 'FcFolder',
      });

      await act(async () => {});

      const interceptor = getCloseInterceptor(mockWindow.id!);
      interceptor?.();

      await act(async () => {
        useCloseModalStore.getState().onDiscard?.();
      });

      const finalCount = useDesktopStore
        .getState()
        .launcherFolders.filter(f => !f.isPredefined).length;
      expect(finalCount).toBe(initialCount);
    });

    it('should update snapshot when onSave is called', async () => {
      const { getCloseInterceptor } = await import('@presentation/Hooks/useCloseInterceptor');
      const { useCloseModalStore } = await import('@presentation/Store/closeModalStore');

      render(<MenuEditApp window={mockWindow} />, { wrapper });

      useDesktopStore.getState().createLauncherFolder({
        name: 'Test Folder',
        fcIcon: 'FcFolder',
      });

      await act(async () => {});

      const interceptor = getCloseInterceptor(mockWindow.id!);
      interceptor?.();

      await act(async () => {
        useCloseModalStore.getState().onSave?.();
      });

      const isDirty = useMenuEditStore.getState().windows[mockWindow.id!]?.isDirty ?? false;
      expect(isDirty).toBe(false);
    });
  });
});
