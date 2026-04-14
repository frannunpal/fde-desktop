/**
 * Yield control back to the main thread to keep UI responsive.
 *
 * Uses scheduler.yield() when available (Chrome 115+), falls back to setTimeout(0).
 */

export async function yieldToMain(): Promise<void> {
  if (typeof window !== 'undefined' && 'scheduler' in window) {
    try {
      const scheduler = window.scheduler as { yield?: () => Promise<void> };
      if (typeof scheduler.yield === 'function') {
        await scheduler.yield();
        return;
      }
    } catch {
      // Fall through to fallback
    }
  }

  await new Promise(resolve => setTimeout(resolve, 0));
}
