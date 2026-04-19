import { useState, useEffect, createElement } from 'react';
import type { ReactElement, HTMLAttributes } from 'react';
import { spinners } from 'unicode-animations';
import type { BrailleSpinnerName } from 'unicode-animations';

export type { BrailleSpinnerName };

export const useUnicodeAnimation = (name: BrailleSpinnerName): string => {
  const spinner = spinners[name];
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const id = setInterval(() => {
      setFrameIndex(prev => (prev + 1) % spinner.frames.length);
    }, spinner.interval);

    return () => clearInterval(id);
  }, [spinner.frames.length, spinner.interval]);

  if (typeof window === 'undefined') return '';
  return spinner.frames[frameIndex];
};

export const useUnicodeAnimationElement = (
  name: BrailleSpinnerName,
  props?: HTMLAttributes<HTMLSpanElement>,
): ReactElement => {
  const frame = useUnicodeAnimation(name);
  return createElement(
    'span',
    { 'aria-hidden': 'true', ...props, style: { fontFamily: 'monospace', ...props?.style } },
    frame,
  );
};
