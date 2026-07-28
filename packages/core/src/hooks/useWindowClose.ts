/**
 * useWindowClose — Hook for window close lifecycle
 *
 * Fires a callback when the window is about to close and unmount.
 * Catches ALL close reasons: close-button, parent-close cascade, app-request.
 *
 * Uses useEffect cleanup which fires when React unmounts the component
 * (which happens when the window is removed from the desktop store).
 *
 * For explicit "close-button" handling before unmount, register a handler
 * via registerCloseHandler/unregisterCloseHandler (used by Window.tsx).
 *
 * Usage:
 * ```tsx
 * useWindowClose(() => {
 *   const state = useCitiesStore.getState();
 *   saveToIndexedDB(state.sceneNodes);
 * });
 * ```
 */
import { useEffect, useRef } from 'react';

// Module-level handler map — same pattern as useCloseInterceptor
const closeHandlers = new Map<string, () => void>();

export const registerCloseHandler = (windowId: string, handler: () => void): void => {
  closeHandlers.set(windowId, handler);
};

export const unregisterCloseHandler = (windowId: string): void => {
  closeHandlers.delete(windowId);
};

export const getCloseHandler = (windowId: string): (() => void) | undefined => {
  return closeHandlers.get(windowId);
};

export function useWindowClose(windowId: string | undefined, callback: () => void): void {
  const callbackRef = useRef(callback);

  // Keep the ref in sync — must be in an effect, not during render
  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    if (!windowId) return;

    // Register the handler so Window.tsx can call it from handleClose
    registerCloseHandler(windowId, () => callbackRef.current());

    return () => {
      // Fires on unmount for non-close-button cases (parent-close, app-request)
      // If Window.tsx handleClose already called it, handler is already unregistered
      if (closeHandlers.has(windowId)) {
        callbackRef.current();
        unregisterCloseHandler(windowId);
      }
    };
  }, [windowId]);
}
