/**
 * CssEffectsOverlay Tests
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CssEffectsOverlay } from './CssEffectsOverlay';
import type { CssEffect } from '../../SceneGraph/types';

describe('CssEffectsOverlay', () => {
  it('renders nothing with empty effects array', () => {
    const { container } = render(<CssEffectsOverlay effects={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders a div for each CSS effect', () => {
    const effects: CssEffect[] = [
      {
        key: 'vignette',
        style: {
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(...)',
          pointerEvents: 'none',
          zIndex: 10,
        },
      },
      {
        key: 'tone-mapping',
        style: {
          position: 'absolute',
          inset: 0,
          filter: 'brightness(1.0)',
          pointerEvents: 'none',
          zIndex: 11,
        },
      },
    ];

    const { container } = render(<CssEffectsOverlay effects={effects} />);
    const divs = container.querySelectorAll('div');
    expect(divs).toHaveLength(2);
  });

  it('applies key as the React key', () => {
    const effects: CssEffect[] = [
      {
        key: 'vignette',
        style: {
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 10,
          background: 'radial-gradient(...)',
        },
      },
      {
        key: 'tone-mapping',
        style: {
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 11,
          filter: 'brightness(1.0)',
        },
      },
    ];

    const { container } = render(<CssEffectsOverlay effects={effects} />);
    const divs = container.querySelectorAll('div');
    expect(divs[0]).toHaveStyle({ background: 'radial-gradient(...)' });
    expect(divs[1]).toHaveStyle({ filter: 'brightness(1.0)' });
  });

  it('renders each effect with the correct inline styles', () => {
    const effects: CssEffect[] = [
      {
        key: 'my-vignette',
        style: {
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 10,
          background: 'radial-gradient(ellipse at center, transparent 15%, rgba(0,0,0,0.3) 65%)',
        },
      },
    ];

    const { container } = render(<CssEffectsOverlay effects={effects} />);
    const div = container.querySelector('div')!;
    expect(div).toHaveStyle({ position: 'absolute', pointerEvents: 'none', zIndex: 10 });
    expect(div.style.background).toContain('radial-gradient');
  });
});
