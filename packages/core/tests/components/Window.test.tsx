// @vitest-environment jsdom
import '../../src/test/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { setupDesktopTest } from '../../src/test/Utils/setupDesktopTest';
import { makeWindow } from '../../src/test/Utils/makeWindow';
import { makeWindowInput } from '../../src/test/Utils/makeWindowInput';
import { renderWithMantine as wrapper } from '../../src/test/Utils/renderWithMantine';
import { resetDesktopStore } from '../../src/test/Utils/resetDesktopStore';
import { initCoreRegistry } from '../../src/components/Window/helperRegistry';

vi.mock('react-rnd', () => import('../../src/test/__mocks__/react-rnd.mock'));
vi.mock('framer-motion', () => import('../../src/test/__mocks__/framer-motion.mock'));
vi.mock('../../src/hooks/useWindowButtonRegistry', () => ({
  useWindowButtonRegistry: () => ({ getRect: () => undefined }),
}));
vi.mock('../../src/hooks/useDynamicIcon', () => import('../../src/test/__mocks__/hooks.mock'));
vi.mock('../../src/hooks/useAppName', () => ({
  useAppName: () => 'Notepad',
}));

const localStorageMock = setupDesktopTest();

const { useDesktopStore } = await import('../../src/stores/desktopStore');
const { default: Window } = await import('../../src/components/Window/Window');
const { useCloseModalStore } = await import('../../src/stores/closeModalStore');

