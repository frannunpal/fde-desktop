import { type FC, useEffect, useCallback } from 'react';
import { Stack, Text, Code, Paper } from '@mantine/core';
import { useDeviceDetection } from '../../../hooks/useDeviceDetection';
import { useAdaptiveDimensions } from '../../../hooks/useAdaptiveDimensions';
import { useDesktopStore } from '../../../stores/desktopStore';
import { isDocker } from '../../../utils/getRuntime';
import { isDev } from '../../../utils/getRuntime';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import classes from './DeviceInfoApp.module.css';

const DeviceInfoApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const device = useDeviceDetection();
  const dimensions = useAdaptiveDimensions();
  const viewportWidth = useDesktopStore(state => state.viewportWidth);
  const viewportHeight = useDesktopStore(state => state.viewportHeight);
  const setViewportSize = useDesktopStore(state => state.setViewportSize);

  useEffect(() => {
    notifyReady?.({});
  }, [notifyReady]);

  const handleResize = useCallback(() => {
    setViewportSize(window.innerWidth, window.innerHeight);
  }, [setViewportSize]);

  useEffect(() => {
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [handleResize]);

  return (
    <div className={classes.container} data-windowid={win?.id}>
      <Paper p="sm" shadow="sm" withBorder>
        <Stack gap="xs">
          <Text fw="bold" size="sm">
            Runtime Environment
          </Text>
          <Text size="xs">
            <Code>isDocker:</Code> {String(isDocker())}
          </Text>
          <Text size="xs">
            <Code>isDev:</Code> {String(isDev())}
          </Text>
        </Stack>
      </Paper>

      <Paper p="sm" shadow="sm" withBorder mt="sm">
        <Stack gap="xs">
          <Text fw="bold" size="sm">
            Device Detection
          </Text>
          <Text size="xs">
            <Code>isMobile:</Code> {String(device.isMobile)}
          </Text>
          <Text size="xs">
            <Code>isTablet:</Code> {String(device.isTablet)}
          </Text>
          <Text size="xs">
            <Code>isDesktop:</Code> {String(device.isDesktop)}
          </Text>
          <Text size="xs">
            <Code>isPortrait:</Code> {String(device.isPortrait)}
          </Text>
          <Text size="xs">
            <Code>shouldShowWarning:</Code> {String(device.shouldShowWarning)}
          </Text>
          <Text size="xs">
            <Code>viewportWidth:</Code> {viewportWidth}px
          </Text>
          <Text size="xs">
            <Code>viewportHeight:</Code> {viewportHeight}px
          </Text>
          <Text size="xs">
            <Code>defaultWidth:</Code> {dimensions.defaultWidth}px
          </Text>
          <Text size="xs">
            <Code>defaultHeight:</Code> {dimensions.defaultHeight}px
          </Text>
          <Text size="xs">
            <Code>minWidth:</Code> {dimensions.minWidth}px
          </Text>
          <Text size="xs">
            <Code>minHeight:</Code> {dimensions.minHeight}px
          </Text>
        </Stack>
      </Paper>
    </div>
  );
};

export default DeviceInfoApp;
