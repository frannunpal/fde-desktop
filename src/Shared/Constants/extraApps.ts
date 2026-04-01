import type { AppEntry } from '@/Shared/Interfaces/IAppEntry';

import { DEFAULT_WINDOW_DIMENSIONS } from './coreApps';

export const WelcomeApp: AppEntry = {
  id: 'welcome',
  name: 'Welcome',
  icon: '👋',
  fcIcon: 'FcBusinessContact',
  defaultWidth: 900,
  defaultHeight: 700,
  minWidth: 600,
  minHeight: 500,
};

export const StorybookApp: AppEntry = {
  id: 'storybook',
  name: 'Storybook',
  icon: '📖',
  fcIcon: 'FcReading',
  defaultWidth: 1100,
  defaultHeight: 700,
  minWidth: 640,
  minHeight: 480,
};

export const LinkedinApp: AppEntry = {
  id: 'linkedin',
  name: 'LinkedinApp',
  icon: '🔗',
  fcIcon: 'FiLinkedin',
  iconColor: '#0A66C2',
  defaultWidth: 1100,
  defaultHeight: 700,
};

export const GithubApp: AppEntry = {
  id: 'github',
  name: 'GithubApp',
  icon: '🔗',
  fcIcon: 'FiGithub',
  iconColor: '#000',
  defaultWidth: 640,
  defaultHeight: 480,
};

export const TerminalApp: AppEntry = {
  id: 'terminal',
  name: 'Terminal',
  icon: '💻',
  fcIcon: 'FcCommandLine',
  ...DEFAULT_WINDOW_DIMENSIONS,
};

export const CodeServerApp: AppEntry = {
  id: 'code-server',
  name: 'VS Code',
  icon: '📘',
  fcIcon: 'FcCodesandbox',
  iconUrl: `${import.meta.env.BASE_URL}vscode.svg`,
  defaultWidth: 1200,
  defaultHeight: 800,
  minWidth: 800,
  minHeight: 600,
};

export const DosEmulatorApp: AppEntry = {
  id: 'dos-emulator',
  name: 'DOS Emulator',
  icon: '🎮',
  fcIcon: 'FcGamepad',
  defaultWidth: 900,
  defaultHeight: 700,
  minWidth: 640,
  minHeight: 480,
};

export const DoomApp: AppEntry = {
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
};

export const EXTRA_APPS: AppEntry[] = [
  WelcomeApp,
  StorybookApp,
  LinkedinApp,
  GithubApp,
  TerminalApp,
  CodeServerApp,
  DosEmulatorApp,
  DoomApp,
];

export const EXTRA_APP_IDS = EXTRA_APPS.map(app => app.id);
