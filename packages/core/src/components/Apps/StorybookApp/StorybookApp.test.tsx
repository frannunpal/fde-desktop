// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

const { default: StorybookApp } = await import('./StorybookApp');

describe('StorybookApp', () => {
  it('should render an iframe pointing to the Storybook URL', () => {
    // Act
    render(<StorybookApp />);

    // Assert
    const iframe = screen.getByTitle('common:storybook.title');
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute('src', 'https://frannunpal.github.io/storybook/');
  });

  it('should render an iframe element', () => {
    // Act
    render(<StorybookApp />);

    // Assert
    expect(screen.getByTitle('common:storybook.title').tagName).toBe('IFRAME');
  });

  it('should have an accessible label', () => {
    // Act
    render(<StorybookApp />);

    // Assert
    expect(screen.getByLabelText('common:storybook.ariaLabel')).toBeInTheDocument();
  });
});
