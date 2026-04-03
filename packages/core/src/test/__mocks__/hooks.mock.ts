import { vi } from 'vitest';
import { createElement } from 'react';
import type { ReactElement } from 'react';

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
  (name: string, library: string, props?: IconBaseProps): ReactElement | null => {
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
    return createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size,
      height: props?.size,
      color: props?.color,
      'aria-hidden': 'true',
    });
  },
);
