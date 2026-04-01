export type { AppEntry } from '@/Shared/Interfaces/IAppEntry';
import type { AppEntry } from '@/Shared/Interfaces/IAppEntry';

export const DEFAULT_WINDOW_DIMENSIONS = {
  defaultWidth: 800,
  defaultHeight: 600,
  minWidth: 640,
  minHeight: 480,
} as const;

export const APPS: AppEntry[] = [
  {
    id: 'welcome',
    name: 'Welcome',
    icon: '👋',
    fcIcon: 'FcBusinessContact',
    defaultWidth: 900,
    defaultHeight: 700,
    minWidth: 600,
    minHeight: 500,
  },
  {
    id: 'notepad',
    name: 'Notepad',
    icon: '📝',
    fcIcon: 'FcEditImage',
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
  {
    id: 'uploader',
    name: 'Uploader',
    icon: '📤',
    fcIcon: 'FcUpload',
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
  {
    id: 'files',
    name: 'FilesApp',
    icon: '📁',
    fcIcon: 'FcOpenedFolder',
    multipleWindow: true,
    hasContextMenu: true,
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
  {
    id: 'settings',
    name: 'Settings',
    icon: '⚙️',
    fcIcon: 'FcSettings',
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
  {
    id: 'pdf',
    name: 'PDF Viewer',
    icon: '📄',
    fcIcon: 'FcDocument',
    defaultWidth: 780,
    defaultHeight: 580,
    minWidth: 640,
    minHeight: 480,
  },
  {
    id: 'calendar',
    name: 'Calendar',
    icon: '📅',
    fcIcon: 'FcCalendar',
    defaultWidth: 320,
    defaultHeight: 370,
    minWidth: false,
    minHeight: false,
    canMaximize: false,
  },
  {
    id: 'storybook',
    name: 'Storybook',
    icon: '📖',
    fcIcon: 'FcReading',
    defaultWidth: 1100,
    defaultHeight: 700,
    minWidth: 640,
    minHeight: 480,
  },
  {
    id: 'linkedin',
    name: 'LinkedinApp',
    icon: '🔗',
    fcIcon: 'FiLinkedin',
    iconColor: '#0A66C2',
    defaultWidth: 1100,
    defaultHeight: 700,
  },
  {
    id: 'github',
    name: 'GithubApp',
    icon: '🔗',
    fcIcon: 'FiGithub',
    iconColor: '#000',
    defaultWidth: 640,
    defaultHeight: 480,
  },
  {
    id: 'image-viewer',
    name: 'Image Viewer',
    icon: '🖼️',
    fcIcon: 'FcPicture',
    defaultWidth: 700,
    defaultHeight: 520,
    minWidth: 640,
    minHeight: 480,
  },
  {
    id: 'dos-emulator',
    name: 'DOS Emulator',
    icon: '🎮',
    fcIcon: 'FcGamepad',
    defaultWidth: 900,
    defaultHeight: 700,
    minWidth: 640,
    minHeight: 480,
  },
  {
    id: 'doom',
    name: 'DOOM',
    icon: '🔫',
    fcIcon: 'FcVideoGame',
    iconUrl: 'doom.png',
    defaultWidth: 900,
    defaultHeight: 700,
    minWidth: 640,
    minHeight: 480,
    autoLoad: { url: 'Games/doom.jsdos', name: 'DOOM' },
  },
  {
    id: 'terminal',
    name: 'Terminal',
    icon: '💻',
    fcIcon: 'FcCommandLine',
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
  {
    id: 'code-server',
    name: 'VS Code',
    icon: '📘',
    fcIcon: 'FcCodesandbox',
    iconUrl: `${import.meta.env.BASE_URL}vscode.svg`,
    defaultWidth: 1200,
    defaultHeight: 800,
    minWidth: 800,
    minHeight: 600,
  },
  {
    id: 'device-info',
    name: 'Device Info',
    icon: '📊',
    fcIcon: 'FcBarChart',
    defaultWidth: 300,
    defaultHeight: 400,
    minWidth: 280,
    minHeight: 350,
    canMaximize: false,
    alwaysOnTop: true,
  },
  {
    id: 'menuedit',
    name: 'MenuEdit',
    icon: '📁',
    fcIcon: 'FcFolder',
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
];

export const DESKTOP_APPS_ORDER: string[] = [
  'welcome',
  'uploader',
  'terminal',
  'code-server',
  'storybook',
  'settings',
  'notepad',
  'linkedin',
  'github',
  'files',
  'doom',
];

export function registerCustomApps(apps: AppEntry[]): void {
  for (const app of apps) {
    if (!APPS.find(a => a.id === app.id)) {
      APPS.push(app);
    }
  }
}

export function registerDesktopApps(appIds: string[]): void {
  for (const id of appIds) {
    if (!DESKTOP_APPS_ORDER.includes(id)) {
      DESKTOP_APPS_ORDER.push(id);
    }
  }
}
