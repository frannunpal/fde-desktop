// @vitest-environment jsdom
import '../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockFetch = vi.fn<any>();
global.fetch = mockFetch as unknown as typeof fetch;

describe('resetDockerWorkspace', () => {
  beforeEach(() => {
    mockFetch.mockResolvedValue({ ok: true });
  });

  it('calls POST /api/fs/reset and POST /api/fs/seed when in Docker mode', async () => {
    Object.defineProperty(window, '__FDE_IN_DOCKER__', {
      value: true,
      writable: true,
      configurable: true,
    });
    const { resetDockerWorkspace } = await import('./resetDockerWorkspace');

    await resetDockerWorkspace();

    expect(mockFetch).toHaveBeenCalledWith('/api/fs/reset', { method: 'POST' });
    expect(mockFetch).toHaveBeenCalledWith('/api/fs/seed', { method: 'POST' });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('does not call fetch when not in Docker mode', async () => {
    Object.defineProperty(window, '__FDE_IN_DOCKER__', {
      value: false,
      writable: true,
      configurable: true,
    });
    vi.resetModules();
    const { resetDockerWorkspace } = await import('./resetDockerWorkspace');

    await resetDockerWorkspace();

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns a Promise', async () => {
    Object.defineProperty(window, '__FDE_IN_DOCKER__', {
      value: false,
      writable: true,
      configurable: true,
    });
    vi.resetModules();
    const { resetDockerWorkspace } = await import('./resetDockerWorkspace');

    const result = resetDockerWorkspace();
    expect(result).toBeInstanceOf(Promise);
  });
});
