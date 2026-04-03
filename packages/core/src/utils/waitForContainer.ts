export function waitForContainer(
  containerId: string,
  timeout: number = 5000,
): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const pollingInterval = 1000;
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

    check();

    intervalId = setInterval(check, pollingInterval);

    timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error(`Container #${containerId} not found after ${timeout}ms`));
    }, timeout);
  });
}
