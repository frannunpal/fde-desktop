/**
 * Register Cities app with fde-desktop
 *
 * Registration function to add Cities to the desktop application registry.
 *
 * @see packages/core/src/components/Window/helperRegistry.ts
 */

import type { AppEntry } from '@fde-desktop/fde-core';
import type { AppRegistryEntry } from '@fde-desktop/fde-core';
import { isDev } from '@fde-desktop/fde-core';

// App entry metadata
export const CitiesAppEntry: AppEntry = {
  id: 'cities',
  name: 'Cities',
  icon: '🏙️',
  fcIcon: 'FcCity', // Using react-icons Fc icon
  defaultWidth: 1024,
  defaultHeight: 768,
  minWidth: 800,
  minHeight: 600,
};

/**
 * Get the registry entry for Cities app.
 * This is used by the desktop to register the app.
 */
export function getCitiesAppRegistry(): AppRegistryEntry {
  return {
    loader: () => import('./CitiesApp').then(m => ({ default: m.CitiesApp })),
    ...(isDev() && {
      menuBarLoader: () =>
        import('./CitiesAppMenuBar').then(m => ({ default: m.CitiesAppMenuBar })),
    }),
    isLazy: true,
    appName: 'Cities',
    ...CitiesAppEntry,
  };
}

/**
 * Register Cities app with the provided registry.
 * Call this from the main desktop initialization.
 *
 * @example
 * ```typescript
 * import { registerCitiesApp } from '@fde-desktop/cities';
 *
 * // In your registry initialization
 * const registry = {
 *   ...coreApps,
 *   ...getCitiesAppRegistry(),
 * };
 * initRegistry(registry);
 * ```
 */
export function registerCitiesApp(
  registry: Record<string, AppRegistryEntry>,
): Record<string, AppRegistryEntry> {
  return {
    ...registry,
    [CitiesAppEntry.id]: getCitiesAppRegistry(),
  };
}
