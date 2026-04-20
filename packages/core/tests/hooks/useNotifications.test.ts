// @vitest-environment jsdom
import '../../src/test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNotifications } from '../../src';

const addNotificationSpy = vi.fn();
const removeNotificationSpy = vi.fn();

vi.mock('../../src/stores/desktopStore', () => ({
  useDesktopStore: vi.fn((selector: (state: unknown) => unknown) => {
    const state = {
      notifications: [] as Array<{ id: string; title: string; message: string }>,
      addNotification: addNotificationSpy.mockImplementation(
        (item: { id: string; title: string; message: string }) => {
          state.notifications.push(item);
          return item.id;
        },
      ),
      removeNotification: removeNotificationSpy.mockImplementation((id: string) => {
        state.notifications = state.notifications.filter(n => n.id !== id);
      }),
    };
    return selector(state);
  }),
}));

describe('useNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return notifications array', () => {
    const { result } = renderHook(() => useNotifications());
    expect(result.current.notifications).toEqual([]);
  });

  it('should return notify function', () => {
    const { result } = renderHook(() => useNotifications());
    expect(typeof result.current.notify).toBe('function');
  });

  it('should return dismiss function', () => {
    const { result } = renderHook(() => useNotifications());
    expect(typeof result.current.dismiss).toBe('function');
  });

  it('should call addNotification when notify is called', () => {
    const { result } = renderHook(() => useNotifications());

    act(() => {
      result.current.notify('Test Title', 'Test message');
    });

    expect(addNotificationSpy).toHaveBeenCalled();
  });

  it('should call removeNotification when dismiss is called', () => {
    const { result } = renderHook(() => useNotifications());

    let notificationId: string = '';
    act(() => {
      notificationId = result.current.notify('Test', 'Message');
    });

    act(() => {
      result.current.dismiss(notificationId);
    });

    expect(removeNotificationSpy).toHaveBeenCalled();
  });
});
