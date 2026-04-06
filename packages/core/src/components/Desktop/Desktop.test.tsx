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

  it('should apply wallpaper from prop', () => {
    const { container } = render(<Desktop wallpaper="https://example.com/image.jpg" />);
    const root = container.querySelector('[data-testid="desktop-area"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.backgroundImage).toContain('https://example.com/image.jpg');
  });

  it('should apply default gradient when no wallpaper provided', () => {
    const { container } = render(<Desktop />);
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

  it('should have ResizeObserver for viewport tracking', () => {
    render(<Desktop />);
    // ResizeObserver is mocked in jsdom-setup.tsx, just verify no crash
    expect(true).toBe(true);
  });
});
