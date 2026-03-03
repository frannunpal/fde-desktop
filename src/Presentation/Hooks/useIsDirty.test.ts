// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useAppTempMemoryStore } = await import('@presentation/Store/AppTempMemory');
const { useIsDirty } = await import('@presentation/Hooks/useIsDirty');

interface TestState {
  value: number;
  name: string;
}

describe('useIsDirty', () => {
  beforeEach(() => {
    localStorageMock.clear();
    useAppTempMemoryStore.getState().snapshots = {};
  });

  it('should return isDirty false when current state matches snapshot', () => {
    const snapshotRef = { current: { value: 1, name: 'test' } as TestState | null };
    const getCurrentState = () => ({ value: 1, name: 'test' });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
      }),
    );

    expect(result.current.isDirty).toBe(false);
  });

  it('should return isDirty true when current state differs from snapshot', () => {
    const snapshotRef = { current: { value: 1, name: 'test' } as TestState | null };
    const getCurrentState = () => ({ value: 2, name: 'test' });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
      }),
    );

    expect(result.current.isDirty).toBe(true);
  });

  it('should initialize snapshot from initialSnapshot when snapshotRef is null', () => {
    const snapshotRef = { current: null as TestState | null };
    const initialSnapshot: TestState = { value: 5, name: 'initial' };
    const getCurrentState = () => ({ value: 5, name: 'initial' });

    renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
        initialSnapshot,
      }),
    );

    expect(snapshotRef.current).toEqual(initialSnapshot);
  });

  it('should call onChange callback when dirty state changes', () => {
    const snapshotRef = { current: { value: 1, name: 'test' } as TestState | null };
    const onChange = vi.fn();
    const getCurrentState = () => ({ value: 2, name: 'test' });

    renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
        onChange,
      }),
    );

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('should reset dirty flag to false when takeSnapshot is called', () => {
    const snapshotRef = { current: { value: 1, name: 'test' } as TestState | null };
    const getCurrentState = () => ({ value: 2, name: 'test' });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
      }),
    );

    expect(result.current.isDirty).toBe(true);

    act(() => {
      result.current.takeSnapshot();
    });

    expect(result.current.isDirty).toBe(false);
    expect(snapshotRef.current).toEqual({ value: 2, name: 'test' });
  });

  it('should reset dirty flag without updating snapshot when reset is called', () => {
    const snapshotRef = { current: { value: 1, name: 'test' } as TestState | null };
    const getCurrentState = () => ({ value: 2, name: 'test' });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
      }),
    );

    expect(result.current.isDirty).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.isDirty).toBe(false);
    expect(snapshotRef.current).toEqual({ value: 1, name: 'test' });
  });

  it('should persist snapshot to AppTempMemoryStore when appId is provided', () => {
    const appId = 'test-app-1';
    const snapshotRef = { current: null as TestState | null };
    const initialSnapshot: TestState = { value: 10, name: 'persisted' };
    const getCurrentState = () => initialSnapshot;

    useAppTempMemoryStore.getState().setSnapshot(appId, initialSnapshot);

    renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
        appId,
      }),
    );

    expect(snapshotRef.current).toEqual(initialSnapshot);
  });

  it('should update AppTempMemoryStore when takeSnapshot is called with appId', () => {
    const appId = 'test-app-2';
    const snapshotRef = { current: { value: 1, name: 'old' } as TestState | null };
    const getCurrentState = () => ({ value: 3, name: 'new' });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
        appId,
      }),
    );

    act(() => {
      result.current.takeSnapshot();
    });

    const stored = useAppTempMemoryStore.getState().getSnapshot(appId);
    expect(stored).toEqual({ value: 3, name: 'new' });
  });

  it('should detect nested object changes', () => {
    const snapshotRef = {
      current: { value: 1, name: 'test', nested: { a: 1 } } as {
        value: number;
        name: string;
        nested: { a: number };
      } | null,
    };
    const getCurrentState = () => ({ value: 1, name: 'test', nested: { a: 2 } });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
      }),
    );

    expect(result.current.isDirty).toBe(true);
  });

  it('should return false when snapshotRef is null and no initialSnapshot provided', () => {
    const snapshotRef = { current: null as TestState | null };
    const getCurrentState = () => ({ value: 1, name: 'test' });

    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef,
        getCurrentState,
      }),
    );

    expect(result.current.isDirty).toBe(false);
  });
});
