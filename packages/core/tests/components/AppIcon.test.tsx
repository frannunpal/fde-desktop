// @vitest-environment jsdom
import '../../src/test/__mocks__/jsdom-setup';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../src/hooks/useDynamicIcon', () => ({
  useFcIconElement: (name: string, props?: { size?: number }) =>
    name ? <svg data-testid="fc-icon" {...props} /> : null,
}));

vi.mock('../../src/hooks/useDynamicIcon', () => ({
  useFiIconElement: (name: string, props?: { size?: number; color?: string }) =>
    name ? <svg data-testid="fi-icon" {...props} /> : null,
}));

vi.mock('../../src/hooks/useDynamicIcon', () => ({
  useVscIconElement: (name: string, props?: { size?: number }) =>
    name ? <svg data-testid="vsc-icon" {...props} /> : null,
}));

const { default: AppIcon } = await import('../../src/components/Shared/AppIcon');

describe.skip('AppIcon', () => {
  describe('with iconUrl', () => {
    it('renders image when iconUrl is provided', () => {
      const { container } = render(<AppIcon iconUrl="https://example.com/icon.png" />);

      const img = container.querySelector('img');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', 'https://example.com/icon.png');
    });

    it('renders image with custom size', () => {
      const { container } = render(<AppIcon iconUrl="https://example.com/icon.png" size={32} />);

      const img = container.querySelector('img');
      expect(img).toHaveAttribute('width', '32');
      expect(img).toHaveAttribute('height', '32');
    });

    it('prioritizes iconUrl over fcIcon', () => {
      const { container } = render(
        <AppIcon iconUrl="https://example.com/icon.png" fcIcon="FcFolder" />,
      );

      expect(container.querySelector('img')).toBeInTheDocument();
      expect(screen.queryByTestId('fc-icon')).not.toBeInTheDocument();
    });

    it('prioritizes iconUrl over fallback', () => {
      const { container } = render(
        <AppIcon iconUrl="https://example.com/icon.png" fallback="📁" />,
      );

      expect(container.querySelector('img')).toBeInTheDocument();
      expect(screen.queryByText('📁')).not.toBeInTheDocument();
    });
  });

  describe('with fcIcon', () => {
    it('renders fc icon when fcIcon starts with Fc', () => {
      render(<AppIcon fcIcon="FcEditImage" fallback="📝" />);

      expect(screen.getByTestId('fc-icon')).toBeInTheDocument();
      expect(screen.queryByText('📝')).not.toBeInTheDocument();
    });

    it('renders fi icon when fcIcon starts with Fi', () => {
      render(<AppIcon fcIcon="FiLinkedin" fallback="🔗" />);

      expect(screen.getByTestId('fi-icon')).toBeInTheDocument();
      expect(screen.queryByText('🔗')).not.toBeInTheDocument();
    });

    it('renders vsc icon when fcIcon starts with Vsc', () => {
      render(<AppIcon fcIcon="VscGame" fallback="🎮" />);

      expect(screen.getByTestId('vsc-icon')).toBeInTheDocument();
      expect(screen.queryByText('🎮')).not.toBeInTheDocument();
    });

    it('prioritizes fcIcon over fallback', () => {
      render(<AppIcon fcIcon="FcFolder" fallback="📁" />);

      expect(screen.getByTestId('fc-icon')).toBeInTheDocument();
      expect(screen.queryByText('📁')).not.toBeInTheDocument();
    });
  });

  describe('with fallback', () => {
    it('renders fallback when no iconUrl or fcIcon', () => {
      render(<AppIcon fallback="📝" />);

      expect(screen.getByText('📝')).toBeInTheDocument();
    });

    it('renders fallback emoji', () => {
      render(<AppIcon fallback="🎮" />);
      expect(screen.getByText('🎮')).toBeInTheDocument();
    });

    it('renders fallback text', () => {
      render(<AppIcon fallback="App" />);
      expect(screen.getByText('App')).toBeInTheDocument();
    });
  });

  describe('with no props', () => {
    it('returns null when no props provided', () => {
      const { container } = render(<AppIcon />);

      expect(container.firstChild).toBeNull();
    });
  });

  describe('with color', () => {
    it('passes color to fi icon', () => {
      render(<AppIcon fcIcon="FiLinkedin" fallback="🔗" color="#0A66C2" />);

      const fiIcon = screen.getByTestId('fi-icon');
      expect(fiIcon).toHaveAttribute('color', '#0A66C2');
    });
  });

  describe('with size', () => {
    it('passes size to icons', () => {
      render(<AppIcon fcIcon="FiLinkedin" fallback="🔗" size={32} />);

      const fiIcon = screen.getByTestId('fi-icon');
      expect(fiIcon).toHaveAttribute('size', '32');
    });

    it('uses default size when not specified', () => {
      const { container } = render(<AppIcon iconUrl="https://example.com/icon.png" />);

      const img = container.querySelector('img');
      expect(img).toHaveAttribute('width', '20');
      expect(img).toHaveAttribute('height', '20');
    });
  });

  describe('priority', () => {
    it('iconUrl has highest priority', () => {
      const { container } = render(
        <AppIcon iconUrl="https://example.com/icon.png" fcIcon="FcFolder" fallback="📁" />,
      );

      expect(container.querySelector('img')).toBeInTheDocument();
      expect(screen.queryByTestId('fc-icon')).not.toBeInTheDocument();
      expect(screen.queryByText('📁')).not.toBeInTheDocument();
    });

    it('fcIcon has second priority', () => {
      render(<AppIcon fcIcon="FcFolder" fallback="📁" />);

      expect(screen.getByTestId('fc-icon')).toBeInTheDocument();
      expect(screen.queryByText('📁')).not.toBeInTheDocument();
    });

    it('fallback has lowest priority', () => {
      render(<AppIcon fallback="📁" />);

      expect(screen.getByText('📁')).toBeInTheDocument();
    });
  });

  describe('CustomAppManifest compatibility', () => {
    it('works with icon only (emoji)', () => {
      render(<AppIcon fallback="🎮" />);
      expect(screen.getByText('🎮')).toBeInTheDocument();
    });

    it('works with iconUrl from dynamic app', () => {
      const { container } = render(<AppIcon iconUrl="https://example.com/app-icon.svg" />);

      expect(container.querySelector('img')).toBeInTheDocument();
    });

    it('works with fcIcon-style icon from dynamic app', () => {
      render(<AppIcon fcIcon="FcExtension" fallback="🧩" />);

      expect(screen.getByTestId('fc-icon')).toBeInTheDocument();
    });
  });
});
