import type { AppRegistryEntry, AppComponent } from '@fde-desktop/fde-core';

export const userApps: Record<string, AppRegistryEntry> = {
  welcome: {
    loader: () => import('@presentation/Components/Apps/WelcomeApp/WelcomeApp'),
    appName: 'Welcome',
    singleWindow: true,
  },
  linkedin: {
    loader: () => import('@presentation/Components/Apps/LinkekinApp/LinkedinApp'),
    isLazy: true,
    appName: 'LinkedIn',
    singleWindow: true,
  },
  github: {
    loader: () => import('@presentation/Components/Apps/GithubApp/GithubApp'),
    isLazy: true,
    appName: 'GitHub',
    singleWindow: true,
  },
  'dos-emulator': {
    loader: () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
    isLazy: true,
    appName: 'DOS Emulator',
  },
  doom: {
    loader: () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
    isLazy: true,
    appName: 'DOOM',
    singleWindow: true,
  },
};

export type { AppRegistryEntry, AppComponent };
