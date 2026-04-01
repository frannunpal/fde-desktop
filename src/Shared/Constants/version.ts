import { getRuntime } from '../Utils/getRuntime';

// Use the version injected by Vite from package.json
// Falls back to '0.0.0' if not available (shouldn't happen in production)
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0';

export type ReleaseType = 'web' | 'docker' | 'electron';
export type Environment = 'dev' | 'prod';

export function getReleaseType(): ReleaseType {
  const runtime = getRuntime();
  if (runtime === 'browser') {
    return 'web';
  }
  return runtime;
}

export function getEnvironment(): Environment {
  return import.meta.env.PROD ? 'prod' : 'dev';
}

export function getVersionString(): string {
  return `v${APP_VERSION} \u2022 ${getReleaseType()} \u2022 ${getEnvironment()}`;
}
