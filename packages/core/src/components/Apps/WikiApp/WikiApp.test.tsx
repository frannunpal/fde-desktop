import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import WikiApp from './WikiApp';

vi.mock('../../../stores/settingsStore', () => ({
  useSettingsStore: vi.fn((selector: (s: { theme: { mode: string } }) => unknown) =>
    selector({ theme: { mode: 'light' } }),
  ),
}));

vi.mock('./WikiApp.module.css', () => ({ default: { frame: 'frame', container: 'container' } }));

describe('WikiApp', () => {
  const notifyReady = vi.fn();

  beforeEach(() => {
    notifyReady.mockClear();
  });

  it('renders an iframe pointing to the wiki', () => {
    render(<WikiApp notifyReady={notifyReady} />);

    const iframe = screen.getByTitle('FDE Desktop Wiki');
    expect(iframe).toBeInTheDocument();
    expect(iframe.tagName).toBe('IFRAME');
    expect(iframe).toHaveAttribute('src', expect.stringContaining('wiki/index.html'));
  });

  it('calls notifyReady on mount', () => {
    render(<WikiApp notifyReady={notifyReady} />);

    expect(notifyReady).toHaveBeenCalledTimes(1);
  });

  it('does not call notifyReady twice on re-render', () => {
    const { rerender } = render(<WikiApp notifyReady={notifyReady} />);
    rerender(<WikiApp notifyReady={notifyReady} />);

    expect(notifyReady).toHaveBeenCalledTimes(1);
  });

  it('passes contentData to notifyReady', () => {
    const win = { contentData: { section: 'architecture' } } as never;
    render(<WikiApp notifyReady={notifyReady} window={win} />);

    expect(notifyReady).toHaveBeenCalledWith({ section: 'architecture' });
  });

  it('sends theme to iframe on wiki-ready message', async () => {
    render(<WikiApp notifyReady={notifyReady} />);

    const iframe = screen.getByTitle('FDE Desktop Wiki') as HTMLIFrameElement;
    const postMessage = vi.fn();
    Object.defineProperty(iframe, 'contentWindow', { value: { postMessage }, writable: true });

    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { data: { type: 'wiki-ready' } }));
    });

    expect(postMessage).toHaveBeenCalledWith({ type: 'fde-theme', mode: 'light' }, '*');
  });

  it('has correct aria-label for accessibility', () => {
    render(<WikiApp notifyReady={notifyReady} />);

    const iframe = screen.getByTitle('FDE Desktop Wiki');
    expect(iframe).toHaveAttribute('aria-label', 'Wiki documentation with graph view');
  });
});
