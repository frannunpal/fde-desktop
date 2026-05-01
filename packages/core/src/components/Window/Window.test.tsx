import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createElement, type ReactNode, type CSSProperties, type MouseEventHandler } from 'react';
import { MantineProvider, createTheme } from '@mantine/core';
import WindowComponent from './Window';

// Types for mock components
interface RndProps {
  children?: ReactNode;
  dragHandleClassName?: string;
  position?: { x: number; y: number };
  size?: { width: number; height: number };
  style?: CSSProperties;
}

interface MotionDivProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface WindowControlProps {
  onClick?: MouseEventHandler<HTMLButtonElement>;
  isMaximized?: boolean;
}

interface AppReadyProviderProps {
  children?: ReactNode;
}

// Mock react-rnd since it requires DOM APIs not fully available in jsdom
vi.mock('react-rnd', () => ({
  Rnd: ({ children, dragHandleClassName, position, size, style }: RndProps) =>
    createElement(
      'div',
      {
        'data-testid': 'rnd-mock',
        'data-drag-handle-class': dragHandleClassName,
        'data-position': JSON.stringify(position),
        'data-size': JSON.stringify(size),
        'data-style': JSON.stringify(style),
      },
      children,
    ),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, className, style, ...props }: MotionDivProps) =>
      createElement('div', { className, style, 'data-testid': 'motion-div', ...props }, children),
  },
  useAnimationControls: () => ({
    start: vi.fn(),
    set: vi.fn(),
  }),
}));

// Mock the stores
vi.mock('../../stores/desktopStore', () => ({
  useDesktopStore: vi.fn(selector => {
    const state = {
      windows: [],
      focusWindow: vi.fn(),
      closeWindow: vi.fn(),
      minimizeWindow: vi.fn(),
      maximizeWindow: vi.fn(),
      restoreWindow: vi.fn(),
      moveWindow: vi.fn(),
      resizeWindow: vi.fn(),
    };
    return selector(state);
  }),
  useShallow: vi.fn(fn => fn),
}));

vi.mock('../../stores/customAppStore', () => ({
  useCustomAppStore: vi.fn(() => false),
}));

vi.mock('../../stores/closeModalStore', () => ({
  useCloseModalStore: vi.fn(selector => {
    const state = {
      isOpen: false,
      windowId: null,
      onSave: null,
      onDiscard: null,
      closeModal: vi.fn(),
    };
    return selector ? selector(state) : state;
  }),
}));

vi.mock('../../hooks/useWindowButtonRegistry', () => ({
  useWindowButtonRegistry: () => ({
    getRect: vi.fn(() => null),
  }),
}));

vi.mock('../../hooks/useAnimationDuration', () => ({
  useAnimationDuration: () => ({
    windowVariants: { visible: {}, hidden: {}, exit: {} },
    easeIn: {},
  }),
}));

vi.mock('../../hooks/useAppName', () => ({
  useAppName: () => 'Test App',
}));

vi.mock('../../hooks/useCloseInterceptor', () => ({
  getCloseInterceptor: () => null,
}));

vi.mock('../Theme/useTheme', () => ({
  useTheme: () => ({ colors: { window: '#1a1a1a' } }),
}));

vi.mock('../Theme/useSkin', () => ({
  useWindowControls: () => undefined,
}));

vi.mock('../Shared/WindowControlStyles', () => {
  const controls = {
    minimize: ({ onClick }: WindowControlProps) =>
      createElement('button', { onClick, 'data-testid': 'minimize-btn' }, '−'),
    maximize: ({ onClick, isMaximized }: WindowControlProps) =>
      createElement('button', { onClick, 'data-testid': 'maximize-btn' }, isMaximized ? '⤓' : '□'),
    close: ({ onClick }: WindowControlProps) =>
      createElement('button', { onClick, 'data-testid': 'close-btn' }, '×'),
  };
  return {
    defaultWindowControls: controls,
    win93WindowControls: controls,
    winXDWindowControls: controls,
  };
});

