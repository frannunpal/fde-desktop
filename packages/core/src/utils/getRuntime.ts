type Runtime = 'browser' | 'docker' | 'tauri';

export function getRuntime(): Runtime {
  if (typeof window === 'undefined') {
    return 'browser';
  }

  if ((window as unknown as { __FDE_IN_DOCKER__: boolean }).__FDE_IN_DOCKER__ === true) {
    return 'docker';
  }

  // Tauri injects __TAURI__ into window
  if ((window as unknown as { __TAURI__: unknown }).__TAURI__) {
    return 'tauri';
  }

  return 'browser';
}

export function isDocker(): boolean {
  return getRuntime() === 'docker';
}

export function isTauri(): boolean {
  return getRuntime() === 'tauri';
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
