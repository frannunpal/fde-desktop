import { vi } from 'vitest';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { APP_ID_TO_TRANSLATION_KEY } from '../../constants/appIds';

type IconBaseProps = {
  size?: number;
  color?: string;
  className?: string;
  ['aria-hidden']?: string;
};

const createMockIcon = (name: string) => {
  const MockIcon = ({ size, color, className, 'aria-hidden': ariaHidden }: IconBaseProps) =>
    createElement('svg', {
      'data-testid': `icon-${name}`,
      width: size,
      height: size,
      color,
      className,
      'aria-hidden': ariaHidden ?? 'true',
    });
  MockIcon.displayName = name;
  return MockIcon;
};

export const useDynamicIcon = vi.fn((name: string) => createMockIcon(name));
export const useVscIcon = vi.fn((name: string) => createMockIcon(name));
export const useFcIcon = vi.fn((name: string) => createMockIcon(name));
export const useFiIcon = vi.fn((name: string) => createMockIcon(name));

export const useDynamicIconElement = vi.fn(
  (name: string, _library: string, props?: IconBaseProps): ReactElement | null => {
    if (!name) return null;
    return createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size,
      height: props?.size,
      color: props?.color,
      'aria-hidden': 'true',
    });
  },
);

export const useVscIconElement = vi.fn(
  (name: string, props?: IconBaseProps): ReactElement | null => {
    if (!name) return null;
    return createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size,
      height: props?.size,
      color: props?.color,
      'aria-hidden': 'true',
    });
  },
);

export const useFcIconElement = vi.fn(
  (name: string, props?: IconBaseProps): ReactElement | null => {
    if (!name) return null;
    return createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size,
      height: props?.size,
      color: props?.color,
      'aria-hidden': 'true',
    });
  },
);

export const useFiIconElement = vi.fn(
  (name: string, props?: IconBaseProps): ReactElement | null => {
    if (!name) return null;
    return createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size,
      height: props?.size,
      color: props?.color,
      'aria-hidden': 'true',
    });
  },
);

const DEFAULT_APP_NAMES: Record<string, string> = {
  notepad: 'Notepad',
  uploader: 'Uploader',
  files: 'Files',
  settings: 'Settings',
  pdf: 'PDF Viewer',
  calendar: 'Calendar',
  storybook: 'Storybook',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  'image-viewer': 'Image Viewer',
  'dos-emulator': 'DOS Emulator',
  doom: 'DOOM',
  terminal: 'Terminal',
  'device-info': 'Device Info',
  menuedit: 'MenuEdit',
  welcome: 'Welcome',
  'code-server': 'VS Code',
};

Object.keys(APP_ID_TO_TRANSLATION_KEY).forEach(appId => {
  const translationKey = APP_ID_TO_TRANSLATION_KEY[appId];
  if (!DEFAULT_APP_NAMES[appId] && translationKey) {
    const capitalized = translationKey
      .replace(/([A-Z])/g, ' $1')
      .trim()
      .replace(/^./, str => str.toUpperCase());
    DEFAULT_APP_NAMES[appId] = capitalized;
  }
});

export const createAppNameMock = (customNames?: Record<string, string>) => {
  const names = customNames ? { ...DEFAULT_APP_NAMES, ...customNames } : DEFAULT_APP_NAMES;
  return (appId: string | undefined) => {
    if (!appId) return '';
    return names[appId] ?? appId;
  };
};

export const mockUseNotifications = () => ({
  notify: vi.fn(),
  notifications: [] as unknown[],
  dismiss: vi.fn(),
  addNotification: vi.fn(),
  removeNotification: vi.fn(),
});

export const createOpenAppMock = () => vi.fn();
