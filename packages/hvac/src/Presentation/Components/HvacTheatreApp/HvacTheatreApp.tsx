/**
 * HvacTheatreApp — floating control panel window.
 *
 * Mirrors the CitiesTheatreApp pattern: standalone alwaysOnTop window that
 * edits the shared hvacStore through the AirControlPanel.
 */
import { type FC, useEffect } from 'react';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { AirControlPanel } from './AirControlPanel';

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