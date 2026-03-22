import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useResolvedUrl } from './useResolvedUrl';
import * as desktopStore from '@/Presentation/Store/desktopStore';
import * as getRuntime from '@/Shared/Utils/getRuntime';

vi.mock('@/Presentation/Store/desktopStore', () => ({
  fileSystem: {
    toBlobUrl: vi.fn(),
  },
}));

vi.mock('@/Shared/Utils/getRuntime', () => ({
  isDocker: vi.fn(),
}));

describe('useResolvedUrl', () => {
  const mockCreateObjectURL = vi.fn();
  const mockRevokeObjectURL = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', {
      createObjectURL: mockCreateObjectURL,
      revokeObjectURL: mockRevokeObjectURL,
    });
    vi.mocked(getRuntime.isDocker).mockReturnValue(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns undefined for undefined url', () => {
    const { result } = renderHook(() => useResolvedUrl(undefined));
    expect(result.current).toBeUndefined();
  });

  it('returns url as-is for https URLs', () => {
    const { result } = renderHook(() => useResolvedUrl('https://example.com/file.pdf'));
    expect(result.current).toBe('https://example.com/file.pdf');
  });

  it('returns url as-is for http URLs', () => {
    const { result } = renderHook(() => useResolvedUrl('http://example.com/file.pdf'));
    expect(result.current).toBe('http://example.com/file.pdf');
  });

  it('returns url as-is for absolute paths', () => {
    const { result } = renderHook(() => useResolvedUrl('/absolute/path/file.pdf'));
    expect(result.current).toBe('/absolute/path/file.pdf');
  });

  it('prepends BASE_URL to relative URLs', () => {
    const { result } = renderHook(() => useResolvedUrl('Desktop/CV_2026_English.pdf'));
    const expectedBase = import.meta.env.BASE_URL as string;
    expect(result.current).toBe(`${expectedBase}Desktop/CV_2026_English.pdf`);
  });

  it('resolves idb:// URL to blob URL', async () => {
    vi.mocked(desktopStore.fileSystem.toBlobUrl).mockResolvedValue(
      'blob:http://localhost/test-uuid',
    );

    const { result } = renderHook(() => useResolvedUrl('idb://test-key'));

    await waitFor(() => {
      expect(result.current).toBe('blob:http://localhost/test-uuid');
    });
  });

  it('returns undefined when blob not found', async () => {
    vi.mocked(desktopStore.fileSystem.toBlobUrl).mockResolvedValue(null);

    const { result } = renderHook(() => useResolvedUrl('idb://missing-key'));

    await waitFor(() => {
      expect(result.current).toBeUndefined();
    });
  });

  describe('Docker mode', () => {
    beforeEach(() => {
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
    });

    it('resolves /api/fs URL to blob URL in Docker mode', async () => {
      vi.mocked(desktopStore.fileSystem.toBlobUrl).mockResolvedValue(
        'blob:http://localhost/blob-uuid',
      );

      const { result } = renderHook(() =>
        useResolvedUrl('/api/fs?action=file&path=/Desktop/image.png'),
      );

      await waitFor(() => {
        expect(result.current).toBe('blob:http://localhost/blob-uuid');
      });
      expect(desktopStore.fileSystem.toBlobUrl).toHaveBeenCalledWith(
        '/api/fs?action=file&path=/Desktop/image.png',
      );
    });

    it('returns undefined when /api/fs blob not found in Docker mode', async () => {
      vi.mocked(desktopStore.fileSystem.toBlobUrl).mockResolvedValue(null);

      const { result } = renderHook(() => useResolvedUrl('/api/fs?action=file&path=/missing.png'));

      await waitFor(() => {
        expect(result.current).toBeUndefined();
      });
    });
  });

  describe('non-Docker mode', () => {
    it('returns /api/fs URL as-is when not in Docker mode', () => {
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);

      const { result } = renderHook(() =>
        useResolvedUrl('/api/fs?action=file&path=/Desktop/image.png'),
      );

      expect(result.current).toBe('/api/fs?action=file&path=/Desktop/image.png');
    });
  });
});
