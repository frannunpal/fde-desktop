import { useState, useEffect, createElement } from 'react';
import type { ReactElement } from 'react';
import type { IconType, IconBaseProps } from 'react-icons';

type IconLibrary = 'bi' | 'fc' | 'vsc';

export const useDynamicIcon = (name: string, library: IconLibrary): IconType | null => {
  const [Icon, setIcon] = useState<IconType | null>(null);

  useEffect(() => {
    if (!name || typeof window === 'undefined') return;

    let cancelled = false;

    const loadIcon = async () => {
      try {
        let mod;
        if (library === 'bi') {
          mod = await import('react-icons/bi');
        } else if (library === 'vsc') {
          mod = await import('react-icons/vsc');
        } else {
          mod = await import('react-icons/fc');
        }
        if (!cancelled) {
          setIcon(() => (mod as unknown as Record<string, IconType>)[name] ?? null);
        }
      } catch {
        // Silently fail during unmount or if import fails
      }
    };

    loadIcon();

    return () => {
      cancelled = true;
    };
  }, [name, library]);

  return Icon;
};

export const useDynamicIconElement = (
  name: string,
  library: IconLibrary,
  props?: IconBaseProps,
): ReactElement | null => {
  const Icon = useDynamicIcon(name, library);
  if (!Icon) return null;
  return createElement(Icon, props);
};

export const useBiIcon = (name: string): IconType | null => useDynamicIcon(name, 'bi');

export const useFcIcon = (name: string): IconType | null => useDynamicIcon(name, 'fc');

export const useBiIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'bi', props);

export const useFcIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'fc', props);

export const useVscIcon = (name: string): IconType | null => useDynamicIcon(name, 'vsc');

export const useVscIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'vsc', props);
