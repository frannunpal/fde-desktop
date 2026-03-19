type Runtime = 'browser' | 'docker' | 'electron';

/**
 * Detects the current runtime environment.
 * - browser: Standard web browser
 * - docker: Running inside Docker container (detected via injected flag)
 * - electron: Electron desktop app
 */
export function getRuntime(): Runtime {
  if (typeof window === 'undefined') {
    return 'browser';
  }

  if ((window as unknown as { __IN_DOCKER__: boolean }).__IN_DOCKER__ === true) {
    return 'docker';
  }

  if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)) {
    return 'electron';
  }

  return 'browser';
}

export function isDocker(): boolean {
  return getRuntime() === 'docker';
}

export function isElectron(): boolean {
  return getRuntime() === 'electron';
}

export function isBrowser(): boolean {
  return getRuntime() === 'browser';
}
