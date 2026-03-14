// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@presentation/Hooks/useFcIcon', () => ({
  useFcIconElement: (name: string, props?: { size?: number }) =>
    name ? <svg data-testid="fc-icon" {...props} /> : null,
}));

vi.mock('@presentation/Hooks/useFiIcon', () => ({
  useFiIconElement: (name: string, props?: { size?: number; color?: string }) =>
    name ? <svg data-testid="fi-icon" {...props} /> : null,
}));

vi.mock('@presentation/Hooks/useVscIcon', () => ({
  useVscIconElement: (name: string, props?: { size?: number }) =>
    name ? <svg data-testid="vsc-icon" {...props} /> : null,
}));

const { default: AppIcon } = await import('./AppIcon');

describe('AppIcon', () => {
  it('should render the fc icon when fcIcon starts with Fc', () => {
    render(<AppIcon fcIcon="FcEditImage" fallback="📝" />);

    expect(screen.getByTestId('fc-icon')).toBeInTheDocument();
    expect(screen.queryByText('📝')).not.toBeInTheDocument();
  });

  it('should render the fi icon when fcIcon starts with Fi', () => {
    render(<AppIcon fcIcon="FiLinkedin" fallback="🔗" />);

    expect(screen.getByTestId('fi-icon')).toBeInTheDocument();
    expect(screen.queryByText('🔗')).not.toBeInTheDocument();
  });

  it('should render the vsc icon when fcIcon starts with Vsc', () => {
    render(<AppIcon fcIcon="VscGame" fallback="🎮" />);

    expect(screen.getByTestId('vsc-icon')).toBeInTheDocument();
    expect(screen.queryByText('🎮')).not.toBeInTheDocument();
  });

  it('should render the fallback when fcIcon is absent', () => {
    render(<AppIcon fallback="📝" />);

    expect(screen.getByText('📝')).toBeInTheDocument();
  });

  it('should render nothing when both fcIcon and fallback are absent', () => {
    const { container } = render(<AppIcon />);

    expect(container.firstChild).toBeNull();
  });

  it('should pass color prop to fi icon', () => {
    render(<AppIcon fcIcon="FiLinkedin" fallback="🔗" color="#0A66C2" />);

    const fiIcon = screen.getByTestId('fi-icon');
    expect(fiIcon).toHaveAttribute('color', '#0A66C2');
  });

  it('should pass size prop to icons', () => {
    render(<AppIcon fcIcon="FiLinkedin" fallback="🔗" size={32} />);

    const fiIcon = screen.getByTestId('fi-icon');
    expect(fiIcon).toHaveAttribute('size', '32');
  });
});
