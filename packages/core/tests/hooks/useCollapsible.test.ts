// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCollapsible } from '../../src';

describe('useCollapsible', () => {
  it('should initialize with empty expanded set', () => {
    const { result } = renderHook(() => useCollapsible());

    expect(result.current.expanded.size).toBe(0);
    expect(result.current.isExpanded('any-id')).toBe(false);
  });

  it('should initialize with provided expanded set', () => {
    const initialExpanded = new Set(['folder-1', 'folder-2']);
    const { result } = renderHook(() => useCollapsible(initialExpanded));

    expect(result.current.expanded.size).toBe(2);
    expect(result.current.isExpanded('folder-1')).toBe(true);
    expect(result.current.isExpanded('folder-2')).toBe(true);
    expect(result.current.isExpanded('folder-3')).toBe(false);
  });

  describe('toggle', () => {
    it('should expand a collapsed item', () => {
      const { result } = renderHook(() => useCollapsible());

      act(() => {
        result.current.toggle('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(true);
    });

    it('should collapse an expanded item', () => {
      const initialExpanded = new Set(['folder-1']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      act(() => {
        result.current.toggle('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(false);
    });

    it('should toggle multiple items independently', () => {
      const { result } = renderHook(() => useCollapsible());

      act(() => {
        result.current.toggle('folder-1');
        result.current.toggle('folder-2');
      });

      expect(result.current.isExpanded('folder-1')).toBe(true);
      expect(result.current.isExpanded('folder-2')).toBe(true);

      act(() => {
        result.current.toggle('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(false);
      expect(result.current.isExpanded('folder-2')).toBe(true);
    });
  });

  describe('expand', () => {
    it('should expand a collapsed item', () => {
      const { result } = renderHook(() => useCollapsible());

      act(() => {
        result.current.expand('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(true);
    });

    it('should not affect already expanded item', () => {
      const initialExpanded = new Set(['folder-1']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      act(() => {
        result.current.expand('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(true);
    });
  });

  describe('collapse', () => {
    it('should collapse an expanded item', () => {
      const initialExpanded = new Set(['folder-1']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      act(() => {
        result.current.collapse('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(false);
    });

    it('should not affect already collapsed item', () => {
      const { result } = renderHook(() => useCollapsible());

      act(() => {
        result.current.collapse('folder-1');
      });

      expect(result.current.isExpanded('folder-1')).toBe(false);
    });
  });

  describe('expandAll', () => {
    it('should expand all provided ids', () => {
      const { result } = renderHook(() => useCollapsible());

      act(() => {
        result.current.expandAll(['folder-1', 'folder-2', 'folder-3']);
      });

      expect(result.current.expanded.size).toBe(3);
      expect(result.current.isExpanded('folder-1')).toBe(true);
      expect(result.current.isExpanded('folder-2')).toBe(true);
      expect(result.current.isExpanded('folder-3')).toBe(true);
    });

    it('should replace existing expanded items', () => {
      const initialExpanded = new Set(['folder-old']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      act(() => {
        result.current.expandAll(['folder-1', 'folder-2']);
      });

      expect(result.current.isExpanded('folder-old')).toBe(false);
      expect(result.current.isExpanded('folder-1')).toBe(true);
      expect(result.current.isExpanded('folder-2')).toBe(true);
    });
  });

  describe('collapseAll', () => {
    it('should collapse all items', () => {
      const initialExpanded = new Set(['folder-1', 'folder-2', 'folder-3']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      act(() => {
        result.current.collapseAll();
      });

      expect(result.current.expanded.size).toBe(0);
      expect(result.current.isExpanded('folder-1')).toBe(false);
      expect(result.current.isExpanded('folder-2')).toBe(false);
      expect(result.current.isExpanded('folder-3')).toBe(false);
    });
  });

  describe('reset', () => {
    it('should collapse all items', () => {
      const initialExpanded = new Set(['folder-1', 'folder-2']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      act(() => {
        result.current.reset();
      });

      expect(result.current.expanded.size).toBe(0);
      expect(result.current.isExpanded('folder-1')).toBe(false);
      expect(result.current.isExpanded('folder-2')).toBe(false);
    });

    it('should reset to empty when called after expanding items', () => {
      const { result } = renderHook(() => useCollapsible());

      act(() => {
        result.current.expand('folder-1');
        result.current.expand('folder-2');
      });

      expect(result.current.expanded.size).toBe(2);

      act(() => {
        result.current.reset();
      });

      expect(result.current.expanded.size).toBe(0);
      expect(result.current.isExpanded('folder-1')).toBe(false);
      expect(result.current.isExpanded('folder-2')).toBe(false);
    });
  });

  describe('isExpanded', () => {
    it('should return true for expanded items', () => {
      const initialExpanded = new Set(['folder-1']);
      const { result } = renderHook(() => useCollapsible(initialExpanded));

      expect(result.current.isExpanded('folder-1')).toBe(true);
    });

    it('should return false for collapsed items', () => {
      const { result } = renderHook(() => useCollapsible());

      expect(result.current.isExpanded('folder-1')).toBe(false);
    });
  });
});
