/**
 * useStoreSelector - Optimized Zustand selector with shallow comparison
 *
 * This hook provides a stable way to select multiple values from a Zustand store,
 * using shallow comparison to prevent unnecessary re-renders when the selected
 * values haven't changed.
 *
 * @example
 * ```ts
 * // Instead of:
 * const { windows, icons } = useDesktopStore();
 *
 * // Use:
 * const { windows, icons } = useStoreSelector(useDesktopStore, state => ({
 *   windows: state.windows,
 *   icons: state.icons,
 * }));
 * ```
 *
 * Benefits:
 * - Prevents unnecessary re-renders when unrelated store parts change
 * - Stable object references via useShallow
 * - Type-safe with full TypeScript support
 *
 * Note: For single value selections, use the store's direct selector:
 * ```ts
 * const windows = useDesktopStore(state => state.windows);
 * ```
 */
import { useShallow } from 'zustand/react/shallow';
import type { StoreApi, UseBoundStore } from 'zustand';

/**
 * Select multiple values from a Zustand store with shallow comparison
 *
 * @param store - The Zustand store hook
 * @param selector - Function that selects values from store state
 * @returns Selected values with stable references
 */
export function useStoreSelector<TStore extends UseBoundStore<StoreApi<object>>, TResult>(
  store: TStore,
  selector: (state: ReturnType<TStore['getState']>) => TResult,
): TResult {
  // Cast selector to satisfy useShallow's type signature while maintain type safety
  return store(useShallow(selector as (state: object) => TResult));
}

/**
 * Creates a pre-bound selector hook for a specific store
 *
 * Useful when you want to create a reusable selector hook for a store:
 *
 * @example
 * ```ts
 * const useDesktopSelection = createStoreSelectorHook(useDesktopStore);
 *
 * // Then in components:
 * const { windows, icons } = useDesktopSelection(state => ({
 *   windows: state.windows,
 *   icons: state.icons,
 * }));
 * ```
 */
export function createStoreSelectorHook<TStore extends UseBoundStore<StoreApi<object>>>(
  store: TStore,
) {
  return <TResult>(selector: (state: ReturnType<TStore['getState']>) => TResult): TResult => {
    // Cast selector to satisfy useShallow's type signature while maintain type safety
    return store(useShallow(selector as (state: object) => TResult));
  };
}

export type { StoreApi, UseBoundStore };
