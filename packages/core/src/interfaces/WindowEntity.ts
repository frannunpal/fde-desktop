import type { WindowState } from '../types/WindowTypes';

export interface WindowEntity {
  id: string;
  title: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  isOpen: boolean;
  state: WindowState;
  zIndex: number;
  icon?: string;
  fcIcon?: string;
  iconUrl?: string;
  iconColor?: string;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
  parentId?: string;
  contentData?: Record<string, unknown>;
  closeInterceptor?: () => boolean;
}
