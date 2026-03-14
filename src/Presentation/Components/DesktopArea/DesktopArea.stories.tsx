import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef } from 'react';
import DesktopArea from './DesktopArea';
import DesktopIcon from '../DesktopIcon/DesktopIcon';
import Window from '../Window/Window';
import Taskbar from '../Taskbar/Taskbar';
import CreateItemContextMenu from '../ContextMenu/CreateItemContextMenu';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { WindowButtonRegistryProvider } from '@presentation/Hooks/useWindowButtonRegistry';
import { APPS } from '@/Shared/Constants/apps';
import { centerWindowPosition } from '@/Shared/Constants/Animations';
import { Box } from '@mantine/core';
import type { DesktopSortMode } from '@/Shared/Utils/sortNodes';
import { ICON_COLUMN_WIDTH, ICON_ROW_HEIGHT, ICON_MARGIN } from '@/Shared/Constants/layout';
import { createDesktopIcon } from '@domain/Entities/DesktopIcon';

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

const DesktopWithIcons = ({
  sortMode,
  seedIcons = true,
}: {
  sortMode?: DesktopSortMode;
  seedIcons?: boolean;
} = {}) => {
  const viewportWidth = useDesktopStore(s => s.viewportWidth);
  const viewportHeight = useDesktopStore(s => s.viewportHeight);
  const windows = useDesktopStore(s => s.windows);
  const openWindow = useDesktopStore(s => s.openWindow);
  const icons = useDesktopStore(s => s.icons);
  const setDesktopSortMode = useDesktopStore(s => s.setDesktopSortMode);
  const openContextMenu = useDesktopStore(s => s.openContextMenu);
  const windowOpenedRef = useRef(false);
  const seededRef = useRef(false);
  const maxRows = Math.max(1, Math.floor((viewportHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

  const handleDesktopContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY, 'desktop');
  };

  useEffect(() => {
    if (sortMode) {
      setDesktopSortMode(sortMode);
    }
  }, [sortMode, setDesktopSortMode]);

  useEffect(() => {
    if (!seedIcons || seededRef.current) return;
    seededRef.current = true;

    const initialIcons = DESKTOP_APPS.map((appId, index) => {
      const app = APPS.find(a => a.id === appId);
      if (!app) return null;
      const col = Math.floor(index / maxRows);
      const row = index % maxRows;
      return createDesktopIcon({
        name: app.name,
        icon: app.icon,
        appId,
        x: ICON_MARGIN + col * ICON_COLUMN_WIDTH,
        y: ICON_MARGIN + row * ICON_ROW_HEIGHT,
      });
    }).filter((icon): icon is ReturnType<typeof createDesktopIcon> => icon !== null);

    useDesktopStore.setState({ icons: initialIcons });
  }, [seedIcons, maxRows]);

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
          <DesktopArea onContextMenu={handleDesktopContextMenu}>
            {icons.map(icon => (
              <DesktopIcon
                key={icon.id}
                icon={icon}
                onDoubleClick={() => {}}
                onContextMenu={() => {}}
              />
            ))}
            {windows.map(win => (
              <Window key={win.id} window={win} />
            ))}
          </DesktopArea>
        </Box>
        <Taskbar />
        <CreateItemContextMenu
          owner="desktop"
          parentId="folder-desktop"
          currentPath="/home/Desktop"
        />
      </Box>
    </WindowButtonRegistryProvider>
  );
};

const DesktopWithContextMenuOpen = ({ sortMode }: { sortMode?: DesktopSortMode } = {}) => {
  const viewportWidth = useDesktopStore(s => s.viewportWidth);
  const viewportHeight = useDesktopStore(s => s.viewportHeight);
  const windows = useDesktopStore(s => s.windows);
  const icons = useDesktopStore(s => s.icons);
  const openWindow = useDesktopStore(s => s.openWindow);
  const openContextMenu = useDesktopStore(s => s.openContextMenu);
  const setDesktopSortMode = useDesktopStore(s => s.setDesktopSortMode);
  const windowOpenedRef = useRef(false);
  const seededRef = useRef(false);
  const maxRows = Math.max(1, Math.floor((viewportHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

  const handleDesktopContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY, 'desktop');
  };

  useEffect(() => {
    if (sortMode) {
      setDesktopSortMode(sortMode);
    }
  }, [sortMode, setDesktopSortMode]);

  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;

    const initialIcons = DESKTOP_APPS.map((appId, index) => {
      const app = APPS.find(a => a.id === appId);
      if (!app) return null;
      const col = Math.floor(index / maxRows);
      const row = index % maxRows;
      return createDesktopIcon({
        name: app.name,
        icon: app.icon,
        appId,
        x: ICON_MARGIN + col * ICON_COLUMN_WIDTH,
        y: ICON_MARGIN + row * ICON_ROW_HEIGHT,
      });
    }).filter((icon): icon is ReturnType<typeof createDesktopIcon> => icon !== null);

    useDesktopStore.setState({ icons: initialIcons });
  }, [maxRows]);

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

  useEffect(() => {
    const timer = setTimeout(() => {
      openContextMenu(160, 120, 'desktop');
    }, 100);
    return () => clearTimeout(timer);
  }, [openContextMenu]);

  return (
    <WindowButtonRegistryProvider>
      <Box style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        <Box style={{ flex: 1, position: 'relative' }}>
          <DesktopArea onContextMenu={handleDesktopContextMenu}>
            {icons.map(icon => (
              <DesktopIcon
                key={icon.id}
                icon={icon}
                onDoubleClick={() => {}}
                onContextMenu={() => {}}
              />
            ))}
            {windows.map(win => (
              <Window key={win.id} window={win} />
            ))}
          </DesktopArea>
        </Box>
        <Taskbar />
        <CreateItemContextMenu
          owner="desktop"
          parentId="folder-desktop"
          currentPath="/home/Desktop"
        />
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

// ── Sort Mode Stories (with context menu visible) ─────────────────────────────

export const SortDefault: Story = {
  globals: {
    viewport: { value: 'desktop', isRotated: false },
  },
  render: () => <DesktopWithContextMenuOpen sortMode="default" />,
};

export const SortNameAsc: Story = {
  globals: {
    viewport: { value: 'desktop', isRotated: false },
  },
  render: () => <DesktopWithContextMenuOpen sortMode="name-asc" />,
};

export const SortNameDesc: Story = {
  globals: {
    viewport: { value: 'desktop', isRotated: false },
  },
  render: () => <DesktopWithContextMenuOpen sortMode="name-desc" />,
};

export const SortByType: Story = {
  globals: {
    viewport: { value: 'desktop', isRotated: false },
  },
  render: () => <DesktopWithContextMenuOpen sortMode="type" />,
};
