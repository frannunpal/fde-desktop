import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DynamicAppLoadingScreen } from './DynamicAppLoadingScreen';
import type { LoadingProgress } from '@/Shared/Types/LoadingState';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';

describe('DynamicAppLoadingScreen', () => {
  const defaultProps = {
    progress: {
      state: 'loading' as const,
      progress: 50,
      appName: 'Test App',
    } as LoadingProgress,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render app name', () => {
    render(renderWithMantine({ children: <DynamicAppLoadingScreen {...defaultProps} /> }));

    expect(screen.getByText('Test App')).toBeInTheDocument();
  });

  it('should render progress percentage', () => {
    render(renderWithMantine({ children: <DynamicAppLoadingScreen {...defaultProps} /> }));

    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('should show fetching state message', () => {
    const progress: LoadingProgress = { state: 'fetching', progress: 10, appName: 'Test' };
    render(renderWithMantine({ children: <DynamicAppLoadingScreen progress={progress} /> }));

    expect(screen.getByText('Fetching app info...')).toBeInTheDocument();
  });

  it('should show compiling state message', () => {
    const progress: LoadingProgress = { state: 'compiling', progress: 30, appName: 'Test' };
    render(renderWithMantine({ children: <DynamicAppLoadingScreen progress={progress} /> }));

    expect(screen.getByText('Compiling app...')).toBeInTheDocument();
  });

  it('should show loading state message', () => {
    const progress: LoadingProgress = { state: 'loading', progress: 50, appName: 'Test' };
    render(renderWithMantine({ children: <DynamicAppLoadingScreen progress={progress} /> }));

    expect(screen.getByText('Loading app...')).toBeInTheDocument();
  });

  it('should show ready state message', () => {
    const progress: LoadingProgress = { state: 'ready', progress: 100, appName: 'Test' };
    render(renderWithMantine({ children: <DynamicAppLoadingScreen progress={progress} /> }));

    expect(screen.getByText('Ready!')).toBeInTheDocument();
  });

  it('should show error state message', () => {
    const progress: LoadingProgress = {
      state: 'error',
      progress: 0,
      appName: 'Test',
      error: 'Failed to load',
    };
    render(renderWithMantine({ children: <DynamicAppLoadingScreen progress={progress} /> }));

    expect(screen.getByText('Error loading app')).toBeInTheDocument();
    expect(screen.getByText('Failed to load')).toBeInTheDocument();
  });

  it('should render window icon when provided', () => {
    render(
      renderWithMantine({
        children: <DynamicAppLoadingScreen {...defaultProps} windowIcon="🎮" />,
      }),
    );

    expect(screen.getByText('🎮')).toBeInTheDocument();
  });

  it('should not render window icon when not provided', () => {
    render(renderWithMantine({ children: <DynamicAppLoadingScreen {...defaultProps} /> }));

    expect(screen.queryByText('🎮')).not.toBeInTheDocument();
  });

  it('should show default loading state', () => {
    const progress: LoadingProgress = { state: 'idle', progress: 0, appName: 'Test' };
    render(renderWithMantine({ children: <DynamicAppLoadingScreen progress={progress} /> }));

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('should use app name from progress', () => {
    const progress: LoadingProgress = { state: 'loading', progress: 50, appName: 'Progress App' };
    render(
      renderWithMantine({
        children: <DynamicAppLoadingScreen progress={progress} windowIcon="📦" />,
      }),
    );

    expect(screen.getByText('Progress App')).toBeInTheDocument();
  });
});
