import type { FC } from 'react';
import type { WindowContentProps, MenuBarBuilder, MenuBarComponent } from '../../interfaces';

export type AppComponent = FC<WindowContentProps>;

export interface AppRegistryEntry {
  component: AppComponent;
  buildMenuBar?: MenuBarBuilder;
  MenuBarComponent?: MenuBarComponent;
  isLazy?: boolean;
  appName?: string;
}

let _registry: Record<string, AppRegistryEntry> | null = null;

export function initRegistry(registry: Record<string, AppRegistryEntry>): void {
  _registry = registry;
}

export function getAppComponent(content: string): AppComponent {
  if (!_registry) {
    return (() => null) as AppComponent;
  }
  return _registry[content]?.component ?? ((() => null) as unknown as AppComponent);
}

export function getMenuBarBuilder(content: string): MenuBarBuilder | undefined {
  return _registry?.[content]?.buildMenuBar;
}

export function getMenuBarComponent(content: string): MenuBarComponent | undefined {
  return _registry?.[content]?.MenuBarComponent;
}

export function isLazyApp(content: string): boolean {
  return _registry?.[content]?.isLazy ?? false;
}

export function getAppName(content: string): string | undefined {
  return _registry?.[content]?.appName;
}

export function registerComponents(entries: Record<string, AppRegistryEntry>): void {
  if (!_registry) _registry = {};
  Object.assign(_registry, entries);
}

export { CORE_REGISTRY, initCoreRegistry } from './coreRegistry';
