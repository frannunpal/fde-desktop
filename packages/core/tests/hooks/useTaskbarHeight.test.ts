// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTaskbarHeight } from '../../src';

describe('useTaskbarHeight', () => {
  it('should return ref and initial height of 0', () => {
    const { result } = renderHook(() => useTaskbarHeight(false));

    expect(result.current.menuRef).toBeDefined();
    expect(result.current.menuHeight).toBe(0);
  });

  it('should measure height when opened becomes true', () => {
    const { result, rerender } = renderHook(({ opened }) => useTaskbarHeight(opened), {
      initialProps: { opened: false },
    });

    expect(result.current.menuHeight).toBe(0);

    const mockElement = {
      offsetHeight: 150,
    } as unknown as HTMLDivElement;

    result.current.menuRef.current = mockElement;

    rerender({ opened: true });

    expect(result.current.menuHeight).toBe(150);
  });

  it('should not update height when menu is closed', () => {
    const { result, rerender } = renderHook(({ opened }) => useTaskbarHeight(opened), {
      initialProps: { opened: false },
    });

    const mockElement = {
      offsetHeight: 150,
    } as unknown as HTMLDivElement;

    result.current.menuRef.current = mockElement;

    rerender({ opened: true });
    expect(result.current.menuHeight).toBe(150);

    rerender({ opened: false });
    expect(result.current.menuHeight).toBe(150);
  });

  it('should remeasure height when reopened after close', () => {
    const { result, rerender } = renderHook(({ opened }) => useTaskbarHeight(opened), {
      initialProps: { opened: false },
    });

    const mockElement = {
      offsetHeight: 100,
    } as unknown as HTMLDivElement;
    result.current.menuRef.current = mockElement;

    rerender({ opened: true });
    expect(result.current.menuHeight).toBe(100);

    rerender({ opened: false });

    Object.defineProperty(mockElement, 'offsetHeight', { value: 200, writable: true });

    rerender({ opened: true });
    expect(result.current.menuHeight).toBe(200);
  });
});
