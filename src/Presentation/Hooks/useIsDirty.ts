import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppTempMemoryStore } from '@presentation/Store/AppTempMemory';

export interface UseIsDirtyOptions<T> {
  /** Mutable ref that holds the snapshot (used internally). */
  snapshotRef: React.MutableRefObject<T | null>;
  /** Function that returns the current state of the app. */
  getCurrentState: () => T;
  /** Optional initial snapshot – used when no stored snapshot exists. */
  initialSnapshot?: T;
  /** Optional callback invoked when the dirty flag changes. */
  onChange?: (isDirty: boolean) => void;
  /** Unique identifier for the app – used to persist the snapshot in the global store. */
  appId?: string;
}

export function useIsDirty<T>({
  snapshotRef,
  getCurrentState,
  initialSnapshot,
  onChange,
  appId,
}: UseIsDirtyOptions<T>): { isDirty: boolean; takeSnapshot: () => void; reset: () => void } {
  const [isDirty, setIsDirty] = useState(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Load snapshot from the temporary memory store if an appId is supplied.
  useEffect(() => {
    if (snapshotRef.current === null) {
      // Prefer a persisted snapshot from AppTempMemory when available.
      if (appId) {
        const stored = useAppTempMemoryStore.getState().getSnapshot(appId);
        if (stored !== null) {
          // Typescript cannot guarantee the stored type matches T, cast safely.
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          snapshotRef.current = stored as any;
          return;
        }
      }
      // Fallback to the initialSnapshot prop if provided.
      if (initialSnapshot !== undefined) {
        snapshotRef.current = initialSnapshot;
      }
    }
  }, [snapshotRef, initialSnapshot, appId]);

  // Compare current state with the stored snapshot and update dirty flag.
  useEffect(() => {
    const current = getCurrentState();
    if (snapshotRef.current === null) return;
    const dirty = JSON.stringify(current) !== JSON.stringify(snapshotRef.current);
    setIsDirty(dirty);
    if (onChangeRef.current) {
      onChangeRef.current(dirty);
    }
  }, [getCurrentState, snapshotRef]);

  // Persist the current state as the new clean snapshot.
  const takeSnapshot = useCallback(() => {
    const current = getCurrentState();
    snapshotRef.current = current;
    setIsDirty(false);
    if (appId) {
      useAppTempMemoryStore.getState().setSnapshot(appId, current);
    }
    if (onChangeRef.current) {
      onChangeRef.current(false);
    }
  }, [snapshotRef, getCurrentState, appId]);

  // Reset dirty flag without changing the stored snapshot.
  const reset = useCallback(() => {
    setIsDirty(false);
    if (onChangeRef.current) {
      onChangeRef.current(false);
    }
  }, []);

  return { isDirty, takeSnapshot, reset };
}
