type Runtime = 'browser' | 'docker' | 'electron';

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

export function isDev(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  if ((window as unknown as { __IS_DEV__: boolean }).__IS_DEV__ === true) {
    return true;
  }

  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}
