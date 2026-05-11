import type { AppEntry, AppRegistryEntry } from '@fde-desktop/fde-core';

export const InkChatAppEntry: AppEntry = {
  id: 'ink-chat',
  name: 'Ink Chat',
  icon: '📖',
  fcIcon: 'FcFilmReel',
  defaultWidth: 800,
  defaultHeight: 600,
  minWidth: 400,
  minHeight: 400,
};

export function getInkChatAppRegistry(): AppRegistryEntry {
  return {
    loader: () => import('./InkChatApp').then(m => ({ default: m.InkChatApp })),
    menuBarLoader: () => import('./InkChatAppMenuBar').then(m => ({ default: m.InkChatAppMenuBar })),
    isLazy: true,
    appName: 'Ink Chat',
    ...InkChatAppEntry,
  };
}

export function registerInkChatApp(
  registry: Record<string, AppRegistryEntry>,
): Record<string, AppRegistryEntry> {
  return {
    ...registry,
    [InkChatAppEntry.id]: getInkChatAppRegistry(),
  };
}