describe('Window component', () => {
  beforeEach(() => {
    vi.spyOn(global, 'fetch').mockResolvedValue(new Response('', { status: 200 }));
    resetDesktopStore(useDesktopStore, localStorageMock);
    initCoreRegistry();
    useCloseModalStore.getState().closeModal();
    useCloseModalStore.setState({
      isOpen: false,
      windowId: null,
      onSave: null,
      onDiscard: null,
    });
  });

  it('should render the window title', async () => {
    render(<Window window={makeWindow()} />, { wrapper });
    expect(await screen.findByText('Notepad')).toBeInTheDocument();
  });

  it('should render the emoji icon in the titlebar when icon is provided', async () => {
    const { container } = render(<Window window={makeWindow({ icon: '📝' })} />, { wrapper });
    await waitFor(() => {
      const emojiSpan = container.querySelector('span[aria-hidden="true"]');
      expect(emojiSpan).toHaveTextContent('📝');
    });
  });

  it('should render minimize, maximize and close buttons', async () => {
    render(<Window window={makeWindow()} />, { wrapper });
    expect(await screen.findByLabelText('window:window.ariaLabels.minimize')).toBeInTheDocument();
    expect(screen.getByLabelText('window:window.ariaLabels.maximize')).toBeInTheDocument();
    expect(screen.getByLabelText('window:window.ariaLabels.close')).toBeInTheDocument();
  });

  it('should render the window title bar for any content type', async () => {
    render(<Window window={makeWindow({ content: 'calendar' })} />, { wrapper });
    expect(await screen.findByText('Notepad')).toBeInTheDocument();
  });

  it('should not render when isOpen is false', async () => {
    render(<Window window={makeWindow({ isOpen: false })} />, { wrapper });
    expect(screen.queryByText('Notepad')).not.toBeInTheDocument();
  });

  it('should be hidden (not visible) when state is minimized', async () => {
    // Act
    render(<Window window={makeWindow({ state: 'minimized' })} />, { wrapper });

    // Assert — window stays in DOM but the Rnd wrapper is hidden via visibility:hidden
    const rndContainer = await screen.findByTestId('rnd-container');
    expect(rndContainer).toHaveStyle({ visibility: 'hidden' });
  });

  it('should show Restore button when maximized', async () => {
    // Act
    render(<Window window={makeWindow({ state: 'maximized' })} />, { wrapper });

    // Assert
    expect(await screen.findByLabelText('window:window.ariaLabels.restore')).toBeInTheDocument();
    expect(screen.queryByLabelText('window:window.ariaLabels.maximize')).not.toBeInTheDocument();
  });

  it('should call closeWindow when close button is clicked', async () => {
    // Arrange
    useDesktopStore.getState().openWindow(makeWindowInput());
    const win = useDesktopStore.getState().windows[0];
    render(<Window window={win} />, { wrapper });

    // Act
    await act(async () => {
      fireEvent.click(screen.getByLabelText('window:window.ariaLabels.close'));
    });

    // Assert — animation is mocked (controls.start resolves instantly)
    await waitFor(() => {
      expect(useDesktopStore.getState().windows).toHaveLength(0);
    });
  });

  it('should minimize window when minimize button is clicked', async () => {
    // Arrange
    useDesktopStore.getState().openWindow(makeWindowInput());
    const win = useDesktopStore.getState().windows[0];
    render(<Window window={win} />, { wrapper });

    // Act
    await act(async () => {
      fireEvent.click(screen.getByLabelText('window:window.ariaLabels.minimize'));
    });

    // Assert
    await waitFor(() => {
      expect(useDesktopStore.getState().windows[0].state).toBe('minimized');
    });
  });

  it('should not render maximize button when canMaximize is false', () => {
    // Act
    render(<Window window={makeWindow({ canMaximize: false })} />, { wrapper });

    // Assert
    expect(screen.queryByLabelText('window:window.ariaLabels.maximize')).not.toBeInTheDocument();
    expect(screen.getByLabelText('window:window.ariaLabels.minimize')).toBeInTheDocument();
    expect(screen.getByLabelText('window:window.ariaLabels.close')).toBeInTheDocument();
  });

  it('should render maximize button when canMaximize is true', () => {
    // Act
    render(<Window window={makeWindow({ canMaximize: true })} />, { wrapper });

    // Assert
    expect(screen.getByLabelText('window:window.ariaLabels.maximize')).toBeInTheDocument();
  });

  it('should show focus overlay when window is not focused (lower zIndex)', () => {
    // Arrange — open two windows; w1 has lower zIndex
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 1
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 2
    const w1 = useDesktopStore.getState().windows[0];

    // Act
    render(<Window window={w1} />, { wrapper });

    // Assert
    expect(screen.getByTestId('focus-overlay')).toBeInTheDocument();
  });

  it('should not show focus overlay when window is focused (highest zIndex)', () => {
    // Arrange — single window is always focused
    useDesktopStore.getState().openWindow(makeWindowInput());
    const win = useDesktopStore.getState().windows[0];

    // Act
    render(<Window window={win} />, { wrapper });

    // Assert
    expect(screen.queryByTestId('focus-overlay')).not.toBeInTheDocument();
  });

  it('should call focusWindow when clicking the focus overlay', () => {
    // Arrange — open two windows; w1 has lower zIndex
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 1
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 2
    const w1 = useDesktopStore.getState().windows[0];
    render(<Window window={w1} />, { wrapper });

    // Act
    fireEvent.mouseDown(screen.getByTestId('focus-overlay'));

    // Assert — w1 should now have highest zIndex
    const focused = useDesktopStore.getState().windows.find(w => w.id === w1.id)!;
    const other = useDesktopStore.getState().windows.find(w => w.id !== w1.id)!;
    expect(focused.zIndex).toBeGreaterThan(other.zIndex);
  });

  it('should call focusWindow exactly once when clicking the focus overlay (no event bubble)', () => {
    // Arrange — open two windows; w1 has lower zIndex
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 1
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 2
    const w1 = useDesktopStore.getState().windows[0];
    const w2 = useDesktopStore.getState().windows[1];
    render(<Window window={w1} />, { wrapper });

    const zIndexBefore = useDesktopStore.getState().windows.find(w => w.id === w2.id)!.zIndex;

    // Act — click overlay; without stopPropagation this would fire focusWindow twice,
    // advancing the counter by 2 and leaving w2 with an unchanged zIndex that appears
    // lower than expected. With stopPropagation, counter advances by exactly 1.
    fireEvent.mouseDown(screen.getByTestId('focus-overlay'));

    // Assert — w2's zIndex must be unchanged (event did not bubble to Rnd.onMouseDown)
    const w2After = useDesktopStore.getState().windows.find(w => w.id === w2.id)!;
    expect(w2After.zIndex).toBe(zIndexBefore);
  });

  it('should focus window on mouse down', () => {
    // Arrange — open through the store so windowManager tracks zIndex
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 1
    useDesktopStore.getState().openWindow(makeWindowInput()); // zIndex 2
    const [w1, w2] = useDesktopStore.getState().windows;
    render(<Window window={w1} />, { wrapper });

    // Act
    fireEvent.mouseDown(screen.getByTestId('rnd-container'));

    // Assert — w1 should now have highest zIndex (3)
    const focused = useDesktopStore.getState().windows.find(w => w.id === w1.id)!;
    const other = useDesktopStore.getState().windows.find(w => w.id === w2.id)!;
    expect(focused.zIndex).toBeGreaterThan(other.zIndex);
  });

  it('alwaysOnTop window should always have higher zIndex than normal windows', () => {
    // Arrange — open a normal window and an alwaysOnTop window
    useDesktopStore.getState().openWindow(makeWindowInput()); // normal
    useDesktopStore.getState().openWindow(makeWindowInput({ alwaysOnTop: true })); // alwaysOnTop
    const [normal, alwaysOnTop] = useDesktopStore.getState().windows;

    // Assert — alwaysOnTop zIndex must exceed the normal window zIndex
    expect(alwaysOnTop.zIndex).toBeGreaterThan(normal.zIndex);
  });

  it('focusing a normal window should not bring it above an alwaysOnTop window', () => {
    // Arrange
    useDesktopStore.getState().openWindow(makeWindowInput({ alwaysOnTop: true })); // alwaysOnTop
    useDesktopStore.getState().openWindow(makeWindowInput()); // normal
    const alwaysOnTopWin = useDesktopStore.getState().windows[0];
    const normalWin = useDesktopStore.getState().windows[1];

    // Act — focus the normal window
    useDesktopStore.getState().focusWindow(normalWin.id);

    // Assert — alwaysOnTop should still be on top
    const updatedNormal = useDesktopStore.getState().windows.find(w => w.id === normalWin.id)!;
    const updatedAlwaysOnTop = useDesktopStore
      .getState()
      .windows.find(w => w.id === alwaysOnTopWin.id)!;
    expect(updatedAlwaysOnTop.zIndex).toBeGreaterThan(updatedNormal.zIndex);
  });

  it('alwaysOnTop window should show focus overlay when another alwaysOnTop window has higher zIndex', () => {
    // Arrange — two alwaysOnTop windows
    useDesktopStore.getState().openWindow(makeWindowInput({ alwaysOnTop: true })); // lower
    useDesktopStore.getState().openWindow(makeWindowInput({ alwaysOnTop: true })); // higher
    const lowerAlwaysOnTop = useDesktopStore.getState().windows[0];

    // Act
    render(<Window window={lowerAlwaysOnTop} />, { wrapper });

    // Assert — lower alwaysOnTop window should show focus overlay
    expect(screen.getByTestId('focus-overlay')).toBeInTheDocument();
  });

  it('normal window should not show focus overlay even when alwaysOnTop window has higher zIndex', () => {
    // Arrange — one normal window (focused in its group) and one alwaysOnTop window above it
    useDesktopStore.getState().openWindow(makeWindowInput()); // normal, zIndex 1
    useDesktopStore.getState().openWindow(makeWindowInput({ alwaysOnTop: true })); // alwaysOnTop, zIndex > 10000
    const normalWin = useDesktopStore.getState().windows[0];

    // Act
    render(<Window window={normalWin} />, { wrapper });

    // Assert — normal window is focused within its group → no overlay
    expect(screen.queryByTestId('focus-overlay')).not.toBeInTheDocument();
  });

  it('should not render menu bar for apps without a registered menu builder', () => {
    // Act — calendar has no buildMenuBar in AppRegistry
    render(<Window window={makeWindow({ content: 'calendar' })} />, { wrapper });

    // Assert
    expect(screen.queryByRole('menubar')).not.toBeInTheDocument();
  });

  it('should render menu bar for apps with a registered menu builder', async () => {
    // Act — settings has SettingsMenuBar registered in AppRegistry (lazy loaded)
    render(<Window window={makeWindow({ content: 'settings' })} />, { wrapper });

    // Assert — SettingsApp menu bar includes a 'File' menu (wait for lazy load)
    expect(await screen.findByRole('menubar')).toBeInTheDocument();
    expect(await screen.findByText('common:menu.file')).toBeInTheDocument();
  });
});

