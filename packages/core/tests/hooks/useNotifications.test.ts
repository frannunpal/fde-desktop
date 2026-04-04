// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNotifications } from '../../src';

vi.mock('@/Presentation/Store/desktopStore', () => ({
  useDesktopStore: vi.fn(selector => {
    const state = {
      notifications: [] as Array<{ id: string; title: string; message: string }>,
      addNotification: vi.fn(item => {
        state.notifications.push(item);
      }),
      removeNotification: vi.fn(id => {
        state.notifications = state.notifications.filter(n => n.id !== id);
      }),
    };
    return selector(state);
  }),
}));

describe('useNotifications', () => {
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

  it.skip('should call addNotification when notify is called', () => {
    const { result } = renderHook(() => useNotifications());

    act(() => {
      result.current.notify('Test Title', 'Test message');
    });

    expect(result.current.addNotification).toHaveBeenCalled();
  });

  it.skip('should call removeNotification when dismiss is called', () => {
    const { result } = renderHook(() => useNotifications());

    let notificationId: string = '';
    act(() => {
      notificationId = result.current.notify('Test', 'Message');
    });

    act(() => {
      result.current.dismiss(notificationId);
    });

    expect(result.current.removeNotification).toHaveBeenCalled();
  });
});
