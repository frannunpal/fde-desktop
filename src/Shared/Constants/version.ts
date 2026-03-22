import { getRuntime } from '../Utils/getRuntime';

export const APP_VERSION = '0.1.11';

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