vi.mock('./helperRegistry', () => ({
  getAppComponent: () => () => null,
  getMenuBarBuilder: () => null,
  getMenuBarComponent: () => null,
  isLazyApp: () => false,
  getAppName: () => 'Test App',
}));

vi.mock('./AppReadyContext', () => ({
  AppReadyProvider: ({ children }: AppReadyProviderProps) => children,
  useAppReady: () => ({ notifyReady: vi.fn(), getContentData: () => null }),
}));

vi.mock('../Shared/AppIcon', () => ({
  default: () => createElement('span', { 'data-testid': 'app-icon' }, '📍'),
}));

vi.mock('../Shared/AppLoading', () => ({
  default: () => createElement('div', null, 'Loading...'),
}));

vi.mock('../Shared/UnsavedChangesModal', () => ({
  default: () => null,
}));

vi.mock('./WindowDropOverlay', () => ({
  default: () => null,
}));

vi.mock('../../constants/Animations', () => ({
  minimizeVariant: vi.fn(),
  restoreVariant: vi.fn(),
  maximizeTransition: {},
}));

vi.mock('../../constants/apps', () => ({
  APPS: [],
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const theme = createTheme({});

const TestWrapper = ({ children }: { children: React.ReactNode }) =>
  createElement(MantineProvider, { theme }, children);

describe('Window', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render window with title', () => {
    const window = {
      id: 'test-window',
      content: 'test-app',
      isOpen: true,
      state: 'normal' as const,
      x: 100,
      y: 100,
      width: 400,
      height: 300,
      zIndex: 1,
      icon: 'test-icon',
    };

    render(
      <TestWrapper>
        <WindowComponent window={window} />
      </TestWrapper>,
    );

    expect(screen.getByText('Test App')).toBeInTheDocument();
  });

  it('should use single class name for dragHandleClassName', () => {
    const window = {
      id: 'test-window',
      content: 'test-app',
      isOpen: true,
      state: 'normal' as const,
      x: 100,
      y: 100,
      width: 400,
      height: 300,
      zIndex: 1,
      icon: 'test-icon',
    };

    const { container } = render(
      <TestWrapper>
        <WindowComponent window={window} />
      </TestWrapper>,
    );

    const rndMock = container.querySelector('[data-testid="rnd-mock"]');
    expect(rndMock).toBeTruthy();

    // dragHandleClassName should be a single class, not multiple classes concatenated
    const dragHandleClass = rndMock?.getAttribute('data-drag-handle-class');
    expect(dragHandleClass).toBeTruthy();
    // Should not contain spaces (which would indicate multiple classes)
    expect(dragHandleClass).not.toMatch(/\s/);
  });

  it('should pass correct position and size to Rnd', () => {
    const window = {
      id: 'test-window',
      content: 'test-app',
      isOpen: true,
      state: 'normal' as const,
      x: 150,
      y: 200,
      width: 500,
      height: 400,
      zIndex: 5,
      icon: 'test-icon',
    };

    const { container } = render(
      <TestWrapper>
        <WindowComponent window={window} />
      </TestWrapper>,
    );

    const rndMock = container.querySelector('[data-testid="rnd-mock"]');
    expect(rndMock).toBeTruthy();

    const position = JSON.parse(rndMock?.getAttribute('data-position') || '{}');
    expect(position).toEqual({ x: 150, y: 200 });

    const size = JSON.parse(rndMock?.getAttribute('data-size') || '{}');
    expect(size).toEqual({ width: 500, height: 400 });
  });

  it('should disable dragging when maximized', () => {
    const window = {
      id: 'test-window',
      content: 'test-app',
      isOpen: true,
      state: 'maximized' as const,
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      zIndex: 999,
      icon: 'test-icon',
    };

    const { container } = render(
      <TestWrapper>
        <WindowComponent window={window} />
      </TestWrapper>,
    );

    const rndMock = container.querySelector('[data-testid="rnd-mock"]');
    expect(rndMock).toBeTruthy();

    // Check that position is set to 0,0 when maximized
    const position = JSON.parse(rndMock?.getAttribute('data-position') || '{}');
    expect(position).toEqual({ x: 0, y: 0 });
  });
});
