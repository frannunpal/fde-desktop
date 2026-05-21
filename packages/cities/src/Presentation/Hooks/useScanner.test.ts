import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useScanner } from './useScanner';

describe('useScanner', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
    useCitiesStore.getState().createDefaultScene();
  });

  describe('initial state', () => {
    it('reads scannerEnabled from building-mesh node (default false)', () => {
      const { result } = renderHook(() => useScanner());
      expect(result.current.enabled).toBe(false);
    });

    it('reads scannerEnabled=true when building-mesh node has it set', () => {
      const node = useCitiesStore
        .getState()
        .sceneNodes.find(n => n.schemaType === 'building-mesh')!;
      useCitiesStore.getState().updateNodeProperty(node.id, 'scannerEnabled', true);
      const { result } = renderHook(() => useScanner());
      expect(result.current.enabled).toBe(true);
    });
  });

  describe('setEnabled', () => {
    it('sets scannerEnabled to true on building-mesh node', () => {
      const { result } = renderHook(() => useScanner());
      act(() => {
        result.current.setEnabled(true);
      });
      const node = useCitiesStore
        .getState()
        .sceneNodes.find(n => n.schemaType === 'building-mesh')!;
      expect(node.values.scannerEnabled).toBe(true);
      expect(result.current.enabled).toBe(true);
    });

    it('sets scannerEnabled to false on building-mesh node', () => {
      const node = useCitiesStore
        .getState()
        .sceneNodes.find(n => n.schemaType === 'building-mesh')!;
      useCitiesStore.getState().updateNodeProperty(node.id, 'scannerEnabled', true);
      const { result } = renderHook(() => useScanner());
      act(() => {
        result.current.setEnabled(false);
      });
      expect(result.current.enabled).toBe(false);
    });
  });

  describe('toggle', () => {
    it('toggles scannerEnabled from false to true', () => {
      const { result } = renderHook(() => useScanner());
      expect(result.current.enabled).toBe(false);
      act(() => {
        result.current.toggle();
      });
      expect(result.current.enabled).toBe(true);
    });

    it('toggles scannerEnabled from true to false', () => {
      const node = useCitiesStore
        .getState()
        .sceneNodes.find(n => n.schemaType === 'building-mesh')!;
      useCitiesStore.getState().updateNodeProperty(node.id, 'scannerEnabled', true);
      const { result } = renderHook(() => useScanner());
      expect(result.current.enabled).toBe(true);
      act(() => {
        result.current.toggle();
      });
      expect(result.current.enabled).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('setEnabled is a no-op when no building-mesh node exists', () => {
      // Remove all scene nodes
      useCitiesStore.getState().reset();
      const { result } = renderHook(() => useScanner());
      expect(result.current.enabled).toBe(false);
      act(() => {
        // Should not throw
        result.current.setEnabled(true);
      });
      expect(result.current.enabled).toBe(false);
    });

    it('toggle is a no-op when no building-mesh node exists', () => {
      useCitiesStore.getState().reset();
      const { result } = renderHook(() => useScanner());
      expect(() => {
        act(() => {
          result.current.toggle();
        });
      }).not.toThrow();
      expect(result.current.enabled).toBe(false);
    });
  });

  describe('handler stability', () => {
    it('returns stable references across re-renders', () => {
      const { result, rerender } = renderHook(() => useScanner());
      const first = result.current;
      rerender();
      expect(result.current.setEnabled).toBe(first.setEnabled);
      expect(result.current.toggle).toBe(first.toggle);
    });
  });
});
