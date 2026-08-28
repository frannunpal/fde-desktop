/**
 * registerHvacApp — package-level app registration (Pattern B).
 *
 * Returns both AppEntry metadata and lazy registry entries, keeping the
 * package self-contained. The desktop AppRegistry just spreads the result.
 */
import type { AppEntry, AppRegistryEntry } from '@fde-desktop/fde-core';
import { hvacAppEntry } from './HvacAppEntry';
import { hvacTheatreAppEntry } from './HvacTheatreAppEntry';

export function registerHvacApp(): {
  appEntries: AppEntry[];
  registryEntries: Record<string, AppRegistryEntry>;
} {
  return {
    appEntries: [hvacAppEntry, hvacTheatreAppEntry],
    registryEntries: {
      [hvacAppEntry.id]: {
        loader: () =>
          import('../Presentation/Components/HvacApp').then(m => ({ default: m.HvacApp })),
        isLazy: true,
        appName: hvacAppEntry.name,
        ...hvacAppEntry,
      },
      [hvacTheatreAppEntry.id]: {
        loader: () =>
          import('../Presentation/Components/HvacTheatreApp').then(m => ({
            default: m.HvacTheatreApp,
          })),
        isLazy: true,
        appName: hvacTheatreAppEntry.name,
        ...hvacTheatreAppEntry,
      },
    },
  };
}