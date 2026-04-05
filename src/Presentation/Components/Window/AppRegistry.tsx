import type { AppRegistryEntry, AppComponent, MenuBarComponent } from '@fde-desktop/fde-core';
import { registerComponents, CORE_REGISTRY } from '@fde-desktop/fde-core';

import {
  WelcomeApp,
  TerminalApp,
  TerminalMenuBar,
  CodeServerApp,
  LinkedinApp,
  GithubApp,
  DosEmulatorApp,
} from './lazyApps';

const userApps: Record<string, AppRegistryEntry> = {
  welcome: {
    component: WelcomeApp as unknown as AppComponent,
    appName: 'Welcome',
  },
  terminal: {
    component: TerminalApp as unknown as AppComponent,
    MenuBarComponent: TerminalMenuBar as MenuBarComponent,
    isLazy: true,
    appName: 'Terminal',
  },
  'code-server': {
    component: CodeServerApp as unknown as AppComponent,
    appName: 'VS Code',
  },
  linkedin: {
    component: LinkedinApp as unknown as AppComponent,
    isLazy: true,
    appName: 'LinkedIn',
  },
  github: {
    component: GithubApp as unknown as AppComponent,
    isLazy: true,
    appName: 'GitHub',
  },
  'dos-emulator': {
    component: DosEmulatorApp as unknown as AppComponent,
    isLazy: true,
    appName: 'DOS Emulator',
  },
  doom: {
    component: DosEmulatorApp as unknown as AppComponent,
    isLazy: true,
    appName: 'DOOM',
  },
};

registerComponents(userApps);

const registry: Record<string, AppRegistryEntry> = { ...CORE_REGISTRY, ...userApps };

export { registry, userApps };
export type { AppRegistryEntry, AppComponent };
