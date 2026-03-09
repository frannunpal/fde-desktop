import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useRef } from 'react';
import DesktopArea from './DesktopArea';
import DesktopIcon from '../DesktopIcon/DesktopIcon';
import Window from '../Window/Window';
import Taskbar from '../Taskbar/Taskbar';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { WindowButtonRegistryProvider } from '@presentation/Hooks/useWindowButtonRegistry';
import { APPS } from '@/Shared/Constants/apps';
import { centerWindowPosition } from '@/Shared/Constants/Animations';
import { Box } from '@mantine/core';

const DESKTOP_APPS = [
  'notepad',
  'uploader',
  'files',
  'storybook',
  'settings',
  'linkedin',
  'github',
  'doom',
  'terminal',
];

const WithViewportSync = ({ Story }: { Story: React.ComponentType }) => {
  const setViewportSize = useDesktopStore(s => s.setViewportSize);

  useEffect(() => {
    const syncViewport = () => {
      setViewportSize(window.innerWidth, window.innerHeight);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, [setViewportSize]);

  return <Story />;
};

const meta: Meta<typeof DesktopArea> = {
  title: 'Common components/DesktopArea',
  component: DesktopArea,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [Story => <WithViewportSync Story={Story} />],
};

export default meta;
type Story = StoryObj<typeof DesktopArea>;

const DesktopWithIcons = () => {
  const viewportWidth = useDesktopStore(s => s.viewportWidth);
  const viewportHeight = useDesktopStore(s => s.viewportHeight);
  const windows = useDesktopStore(s => s.windows);
  const openWindow = useDesktopStore(s => s.openWindow);
  const windowOpenedRef = useRef(false);
  const ICON_COLUMN_WIDTH = 80;
  const ICON_ROW_HEIGHT = 80;
  const ICON_MARGIN = 20;
  const maxRows = Math.max(1, Math.floor((viewportHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

  useEffect(() => {
    if (windowOpenedRef.current || viewportWidth === 0 || viewportHeight === 0) return;
    windowOpenedRef.current = true;

    const { x, y } = centerWindowPosition(viewportWidth, viewportHeight, 300, 400);
    openWindow({
      title: 'Device Info',
      content: 'device-info',
      icon: '📊',
      fcIcon: 'FcBarChart',
      x,
      y,
      width: 300,
      height: 400,
      canMaximize: false,
      alwaysOnTop: true,
    });
  }, [openWindow, viewportWidth, viewportHeight]);

  return (
    <WindowButtonRegistryProvider>
      <Box style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        <Box style={{ flex: 1, position: 'relative' }}>
          <DesktopArea>
            {DESKTOP_APPS.map((appId, index) => {
              const app = APPS.find(a => a.id === appId);
              if (!app) return null;
              const col = Math.floor(index / maxRows);
              const row = index % maxRows;
              return (
                <DesktopIcon
                  key={appId}
                  icon={{
                    id: appId,
                    name: app.name,
                    icon: app.icon,
                    x: ICON_MARGIN + col * ICON_COLUMN_WIDTH,
                    y: ICON_MARGIN + row * ICON_ROW_HEIGHT,
                    appId,
                  }}
                  onDoubleClick={() => {}}
                  onContextMenu={() => {}}
                />
              );
            })}
            {windows.map(win => (
              <Window key={win.id} window={win} />
            ))}
          </DesktopArea>
        </Box>
        <Taskbar />
      </Box>
    </WindowButtonRegistryProvider>
  );
};

export const Desktop: Story = {
  globals: {
    viewport: { value: 'desktop', isRotated: false },
  },
  render: () => <DesktopWithIcons />,
};

export const LargeDesktop: Story = {
  globals: {
    viewport: { value: 'largeDesktop', isRotated: false },
  },
  render: () => <DesktopWithIcons />,
};

export const Tablet: Story = {
  globals: {
    viewport: { value: 'tablet', isRotated: false },
  },
  render: () => <DesktopWithIcons />,
};

export const MobilePortrait: Story = {
  globals: {
    viewport: { value: 'mobile1', isRotated: false },
  },
  render: () => <DesktopWithIcons />,
};

export const MobileLandscape: Story = {
  globals: {
    viewport: { value: 'mobile2', isRotated: false },
  },
  render: () => <DesktopWithIcons />,
};
