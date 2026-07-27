/**
 * useResizeObserver — Reusable ResizeObserver hook
 *
 * Observes a container element and calls onResize(width, height) whenever
 * its size changes. Both MapCanvas (2D) and DeckGLMap (3D) use this.
 *
 * @param onResize — callback fired on container resize
 * @param externalRef — optional ref callback to also forward the element to
 * @returns callback ref to attach to the container element
 */
import { useEffect, useRef, useCallback, type RefCallback } from 'react';

export function useResizeObserver(
  onResize: (width: number, height: number) => void,
  externalRef?: React.Ref<HTMLElement>,
): RefCallback<HTMLElement | null> {
  const elementRef = useRef<HTMLElement | null>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const onResizeRef = useRef(onResize);

  // Keep onResizeRef current without re-creating the observer
  useEffect(() => {
    onResizeRef.current = onResize;
  });

  const attachObserver = useCallback((el: HTMLElement | null) => {
    // Disconnect any previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    elementRef.current = el;

    if (!el) return;

    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        onResizeRef.current(width, height);
      }
    });

    observer.observe(el);
    observerRef.current = observer;
  }, []); // stable — no deps needed since we use refs

  // Disconnect on unmount
  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
    };
  }, []);

  // Return a callback ref that sets up the observer and forwards to externalRef
  return useCallback(
    (el: HTMLElement | null) => {
      attachObserver(el);
      if (typeof externalRef === 'function') {
        externalRef(el);
      }
    },
    [attachObserver, externalRef],
  );
}
