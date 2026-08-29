/**
 * HvacApp — main HVAC window.
 *
 * Renders the full 3D scene (building shell + ducts + particles) and exposes
 * an overlay with the Theatre panel control. (No exploded view — removed at
 * Fran's request 2026-08-26: it broke the simulation's visual flow.)
 */
import { type FC, useCallback, useEffect } from 'react';
import { Box, Button, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useOpenApp } from '@fde-desktop/fde-core';
import { registerHvacI18n } from '../../../i18n/registerHvacI18n';
import { HvacScene, ThermalTooltip } from '../HvacScene';
import classes from './HvacApp.module.css';

// Register the package-owned 'hvac' i18n bundle before the first render.
registerHvacI18n();

export const HvacApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const { t } = useTranslation('hvac');
  const openApp = useOpenApp();

  useEffect(() => {
    notifyReady?.({});
  }, [notifyReady]);

  const handleTheatreToggle = useCallback(() => {
    openApp('hvac-theatre', { parentId: win?.id });
  }, [openApp, win?.id]);

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative' }} data-windowid={win?.id}>
      <HvacScene />

      {/* Thermal tooltip overlay (hover info + green box is inside the scene) */}
      <ThermalTooltip />

      {/* Overlay controls */}
      <Group className={classes.controls} gap="xs" wrap="nowrap">
        <Button size="xs" variant="light" color="cyan" onClick={handleTheatreToggle}>
          🎛️ {t('app.controls')}
        </Button>
      </Group>
    </Box>
  );
};

export default HvacApp;