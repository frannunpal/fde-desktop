/**
 * CitiesTheatreAppEntry — AppRegistry entry for CitiesTheatre
 *
 * Registers CitiesTheatre as a standalone app accessible via the app launcher.
 * Extends the CitiesApp in "theatre" mode — a focused playback/animation
 * control panel for the DeckGL 3D map.
 */

import type { AppEntry } from '@fde-desktop/fde-core';

export const CITIES_THEATRE_APP_ID = 'cities-theatre';

export const citiesTheatreAppEntry: AppEntry = {
  id: CITIES_THEATRE_APP_ID,
  name: 'Cities Theatre',
  icon: '🎭',
  fcIcon: 'FcBarChart',
  defaultWidth: 320,
  defaultHeight: 600,
  minWidth: 280,
  minHeight: 500,
  canMaximize: false,
  alwaysOnTop: true,
  singleWindow: true,
};
