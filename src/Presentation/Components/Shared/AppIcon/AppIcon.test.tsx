// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@presentation/Hooks/useFcIcon', () => ({
  useFcIconElement: (name: string, props?: { size?: number }) =>
    name ? <svg data-testid="fc-icon" {...props} /> : null,
}));

vi.mock('@presentation/Hooks/useBiIcon', () => ({
  useBiIconElement: (name: string, props?: { size?: number }) =>
    name ? <svg data-testid="bi-icon" {...props} /> : null,
}));

const { default: AppIcon } = await import('./AppIcon');

describe('AppIcon', () => {
  it('should render the fc icon when fcIcon starts with Fc', () => {
    render(<AppIcon fcIcon="FcEditImage" fallback="📝" />);

    expect(screen.getByTestId('fc-icon')).toBeInTheDocument();
    expect(screen.queryByText('📝')).not.toBeInTheDocument();
  });

  it('should render the bi icon when fcIcon starts with Bi', () => {
    render(<AppIcon fcIcon="BiLogoLinkedin" fallback="🔗" />);

    expect(screen.getByTestId('bi-icon')).toBeInTheDocument();
    expect(screen.queryByText('🔗')).not.toBeInTheDocument();
  });

  it('should render the fallback when fcIcon is absent', () => {
    render(<AppIcon fallback="📝" />);

    expect(screen.getByText('📝')).toBeInTheDocument();
  });

  it('should render nothing when both fcIcon and fallback are absent', () => {
    const { container } = render(<AppIcon />);

    expect(container.firstChild).toBeNull();
  });
});
