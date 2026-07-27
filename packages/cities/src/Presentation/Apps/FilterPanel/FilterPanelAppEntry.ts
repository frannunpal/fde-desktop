/**
 * FilterPanelAppEntry — AppRegistry entry for FilterPanel
 *
 * Registers BuildingFilterPanel as a standalone app accessible via the app launcher.
 * Provides building filter controls (categorical, numeric, text/ip) outside the map,
 * reading from citiesFilterStore and citiesUIStore via Zustand.
 */

import type { AppEntry } from '@fde-desktop/fde-core';

export const FILTER_PANEL_APP_ID = 'filter-panel';

export const filterPanelAppEntry: AppEntry = {
  id: FILTER_PANEL_APP_ID,
  name: 'Building Filters',
  icon: '🔍',
  fcIcon: 'FcSearch',
  defaultWidth: 320,
  defaultHeight: 600,
  minWidth: 280,
  minHeight: 500,
  canMaximize: false,
  alwaysOnTop: true,
  singleWindow: true,
};
