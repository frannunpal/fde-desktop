import { useState, useEffect, createElement } from 'react';
import type { ReactElement } from 'react';
import type { IconType, IconBaseProps } from 'react-icons';

export const useBiIcon = (name: string): IconType | null => {
  const [Icon, setIcon] = useState<IconType | null>(null);

  useEffect(() => {
    if (!name || typeof window === 'undefined') return;
    import('react-icons/bi').then(mod => {
      setIcon(() => (mod as unknown as Record<string, IconType>)[name] ?? null);
    });
  }, [name]);

  return Icon;
};

export const useBiIconElement = (name: string, props?: IconBaseProps): ReactElement | null => {
  const Icon = useBiIcon(name);
  if (!Icon) return null;
  return createElement(Icon, props);
};
