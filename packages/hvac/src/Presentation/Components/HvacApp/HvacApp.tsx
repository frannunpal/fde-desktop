/**
 * HvacApp — main HVAC window.
 *
 * Renders the full 3D scene (building shell + ducts + particles) and exposes
 * an overlay with two controls: open the Theatre panel (air controls) and
 * toggle the exploded floor view.
 */
import { type FC, useCallback, useEffect } from 'react';
import { Box, Button, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useOpenApp } from '@fde-desktop/fde-core';
import { HvacScene, ThermalTooltip } from '../HvacScene';
import { useHvacStore } from '../../../Infrastructure/Stores';
import classes from './HvacApp.module.css';

export const HvacApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const { t } = useTranslation('hvac');
  const openApp = useOpenApp();
  const explodedView = useHvacStore(s => s.explodedView);
  const setExplodedView = useHvacStore(s => s.setExplodedView);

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
        <Button
          size="xs"
          variant={explodedView ? 'filled' : 'light'}
          color="grape"
          onClick={() => setExplodedView(!explodedView)}
        >
          {explodedView ? `🗜️ ${t('app.collapse')}` : `💥 ${t('app.explode')}`}
        </Button>
      </Group>
    </Box>
  );
};

export default HvacApp;
