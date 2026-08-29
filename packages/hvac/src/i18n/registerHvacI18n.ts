/**
 * registerHvacI18n — package-owned i18n registration.
 *
 * The HVAC translations live HERE (packages/hvac/src/i18n/locales), not in the
 * duplicated core/root locale trees. Each window entry (HvacApp, HvacTheatreApp)
 * calls this at module evaluation time, so the 'hvac' namespace is registered
 * with i18next BEFORE the first render — no flash of raw keys.
 *
 * We register through react-i18next's `getI18n()` — the very singleton the app
 * initialises (core/root i18n.ts) and that `useTranslation` resolves — so the
 * bundles land in the SAME store the components read from. Importing `i18next`
 * directly here would risk resolving a second copy of the package (the
 * monorepo had a core ^25/^16 vs root ^26/^17 dual that made the instance lose
 * `addResourceBundle` — aligned on ^26/^17 to kill it).
 *
 * `addResourceBundle` with { deep: true, overwrite: true } is idempotent-safe;
 * the module-level `registered` flag guards against double registration under
 * hot reload.
 */
import { getI18n } from 'react-i18next';

import enHvac from './locales/en/hvac.json';
import esHvac from './locales/es/hvac.json';

let registered = false;

export function registerHvacI18n(): void {
  if (registered) return;
  const i18n = getI18n();
  i18n.addResourceBundle('en', 'hvac', enHvac, true, true);
  i18n.addResourceBundle('es', 'hvac', esHvac, true, true);
  registered = true;
}