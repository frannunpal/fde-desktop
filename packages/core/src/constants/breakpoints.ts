export const BREAKPOINTS = {
  MOBILE: 768,
  TABLET: 1024,
  DESKTOP: 1280,
} as const;

export type Breakpoint = (typeof BREAKPOINTS)[keyof typeof BREAKPOINTS];

export const DEFAULT_VIEWPORT = {
  WIDTH: 1280,
  HEIGHT: 800,
} as const;
