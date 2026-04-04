// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createElement as h } from 'react';
import { useDragDropState } from './useDragDropState';
import { DragDropStateContext } from './DragDropStateContext.tsx';
import type { DragDropContextValue } from './types';

describe('useDragDropState', () => {
  it('should throw error when used outside of provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useDragDropState());
    }).toThrow('useDragDropState must be used within a DragDropProvider');

    consoleError.mockRestore();
  });

  it('should return context value when used within provider', () => {
    const mockValue: DragDropContextValue = {
      activeItem: null,
      overTarget: null,
    };

    const wrapper = ({ children }: { children: React.ReactNode }) =>
      h(DragDropStateContext.Provider, { value: mockValue }, children);

    const { result } = renderHook(() => useDragDropState(), { wrapper });

    expect(result.current).toEqual(mockValue);
  });

  it('should return active item from context', () => {
    const mockValue: DragDropContextValue = {
      activeItem: {
        type: 'app',
        id: 'test-app',
        name: 'Test App',
        sourceId: 'available-apps',
        sourceType: 'available-apps',
      },
      overTarget: null,
    };

    const wrapper = ({ children }: { children: React.ReactNode }) =>
      h(DragDropStateContext.Provider, { value: mockValue }, children);

    const { result } = renderHook(() => useDragDropState(), { wrapper });

    expect(result.current.activeItem).not.toBeNull();
    expect(result.current.activeItem?.id).toBe('test-app');
  });

  it('should return over target from context', () => {
    const mockValue: DragDropContextValue = {
      activeItem: null,
      overTarget: {
        type: 'launcher-folder',
        id: 'folder-1',
        name: 'My Folder',
        accepts: ['app'],
      },
    };

    const wrapper = ({ children }: { children: React.ReactNode }) =>
      h(DragDropStateContext.Provider, { value: mockValue }, children);

    const { result } = renderHook(() => useDragDropState(), { wrapper });

    expect(result.current.overTarget).not.toBeNull();
    expect(result.current.overTarget?.id).toBe('folder-1');
  });
});
