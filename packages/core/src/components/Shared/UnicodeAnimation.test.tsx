// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

vi.mock('unicode-animations', () => ({
  spinners: {
    braille: { frames: ['⠋', '⠙'], interval: 100 },
  },
}));

import UnicodeAnimation from './UnicodeAnimation';

describe('UnicodeAnimation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a span with the first frame', () => {
    // Arrange & Act
    render(<UnicodeAnimation name="braille" data-testid="anim" />);

    // Assert
    expect(screen.getByTestId('anim').textContent).toBe('⠋');
  });

  it('applies monospace font family', () => {
    // Arrange & Act
    render(<UnicodeAnimation name="braille" data-testid="anim" />);

    // Assert
    expect(screen.getByTestId('anim')).toHaveStyle({ fontFamily: 'monospace' });
  });

  it('advances frames over time', () => {
    // Arrange
    render(<UnicodeAnimation name="braille" data-testid="anim" />);

    // Act
    act(() => {
      vi.advanceTimersByTime(100);
    });

    // Assert
    expect(screen.getByTestId('anim').textContent).toBe('⠙');
  });

  it('merges custom style with monospace', () => {
    // Arrange & Act
    render(<UnicodeAnimation name="braille" data-testid="anim" style={{ color: 'red' }} />);

    // Assert
    expect(screen.getByTestId('anim')).toHaveStyle({
      fontFamily: 'monospace',
      color: 'rgb(255, 0, 0)',
    });
  });

  it('forwards extra props to the span', () => {
    // Arrange & Act
    render(<UnicodeAnimation name="braille" data-testid="anim" className="my-class" />);

    // Assert
    expect(screen.getByTestId('anim')).toHaveClass('my-class');
  });

  it('sets aria-hidden on the span', () => {
    // Arrange & Act
    render(<UnicodeAnimation name="braille" data-testid="anim" />);

    // Assert
    expect(screen.getByTestId('anim')).toHaveAttribute('aria-hidden', 'true');
  });
});
