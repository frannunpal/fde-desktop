/**
 * HvacTheatreAppEntry — AppRegistry metadata for the floating control panel.
 * Mirrors citiesTheatreAppEntry: small alwaysOnTop single-window panel.
 */
import type { AppEntry } from '@fde-desktop/fde-core';

export const HVAC_THEATRE_APP_ID = 'hvac-theatre';

export const hvacTheatreAppEntry: AppEntry = {
  id: HVAC_THEATRE_APP_ID,
  name: 'HVAC Controls',
  icon: '🎛️',
  fcIcon: 'FcSettings',
  defaultWidth: 320,
  defaultHeight: 600,
  minWidth: 280,
  minHeight: 500,
  canMaximize: false,
  alwaysOnTop: true,
  singleWindow: true,
};