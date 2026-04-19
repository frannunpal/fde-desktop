import type { FC, HTMLAttributes } from 'react';
import { useUnicodeAnimation } from '../../hooks/useUnicodeAnimation';
import type { BrailleSpinnerName } from '../../hooks/useUnicodeAnimation';

interface UnicodeAnimationProps extends HTMLAttributes<HTMLSpanElement> {
  name: BrailleSpinnerName;
}

const UnicodeAnimation: FC<UnicodeAnimationProps> = ({ name, style, ...rest }) => {
  const frame = useUnicodeAnimation(name);
  return (
    <span aria-hidden="true" style={{ fontFamily: 'monospace', ...style }} {...rest}>
      {frame}
    </span>
  );
};

export default UnicodeAnimation;
