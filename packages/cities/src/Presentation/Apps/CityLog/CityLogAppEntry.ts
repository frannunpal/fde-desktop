/**
 * CityLogAppEntry — AppRegistry entry for City Log
 *
 * Registers the city simulation event log as a standalone app accessible
 * via the app launcher (pattern: CitiesTheatre / SunStudyApp).
 */

import type { AppEntry } from '@fde-desktop/fde-core';

export const CITY_LOG_APP_ID = 'city-log';

export const cityLogAppEntry: AppEntry = {
  id: CITY_LOG_APP_ID,
  name: 'City Log',
  icon: '📜',
  fcIcon: 'FcList',
  defaultWidth: 480,
  defaultHeight: 640,
  minWidth: 320,
  minHeight: 400,
};
