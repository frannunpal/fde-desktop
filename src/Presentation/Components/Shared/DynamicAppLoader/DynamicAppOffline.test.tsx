// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DynamicAppOffline } from './DynamicAppOffline';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';

describe('DynamicAppOffline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the offline icon', () => {
    render(renderWithMantine({ children: <DynamicAppOffline appId="test-app" /> }));
    expect(screen.getByText('Development Server Offline')).toBeInTheDocument();
  });

  it('should display the app name in the message', () => {
    render(renderWithMantine({ children: <DynamicAppOffline appId="my-awesome-app" /> }));
    expect(screen.getByText(/my-awesome-app/)).toBeInTheDocument();
  });

  it('should have a button to open Welcome App', () => {
    render(renderWithMantine({ children: <DynamicAppOffline appId="test-app" /> }));
    expect(screen.getByRole('button', { name: /open welcome app/i })).toBeInTheDocument();
  });

  it('should have a link to GitHub issues', () => {
    render(renderWithMantine({ children: <DynamicAppOffline appId="test-app" /> }));
    const link = screen.getByRole('link', { name: /file an issue on github/i });
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/frannunpal/frannunpal.github.io/issues',
    );
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('should call __FRAN_API__.openApp when button is clicked', async () => {
    const mockOpenApp = vi.fn();
    (window as unknown as { __FRAN_API__: { openApp: typeof mockOpenApp } }).__FRAN_API__ = {
      openApp: mockOpenApp,
    };

    render(renderWithMantine({ children: <DynamicAppOffline appId="test-app" /> }));
    const button = screen.getByRole('button', { name: /open welcome app/i });

    button.click();

    expect(mockOpenApp).toHaveBeenCalledWith('welcome');

    delete (window as unknown as { __FRAN_API__: unknown }).__FRAN_API__;
  });
});
