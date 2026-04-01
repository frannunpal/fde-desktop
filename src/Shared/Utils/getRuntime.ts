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

  if ((window as unknown as { __FDE_IN_DOCKER__: boolean }).__FDE_IN_DOCKER__ === true) {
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

/**
 * Detects if running in development mode.
 * - Checks window.__IS_DEV__ flag (injected by Docker entrypoint)
 * - Falls back to hostname detection for local development
 */
export function isDev(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  // Check injected flag (Docker development mode)
  if ((window as unknown as { __IS_DEV__: boolean }).__IS_DEV__ === true) {
    return true;
  }

  // Fall back to hostname detection for local development
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}
