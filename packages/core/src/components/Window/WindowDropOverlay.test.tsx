// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderWithMantine } from '../../test/Utils/renderWithMantine';

const { mockUseWindowDropZone, mockGetContentData } = vi.hoisted(() => ({
  mockUseWindowDropZone: vi.fn(),
  mockGetContentData: vi.fn(() => undefined) as ReturnType<typeof vi.fn> & {
    mockReturnValue: (value: Record<string, unknown> | undefined) => void;
  },
}));

vi.mock('../../hooks/useDragDrop', () => ({
  useWindowDropZone: mockUseWindowDropZone,
}));

vi.mock('../../hooks/useDynamicIcon', () => ({
  useFcIconElement: () => <svg data-testid="cancel-icon" />,
  useFcIcon: () => () => <svg />,
}));

vi.mock('../../stores/settingsStore', () => ({
  useSettingsStore: vi.fn(() => 0.2),
}));

vi.mock('./useAppReady', () => ({
  useAppReady: () => ({ getContentData: mockGetContentData }),
}));

import WindowDropOverlay from './WindowDropOverlay';
import { useSettingsStore } from '../../stores/settingsStore';

const defaultDropZone = {
  setNodeRef: vi.fn(),
  isOver: false,
  isDragging: false,
  isCompatible: false,
  isIncompatible: false,
};

describe('WindowDropOverlay', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseWindowDropZone.mockReturnValue({ ...defaultDropZone });
    mockGetContentData.mockReturnValue(null);
  });

  const renderOverlay = (props = { windowId: 'win-1', appId: 'files' }) => {
    return render(<WindowDropOverlay {...props} />, { wrapper: renderWithMantine });
  };

  it('returns null when isDragging=false', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({ ...defaultDropZone, isDragging: false });

    // Act
    renderOverlay();

    // Assert — no overlay root rendered
    expect(document.querySelector('[class*="overlayRoot"]')).toBeNull();
    expect(screen.queryByTestId('window-drop-overlay')).toBeNull();
  });

  it('renders the overlay root div when isDragging=true', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({ ...defaultDropZone, isDragging: true });

    // Act
    const { container } = renderOverlay();

    // Assert
    expect(container.querySelector('[style]')).not.toBeNull();
  });

  it('shows compatible overlay when isOver && isCompatible', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({
      ...defaultDropZone,
      isDragging: true,
      isOver: true,
      isCompatible: true,
      isIncompatible: false,
    });

    // Act
    renderOverlay();

    // Assert
    expect(screen.getByTestId('window-drop-overlay')).toBeInTheDocument();
    expect(screen.queryByTestId('window-drop-overlay-incompatible')).toBeNull();
  });

  it('shows incompatible overlay when isOver && isIncompatible', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({
      ...defaultDropZone,
      isDragging: true,
      isOver: true,
      isCompatible: false,
      isIncompatible: true,
    });

    // Act
    renderOverlay();

    // Assert
    expect(screen.getByTestId('window-drop-overlay-incompatible')).toBeInTheDocument();
    expect(screen.queryByTestId('window-drop-overlay')).toBeNull();
  });

  it('shows cancel icon inside the incompatible overlay', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({
      ...defaultDropZone,
      isDragging: true,
      isOver: true,
      isIncompatible: true,
    });

    // Act
    renderOverlay();

    // Assert
    expect(screen.getByTestId('cancel-icon')).toBeInTheDocument();
  });

  it('shows no overlay content when isDragging but not isOver', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({
      ...defaultDropZone,
      isDragging: true,
      isOver: false,
      isCompatible: false,
      isIncompatible: false,
    });

    // Act
    renderOverlay();

    // Assert — root rendered but no overlay children
    expect(screen.queryByTestId('window-drop-overlay')).toBeNull();
    expect(screen.queryByTestId('window-drop-overlay-incompatible')).toBeNull();
  });

  it('passes windowId and appId to useWindowDropZone', () => {
    // Arrange
    mockUseWindowDropZone.mockReturnValue({ ...defaultDropZone, isDragging: false });

    // Act
    renderOverlay({ windowId: 'win-99', appId: 'pdf' });

    // Assert
    expect(mockUseWindowDropZone).toHaveBeenCalledWith(
      expect.objectContaining({ windowId: 'win-99', appId: 'pdf' }),
    );
  });

  it('passes currentFolderId from contentData to useWindowDropZone', () => {
    // Arrange
    mockGetContentData.mockReturnValue({ currentFolderId: 'folder-xyz' });
    mockUseWindowDropZone.mockReturnValue({ ...defaultDropZone, isDragging: false });

    // Act
    renderOverlay({ windowId: 'win-1', appId: 'files' });

    // Assert
    expect(mockUseWindowDropZone).toHaveBeenCalledWith(
      expect.objectContaining({ currentFolderId: 'folder-xyz' }),
    );
  });

  it('applies --animation-duration CSS variable from settingsStore', () => {
    // Arrange
    vi.mocked(useSettingsStore).mockReturnValue(
      0.5 as unknown as ReturnType<typeof useSettingsStore>,
    );
    mockUseWindowDropZone.mockReturnValue({ ...defaultDropZone, isDragging: true });

    // Act
    const { container } = renderOverlay();

    // Assert — the overlayRoot div has the inline style; querySelector('[style]') finds the first element with a style attr
    const overlayRoot = container.querySelector<HTMLElement>('[style]');
    expect(overlayRoot).not.toBeNull();
    expect(overlayRoot!.style.getPropertyValue('--animation-duration')).toBe('0.5s');
  });
});
