// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import Desktop from './Desktop';

const mockSetViewportSize = vi.fn();

vi.mock('../../stores/desktopStore', () => ({
  useDesktopStore: vi.fn(selector => {
    if (typeof selector === 'function') {
      return selector({ setViewportSize: mockSetViewportSize });
    }
    return { setViewportSize: mockSetViewportSize };
  }),
}));

describe('Desktop', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render children', () => {
    render(
      <Desktop>
        <span>child content</span>
      </Desktop>,
    );
    expect(screen.getByText('child content')).toBeInTheDocument();
  });

  it('should apply wallpaper from prop with default module', () => {
    const { container } = render(
      <Desktop wallpaper="https://example.com/image.jpg" wallpaperModule="default" />,
    );
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.backgroundImage).toContain('example.com/image.jpg');
  });

  it('should apply CSS gradient directly for gradient module', () => {
    const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    const { container } = render(<Desktop wallpaper={gradient} wallpaperModule="gradient" />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.backgroundImage).toContain('linear-gradient');
  });

  it('should apply radial gradient for gradient module', () => {
    const gradient = 'radial-gradient(circle, #333 0%, #000 100%)';
    const { container } = render(<Desktop wallpaper={gradient} wallpaperModule="gradient" />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.backgroundImage).toContain('radial-gradient');
  });

  it('should not wrap gradient in url() for gradient module', () => {
    const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    const { container } = render(<Desktop wallpaper={gradient} wallpaperModule="gradient" />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root?.style.backgroundImage).not.toContain('url(');
  });

  it('should wrap URL in url() for default module', () => {
    const { container } = render(
      <Desktop wallpaper="https://example.com/img.jpg" wallpaperModule="default" />,
    );
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root?.style.backgroundImage).toContain('url(');
  });

  it('should apply default wallpaper image when no wallpaper or module provided', () => {
    const { container } = render(<Desktop />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    // default module is 'default' → wraps DEFAULT_WALLPAPER_URL in url()
    expect(root?.style.backgroundImage).toMatch(/^url\(.*\)$/);
  });

  it('should apply default gradient when module is gradient and no wallpaper provided', () => {
    const { container } = render(<Desktop wallpaperModule="gradient" />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.backgroundImage).toContain('linear-gradient');
  });

  it('should apply backgroundColor from prop', () => {
    const { container } = render(<Desktop backgroundColor="#ff0000" />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.backgroundColor).toBe('rgb(255, 0, 0)');
  });

  it('should call onContextMenu when right-clicked', () => {
    const onContextMenu = vi.fn();
    const { container } = render(<Desktop onContextMenu={onContextMenu} />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    root?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    expect(onContextMenu).toHaveBeenCalled();
  });
});
