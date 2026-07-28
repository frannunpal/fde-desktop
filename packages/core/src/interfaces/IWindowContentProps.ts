import type { FC } from 'react';
import type { WindowEntity } from './WindowEntity';
import type { AppMenuElement } from './IAppMenuElement';

export interface WindowContentProps {
  window?: WindowEntity;
  notifyReady?: (contentData?: Record<string, unknown>) => void;
  /** Called when the window is about to close, before the close animation.
   *  The app can save state, cleanup resources, or prevent close.
   *  reason: 'close-button' | 'parent-close' | 'app-request' */
  onCloseWindow?: (reason: string) => void;
}

export type AppComponent = FC<WindowContentProps>;

export type MenuBarBuilder = (window: WindowEntity) => AppMenuElement[] | undefined;

export interface MenuBarComponentProps {
  windowId: string;
  onExit: () => void;
  contentData?: Record<string, unknown>;
}

export type MenuBarComponent = FC<MenuBarComponentProps>;

export interface AppRegistration {
  component: AppComponent;
  buildMenuBar?: MenuBarBuilder;
  MenuBarComponent?: MenuBarComponent;
}
