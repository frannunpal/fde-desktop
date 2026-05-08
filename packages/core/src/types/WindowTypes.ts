export type WindowState = 'normal' | 'minimized' | 'maximized';

export type WindowInput<T = Record<string, unknown>> = {
  title: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  icon?: string;
  fcIcon?: string;
  iconUrl?: string;
  iconColor?: string;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
  parentId?: string;
  contentData?: T;
};