it('should show modal when closeInterceptor returns false and modal matches current window', async () => {
  // Arrange
  useDesktopStore.getState().openWindow(makeWindowInput());
  const win = useDesktopStore.getState().windows[0];
  render(<Window window={win} />, { wrapper });

  // Register a close interceptor that returns false (isDirty) and opens modal
  const isDirty = true;
  const openModal = useCloseModalStore.getState().openModal;
  const interceptor = () => {
    if (isDirty) {
      openModal(
        win.id,
        () => {},
        () => {},
      );
      return false;
    }
    return true;
  };
  const { registerCloseInterceptor } = await import('../../src/hooks/useCloseInterceptor');
  registerCloseInterceptor(win.id, interceptor);

  // Act - try to close the window
  await act(async () => {
    fireEvent.click(screen.getByLabelText('window:window.ariaLabels.close'));
  });

  // Assert - modal should be visible (interceptor prevented close)
  await waitFor(async () => {
    expect(await screen.findByText('window:unsavedModal.title')).toBeInTheDocument();
  });
});

it('should not show modal when closeInterceptor returns true (not dirty)', async () => {
  // Arrange
  useCloseModalStore.getState().closeModal();
  useDesktopStore.getState().openWindow(makeWindowInput());
  const win = useDesktopStore.getState().windows[0];
  render(<Window window={win} />, { wrapper });

  // Register a close interceptor that returns true (not dirty)
  const interceptor = () => true;
  const { registerCloseInterceptor } = await import('../../src/hooks/useCloseInterceptor');
  registerCloseInterceptor(win.id, interceptor);

  // Act - try to close the window
  await act(async () => {
    fireEvent.click(screen.getByLabelText('window:window.ariaLabels.close'));
  });

  // Assert - window should be closed, no modal visible
  await waitFor(() => {
    expect(screen.queryByText('window:unsavedModal.title')).not.toBeInTheDocument();
    expect(useCloseModalStore.getState().isOpen).toBe(false);
  });
});
