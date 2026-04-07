import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// --- Mocks ---

const mockNotifications = [{ id: 'n1', title: 'Test', message: 'Hello' }];
const mockAddNotification = vi.fn();
const mockRemoveNotification = vi.fn();

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: vi.fn((selector: (s: unknown) => unknown) =>
    selector({
      notifications: mockNotifications,
      addNotification: mockAddNotification,
      removeNotification: mockRemoveNotification,
    }),
  ),
}));

// Import after mocks
import { useNotifications } from './useNotifications';

// ---

describe('useNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns notifications from the store', () => {
    // Act
    const { result } = renderHook(() => useNotifications());

    // Assert
    expect(result.current.notifications).toBe(mockNotifications);
  });

  it('notify calls addNotification with correct shape', () => {
    // Arrange
    const { result } = renderHook(() => useNotifications());

    // Act
    act(() => {
      result.current.notify('Title', 'Message', { fcIcon: 'FcInfo' });
    });

    // Assert
    expect(mockAddNotification).toHaveBeenCalledOnce();
    expect(mockAddNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Title',
        message: 'Message',
        fcIcon: 'FcInfo',
      }),
    );
  });

  it('notify returns the generated notification id', () => {
    // Arrange
    const { result } = renderHook(() => useNotifications());

    // Act
    let id: string | undefined;
    act(() => {
      id = result.current.notify('T', 'M');
    });

    // Assert
    expect(typeof id).toBe('string');
    expect(id!.length).toBeGreaterThan(0);
  });

  it('dismiss calls removeNotification with the given id', () => {
    // Arrange
    const { result } = renderHook(() => useNotifications());

    // Act
    act(() => {
      result.current.dismiss('n1');
    });

    // Assert
    expect(mockRemoveNotification).toHaveBeenCalledWith('n1');
  });

  it('notify without options does not include undefined icon', () => {
    // Arrange
    const { result } = renderHook(() => useNotifications());

    // Act
    act(() => {
      result.current.notify('No icon', 'message');
    });

    // Assert
    const calledWith = mockAddNotification.mock.calls[0][0] as Record<string, unknown>;
    expect(calledWith.fcIcon).toBeUndefined();
  });
});
