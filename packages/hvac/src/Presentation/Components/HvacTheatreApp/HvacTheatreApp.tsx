/**
 * HvacTheatreApp — floating control panel window.
 *
 * Mirrors the CitiesTheatreApp pattern: standalone alwaysOnTop window that
 * edits the shared hvacStore through the AirControlPanel.
 */
import { type FC, useEffect } from 'react';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { registerHvacI18n } from '../../../i18n/registerHvacI18n';
import { AirControlPanel } from './AirControlPanel';

// Register the package-owned 'hvac' i18n bundle before the first render.
registerHvacI18n();

export const HvacTheatreApp: FC<WindowContentProps> = ({ notifyReady }) => {
  useEffect(() => {
    notifyReady?.({});
  }, [notifyReady]);

  return (
    <Box style={{ width: '100%', height: '100%' }}>
      <AirControlPanel />
    </Box>
  );
};

export default HvacTheatreApp;