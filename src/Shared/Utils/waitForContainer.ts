/**
 * Waits for a DOM element with the given ID to appear in the document.
 * Uses polling with 1 second intervals.
 *
 * @param containerId - The ID of the container element to wait for (without #)
 * @param timeout - Maximum time to wait in milliseconds (default: 5000)
 * @returns Promise that resolves with the container element
 * @throws Error if container is not found within timeout
 */
export function waitForContainer(
  containerId: string,
  timeout: number = 5000,
): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const pollingInterval = 1000; // 1 second
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const cleanup = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const check = () => {
      const container = document.getElementById(containerId);

      if (container) {
        cleanup();
        resolve(container);
        return;
      }

      if (Date.now() - startTime >= timeout) {
        cleanup();
        reject(new Error(`Container #${containerId} not found after ${timeout}ms`));
        return;
      }
    };

    // Check immediately
    check();

    // Set up polling
    intervalId = setInterval(check, pollingInterval);

    // Set up timeout
    timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error(`Container #${containerId} not found after ${timeout}ms`));
    }, timeout);
  });
}
