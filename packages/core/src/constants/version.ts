declare global {
  interface Window {
    __FDE_IN_DOCKER__?: boolean;
  }
}

declare const __APP_VERSION__: string | undefined;
declare const __PROD__: boolean | undefined;

const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.4.0';
export { APP_VERSION };

export const getVersionString = (): string => {
  const isProd = typeof __PROD__ === 'boolean' ? __PROD__ : false;
  const env = isProd ? 'prod' : 'dev';
  const runtime = typeof window !== 'undefined' && window.__FDE_IN_DOCKER__ ? 'docker' : 'web';
  return `${APP_VERSION}-${env}-${runtime}`;
};

export const getEnvironment = (): string => {
  const isProd = typeof __PROD__ === 'boolean' ? __PROD__ : false;
  return isProd ? 'prod' : 'dev';
};

export const getReleaseType = (): string => {
  if (typeof window === 'undefined') return 'web';
  if (window.__FDE_IN_DOCKER__) return 'docker';
  // Tauri injects __TAURI__ into window
  if ((window as unknown as { __TAURI__?: unknown }).__TAURI__) return 'tauri';
  return 'web';
};
