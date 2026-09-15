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

vi.mock('./Desktop.module.css', () => ({
  __esModule: true,
  default: {
    root: 'mock-root',
    background: 'mock-background',
    noiseOverlay: 'mock-noise-overlay',
  },
}));

describe('Desktop', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // jsdom has no WebGL: the live wallpaper canvas falls back to its gradient poster.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it('should render children', () => {
    render(
      <Desktop>
        <span>child content</span>
      </Desktop>,
    );
    expect(screen.getByText('child content')).toBeInTheDocument();
  });

  it('should render with data-testid', () => {
    const { container } = render(
      <Desktop wallpaper="https://example.com/image.jpg" wallpaperModule="default" />,
    );
    expect(container.querySelector('[data-testid="desktop-area"]')).toBeInTheDocument();
  });

  it('should apply wallpaper from prop with default module', () => {
    const { container } = render(
      <Desktop wallpaper="https://example.com/image.jpg" wallpaperModule="default" />,
    );
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
    expect(bg.style.backgroundImage).toContain('example.com/image.jpg');
  });

  it('should apply CSS gradient directly for gradient module', () => {
    const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    const { container } = render(<Desktop wallpaper={gradient} wallpaperModule="gradient" />);
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
    expect(bg.style.backgroundImage).toContain('linear-gradient');
  });

  it('should apply radial gradient for gradient module', () => {
    const gradient = 'radial-gradient(circle, #333 0%, #000 100%)';
    const { container } = render(<Desktop wallpaper={gradient} wallpaperModule="gradient" />);
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
    expect(bg.style.backgroundImage).toContain('radial-gradient');
  });

  it('should not wrap gradient in url() for gradient module', () => {
    const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    const { container } = render(<Desktop wallpaper={gradient} wallpaperModule="gradient" />);
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
    expect(bg.style.backgroundImage).not.toContain('url(');
  });

  it('should wrap URL in url() for default module', () => {
    const { container } = render(
      <Desktop wallpaper="https://example.com/img.jpg" wallpaperModule="default" />,
    );
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
    expect(bg.style.backgroundImage).toContain('url(');
  });

  it('should apply default wallpaper image when no wallpaper or module provided', () => {
    const { container } = render(<Desktop />);
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
  });

  it('should apply default gradient when module is gradient and no wallpaper provided', () => {
    const { container } = render(<Desktop wallpaperModule="gradient" />);
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
  });

  it('should apply backgroundColor from prop', () => {
    const { container } = render(<Desktop backgroundColor="#ff0000" />);
    const bg = container.querySelector('.mock-background') as HTMLElement;
    expect(bg).toBeTruthy();
    expect(bg.style.backgroundColor).toBe('rgb(255, 0, 0)');
  });

  it('should render the live wallpaper canvas as the background for the webgl module', () => {
    const { container } = render(
      <Desktop wallpaper="https://example.com/image.jpg" wallpaperModule="webgl" />,
    );

    const bg = container.querySelector('.mock-background') as HTMLElement;
    const canvas = screen.getByTestId('webgl-wallpaper');
    expect(canvas).toBeInTheDocument();
    expect(bg).toContainElement(canvas);
    expect(bg.style.backgroundImage).not.toContain('url(');
  });

  it('should keep the noise overlay on top of the live wallpaper', () => {
    const wallpaperWithNoise =
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%) url(data:image/png;base64,iVBORw0KGgo=)';
    const { container } = render(
      <Desktop wallpaper={wallpaperWithNoise} wallpaperModule="webgl" />,
    );

    const noise = container.querySelector('.mock-noise-overlay') as HTMLElement;
    expect(noise).toBeInTheDocument();
    expect(noise.style.backgroundImage).toContain('data:image/png;base64');
  });

  it('should call onContextMenu when right-clicked', () => {
    const onContextMenu = vi.fn();
    const { container } = render(<Desktop onContextMenu={onContextMenu} />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    root?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    expect(onContextMenu).toHaveBeenCalled();
  });
});
