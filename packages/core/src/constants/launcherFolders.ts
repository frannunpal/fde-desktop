import type { LauncherFolder } from '../domain/entities/LauncherFolder';

export const CUSTOM_APPS_FOLDER_ID = 'launcher-folder-custom-apps';

export const PREDEFINED_LAUNCHER_FOLDERS: LauncherFolder[] = [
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
    id: 'launcher-folder-programming',
    name: 'Programming',
    fcIcon: 'VscGitPullRequest',
    appIds: ['terminal', 'code-server', 'device-info', 'storybook'],
    isExpanded: false,
    isPredefined: true,
    order: 2,
  },
  {
    id: 'launcher-folder-games',
    name: 'Games',
    fcIcon: 'VscGame',
    appIds: ['dos-emulator', 'doom'],
    isExpanded: false,
    isPredefined: true,
    order: 3,
  },
  {
    id: CUSTOM_APPS_FOLDER_ID,
    name: 'Custom Apps',
    fcIcon: 'VscExtensions',
    appIds: [],
    isExpanded: false,
    isPredefined: true,
    order: 4,
  },
];

export const DEFAULT_LAUNCHER_FOLDERS: LauncherFolder[] = [...PREDEFINED_LAUNCHER_FOLDERS];
