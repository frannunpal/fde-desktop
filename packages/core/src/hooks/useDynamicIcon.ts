import { useState, useEffect, createElement } from 'react';
import type { ReactElement } from 'react';
import type { IconType, IconBaseProps } from 'react-icons';

type IconLibrary = 'fi' | 'fc' | 'vsc' | 'tb';

export const useDynamicIcon = (name: string, library: IconLibrary): IconType | null => {
  const [Icon, setIcon] = useState<IconType | null>(null);

  useEffect(() => {
    if (!name || typeof window === 'undefined') return;

    let cancelled = false;

    const loadIcon = async () => {
      try {
        let mod;
        if (library === 'fi') {
          mod = await import('react-icons/fi');
        } else if (library === 'vsc') {
          mod = await import('react-icons/vsc');
        } else if (library === 'tb') {
          mod = await import('react-icons/tb');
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

export const useFiIcon = (name: string): IconType | null => useDynamicIcon(name, 'fi');

export const useFcIcon = (name: string): IconType | null => useDynamicIcon(name, 'fc');

export const useVscIcon = (name: string): IconType | null => useDynamicIcon(name, 'vsc');

export const useFiIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'fi', props);

export const useFcIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'fc', props);

export const useVscIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'vsc', props);

export const useTbIcon = (name: string): IconType | null => useDynamicIcon(name, 'tb');

export const useTbIconElement = (name: string, props?: IconBaseProps): ReactElement | null =>
  useDynamicIconElement(name, 'tb', props);
