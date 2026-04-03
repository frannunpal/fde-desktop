/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    __FDE_IN_DOCKER__?: boolean;
  }
}

const APP_VERSION =
  typeof (globalThis as any).__APP_VERSION__ === 'string'
    ? (globalThis as any).__APP_VERSION__
    : '0.4.0';
export { APP_VERSION };
export const getVersionString = (): string => {
  const isProd =
    typeof (globalThis as any).__PROD__ === 'boolean' ? (globalThis as any).__PROD__ : false;
  const env = isProd ? 'prod' : 'dev';
  const runtime = typeof window !== 'undefined' && window.__FDE_IN_DOCKER__ ? 'docker' : 'web';
  return `${APP_VERSION}-${env}-${runtime}`;
};
export const getEnvironment = (): string => {
  const isProd =
    typeof (globalThis as any).__PROD__ === 'boolean' ? (globalThis as any).__PROD__ : false;
  return isProd ? 'prod' : 'dev';
};
export const getReleaseType = (): string => {
  if (typeof window === 'undefined') return 'web';
  if (window.__FDE_IN_DOCKER__) return 'docker';
  if (/Electron/i.test(navigator.userAgent)) return 'electron';
  return 'web';
};
