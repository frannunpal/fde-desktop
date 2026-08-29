/**
 * HvacAppEntry — AppRegistry metadata for the main HVAC window.
 */
import type { AppEntry } from '@fde-desktop/fde-core';

export const HVAC_APP_ID = 'hvac';

export const hvacAppEntry: AppEntry = {
  id: HVAC_APP_ID,
  name: 'HVAC',
  icon: '🌬️',
  fcIcon: 'FcFactory',
  defaultWidth: 1100,
  defaultHeight: 800,
  minWidth: 800,
  minHeight: 600,
  singleWindow: true,
};