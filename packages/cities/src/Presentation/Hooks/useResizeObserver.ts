/**
 * useResizeObserver — Reusable ResizeObserver hook
 *
 * Observes a container element and calls onResize(width, height) whenever
 * its size changes. Both MapCanvas (2D) and DeckGLMap (3D) use this.
 *
 * @param onResize — callback fired on container resize
 * @param externalRef — optional ref to observe (falls back to internal ref)
 * @returns ref to attach to the container element (or merges with externalRef)
 */
import { useEffect, useRef, type RefCallback } from 'react';

export function useResizeObserver(
  onResize: (width: number, height: number) => void,
  externalRef?: React.Ref<HTMLElement>,
) {
  const internalRef = useRef<HTMLElement>(null);
  const callbackRef = useRef<RefCallback<HTMLElement> | null>(null);

  // Sync externalRef into callbackRef inside an effect to avoid ref mutation during render
  useEffect(() => {
    if (typeof externalRef === 'function') {
      callbackRef.current = externalRef;
    }
  }, [externalRef]);

  useEffect(() => {
    const el = internalRef.current;
    if (!el) return;

    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        onResize(width, height);
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [onResize]);

  // Return callback ref that sets internal ref AND calls external callback ref
  return (el: HTMLElement | null) => {
    internalRef.current = el;
    if (callbackRef.current) {
      callbackRef.current(el);
    }
  };
}
