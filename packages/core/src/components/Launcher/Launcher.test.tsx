// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TestProviders } from '../../test/__mocks__/TestProviders';
import Launcher from './Launcher';
import { APPS } from '../../constants/apps';
import { CUSTOM_APPS_FOLDER_ID } from '../../constants/launcherFolders';
import type { LauncherFolder } from '../../domain/entities/LauncherFolder';
import * as desktopStoreModule from '../../stores/desktopStore';

vi.mock('../../hooks/useDynamicIcon', () => vi.importActual('../../test/__mocks__/hooks.mock'));

vi.mock('../../hooks/useOpenApp', () => ({
  useOpenApp: () => vi.fn(),
}));

vi.mock('../../hooks/useAnimationDuration', () => ({
  useAnimationDuration: () => ({
    panelVariants: { initial: {}, animate: {}, exit: {} },
  }),
}));

vi.mock('../../hooks/useFolderName', () => ({
  useFolderName: (folder: LauncherFolder) => folder.name,
}));

vi.mock('../../hooks/useAppName', () => ({
  useAppName: (appId: string) => {
    const app = APPS.find(a => a.id === appId);
    return app?.name ?? appId;
  },
}));

vi.mock('../../hooks/useSearchFilter', () => ({
  useSearchFilter: <T,>(items: T[], _query: string, _getter: (item: T) => string[]) => items,
}));

vi.mock('../../hooks/useCollapsible', () => ({
  useCollapsible: () => ({
    expanded: new Set<string>(),
    toggle: vi.fn(),
    reset: vi.fn(),
  }),
}));

vi.mock('../../stores/settingsStore', () => ({
  useSettingsStore: vi.fn(() => ({ theme: { colors: { taskbar: '#1a1a1a' } } })),
}));

const mockLauncherFolders: LauncherFolder[] = [
  {
    id: 'launcher-folder-social-links',
    name: 'Social Links',
    fcIcon: 'VscAccount',
    appIds: ['github', 'linkedin'],
    isExpanded: false,
    isPredefined: true,
    order: 0,
  },
  {
    id: 'launcher-folder-office',
    name: 'Office and media',
    fcIcon: 'VscLibrary',
    appIds: ['notepad', 'pdf', 'image-viewer'],
    isExpanded: false,
    isPredefined: true,
    order: 1,
  },
  {
    id: 'launcher-folder-games',
    name: 'Games',
    fcIcon: 'VscGame',
    appIds: ['dos-emulator', 'doom'],
    isExpanded: false,
    isPredefined: true,
    order: 2,
  },
  {
    id: CUSTOM_APPS_FOLDER_ID,
    name: 'Custom Apps',
    fcIcon: 'VscExtensions',
    appIds: [],
    isExpanded: false,
    isPredefined: true,
    order: 3,
  },
];

const registeredApps = APPS.slice(0, 5);

describe('Launcher folder filtering logic', () => {
  it('should identify folders with no registered apps', () => {
    const gamesFolder = mockLauncherFolders.find(f => f.id === 'launcher-folder-games');
    const hasRegisteredApps = gamesFolder?.appIds.some(appId =>
      registeredApps.some(a => a.id === appId),
    );
    expect(hasRegisteredApps).toBe(false);
  });

  it('should identify folders with at least one registered app', () => {
    const officeFolder = mockLauncherFolders.find(f => f.id === 'launcher-folder-office');
    const hasRegisteredApps = officeFolder?.appIds.some(appId =>
      registeredApps.some(a => a.id === appId),
    );
    expect(hasRegisteredApps).toBe(true);
  });

  it('should identify Custom Apps folder id', () => {
    expect(CUSTOM_APPS_FOLDER_ID).toBe('launcher-folder-custom-apps');
  });

  it('should filter out appIds that are not in registered apps', () => {
    const allAppIds = ['github', 'linkedin', 'notepad', 'nonexistent'];
    const filtered = allAppIds.filter(appId => registeredApps.some(a => a.id === appId));
    expect(filtered).not.toContain('github');
    expect(filtered).not.toContain('linkedin');
    expect(filtered).not.toContain('nonexistent');
  });
});

describe('Launcher component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(desktopStoreModule, 'useDesktopStore').mockImplementation((selector: unknown) => {
      const state = {
        launcherFolders: mockLauncherFolders,
        customApps: [],
      } as unknown;
      if (typeof selector === 'function') {
        return (selector as (state: unknown) => unknown)(state);
      }
      return state;
    });
  });

  it('should render launcher trigger button', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );
    const button = screen.getByRole('button', { name: /launcher/i });
    expect(button).toBeInTheDocument();
  });

  it('should open launcher panel when clicked', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    const button = screen.getByRole('button', { name: /launcher/i });
    fireEvent.click(button);

    const menu = screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i });
    expect(menu).toBeInTheDocument();
  });
});
