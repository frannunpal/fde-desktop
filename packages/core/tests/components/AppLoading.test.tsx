// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppLoading } from '../../src/components/Shared/AppLoading';
import { renderWithMantine } from '../../src/test/Utils/renderWithMantine';

describe.skip('AppLoading', () => {
  it('should render loader and default message', () => {
    render(<AppLoading />, { wrapper: renderWithMantine });
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('should render custom message when provided', () => {
    render(<AppLoading message="Loading app..." />, { wrapper: renderWithMantine });
    expect(screen.getByText('Loading app...')).toBeInTheDocument();
  });

  it('should render loader element', () => {
    render(<AppLoading />, { wrapper: renderWithMantine });
    const loader = document.querySelector('.mantine-Loader-root');
    expect(loader).toBeInTheDocument();
  });

  it('should render with custom size', () => {
    render(<AppLoading size="sm" />, { wrapper: renderWithMantine });
    const loader = document.querySelector('.mantine-Loader-root');
    expect(loader).toHaveAttribute('data-size', 'sm');
  });
});
