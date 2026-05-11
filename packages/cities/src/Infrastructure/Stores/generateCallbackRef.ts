/**
 * generateCallbackRef - Singleton ref for the generate callback
 *
 * Avoids storing functions in Zustand (causes infinite re-render loops).
 * CitiesApp registers the callback on mount; GenerationControls reads it.
 */

let _generate: (() => void) | null = null;

export function registerGenerateCallback(fn: () => void): void {
  _generate = fn;
}

export function callGenerate(): void {
  _generate?.();
}
