import type { AppRegistryEntry, AppComponent } from '@fde-desktop/fde-core';

export const userApps: Record<string, AppRegistryEntry> = {
  welcome: {
    loader: () => import('@presentation/Components/Apps/WelcomeApp/WelcomeApp'),
    appName: 'Welcome',
  },
  linkedin: {
    loader: () => import('@presentation/Components/Apps/LinkekinApp/LinkedinApp'),
    isLazy: true,
    appName: 'LinkedIn',
  },
  github: {
    loader: () => import('@presentation/Components/Apps/GithubApp/GithubApp'),
    isLazy: true,
    appName: 'GitHub',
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
  },
};

export type { AppRegistryEntry, AppComponent };
