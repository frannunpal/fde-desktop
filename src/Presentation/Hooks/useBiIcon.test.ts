// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useBiIcon } from './useBiIcon';

vi.mock('react-icons/bi', () => ({
  BiLogoLinkedin: () => null,
  BiLogoGithub: () => null,
}));

describe('useBiIcon', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return null initially', () => {
    const { result } = renderHook(() => useBiIcon('BiLogoLinkedin'));
    expect(result.current).toBeNull();
  });

  it('should load and return the icon after dynamic import resolves', async () => {
    const { result } = renderHook(() => useBiIcon('BiLogoLinkedin'));

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(typeof result.current).toBe('function');
  });

  it('should return null for an unknown icon name', async () => {
    vi.mock('react-icons/bi', () => ({
      BiLogoLinkedin: () => null,
      BiLogoGithub: () => null,
      BiUnknown: undefined,
    }));
    const { result } = renderHook(() => useBiIcon('BiUnknown'));

    await act(async () => {
      await import('react-icons/bi');
    });

    expect(result.current).toBeNull();
  });

  it('should return null when name is empty string', () => {
    const { result } = renderHook(() => useBiIcon(''));
    expect(result.current).toBeNull();
  });

  it('should update icon when name changes', async () => {
    const { result, rerender } = renderHook(({ name }: { name: string }) => useBiIcon(name), {
      initialProps: { name: 'BiLogoLinkedin' },
    });

    await waitFor(() => expect(result.current).not.toBeNull());

    act(() => {
      rerender({ name: 'BiLogoGithub' });
    });

    await waitFor(() => expect(result.current).not.toBeNull());
  });

  it('should load icons from bi package', async () => {
    const { result } = renderHook(() => useBiIcon('BiLogoGithub'));

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(typeof result.current).toBe('function');
  });
});
