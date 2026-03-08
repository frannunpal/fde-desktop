export const isElectron = (): boolean =>
  typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent);
