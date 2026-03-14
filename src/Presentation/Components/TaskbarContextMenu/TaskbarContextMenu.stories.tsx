import type { Meta, StoryObj } from '@storybook/react-vite';
import TaskbarContextMenu from './TaskbarContextMenu';
import { WindowButtonRegistryProvider } from '@/Presentation/Hooks/useWindowButtonRegistry';
import { useTaskbarContextMenu } from '@/Presentation/Hooks/useTaskbarContextMenu';

const meta: Meta<typeof TaskbarContextMenu> = {
  title: 'Common components/TaskbarContextMenu',
  component: TaskbarContextMenu,
  parameters: { layout: 'fullscreen' },
  args: {
    menuPosition: { x: 200, y: 350 },
    targetWindowId: 'win-1',
    targetWindowState: 'normal',
    onCloseWindow: () => {},
    onMinimizeWindow: () => {},
    onMaximizeWindow: () => {},
    onRestoreWindow: () => {},
    onClose: () => {},
  },
  decorators: [
    Story => (
      <WindowButtonRegistryProvider>
        <div style={{ height: '100vh' }}>
          <Story />
        </div>
      </WindowButtonRegistryProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof TaskbarContextMenu>;

export const WindowMenuNormal: Story = {
  name: 'Window menu — normal',
  args: {
    windowMenuOpened: true,
    panelMenuOpened: false,
    launcherMenuOpened: false,
    targetWindowState: 'normal',
  },
};

export const WindowMenuMinimized: Story = {
  name: 'Window menu — minimized',
  args: {
    windowMenuOpened: true,
    panelMenuOpened: false,
    launcherMenuOpened: false,
    targetWindowState: 'minimized',
  },
};

export const WindowMenuMaximized: Story = {
  name: 'Window menu — maximized',
  args: {
    windowMenuOpened: true,
    panelMenuOpened: false,
    launcherMenuOpened: false,
    targetWindowState: 'maximized',
  },
};

export const PanelMenu: Story = {
  name: 'Panel menu',
  args: {
    windowMenuOpened: false,
    panelMenuOpened: true,
    launcherMenuOpened: false,
  },
};

export const LauncherMenu: Story = {
  name: 'Launcher menu',
  args: {
    windowMenuOpened: false,
    panelMenuOpened: false,
    launcherMenuOpened: true,
  },
};

export const AllClosed: Story = {
  name: 'All menus closed',
  args: {
    windowMenuOpened: false,
    panelMenuOpened: false,
    launcherMenuOpened: false,
  },
};

const InteractiveExample = () => {
  const {
    windowMenuOpened,
    panelMenuOpened,
    launcherMenuOpened,
    position,
    targetWindowId,
    openWindowMenu,
    openPanelMenu,
    closeMenu,
  } = useTaskbarContextMenu();

  const windows = [
    { id: 'win-1', title: 'Notepad', state: 'normal' as const },
    { id: 'win-2', title: 'Files', state: 'minimized' as const },
  ];

  const currentState = targetWindowId
    ? (windows.find(w => w.id === targetWindowId)?.state ?? 'normal')
    : 'normal';

  return (
    <div
      style={{
        height: '100vh',
        background: 'var(--mantine-color-body)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ flex: 1, padding: 20 }}>
        <p style={{ color: 'var(--mantine-color-text)' }}>
          Right-click on any button below to open its context menu. The menu state is now unified -
          opening one menu will automatically close any other open menu.
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {windows.map(w => (
            <button
              key={w.id}
              onContextMenu={e => openWindowMenu(e, w.id)}
              style={{
                padding: '8px 16px',
                background: 'var(--mantine-color-default)',
                border: '1px solid var(--mantine-color-default-border)',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              {w.title}
            </button>
          ))}
        </div>
      </div>
      <div
        style={{
          padding: 20,
          background: 'var(--mantine-color-gray-1)',
          borderTop: '1px solid var(--mantine-color-gray-3)',
        }}
        onContextMenu={e => {
          e.preventDefault();
          openPanelMenu(e);
        }}
      >
        <span>Right-click on this area for panel menu</span>
      </div>
      <TaskbarContextMenu
        windowMenuOpened={windowMenuOpened}
        panelMenuOpened={panelMenuOpened}
        launcherMenuOpened={launcherMenuOpened}
        menuPosition={position}
        targetWindowId={targetWindowId}
        targetWindowState={currentState}
        onCloseWindow={() => closeMenu()}
        onMinimizeWindow={() => closeMenu()}
        onMaximizeWindow={() => closeMenu()}
        onRestoreWindow={() => closeMenu()}
        onClose={() => closeMenu()}
      />
    </div>
  );
};

export const Interactive: Story = {
  name: 'Interactive Example',
  render: () => <InteractiveExample />,
};
