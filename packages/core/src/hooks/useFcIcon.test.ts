// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useFcIcon } from './useDynamicIcon';

describe('useFcIcon', () => {
  it('should return null initially', () => {
    const { result } = renderHook(() => useFcIcon('FcEditImage'));

    expect(result.current).toBeNull();
  });

  it('should load and return the icon after dynamic import resolves', async () => {
    const { result } = renderHook(() => useFcIcon('FcEditImage'));

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(typeof result.current).toBe('function');
  });

  it('should return null when name is empty string', () => {
    const { result } = renderHook(() => useFcIcon(''));

    expect(result.current).toBeNull();
  });

  it('should update icon when name changes', async () => {
    const { result, rerender } = renderHook(({ name }: { name: string }) => useFcIcon(name), {
      initialProps: { name: 'FcEditImage' },
    });

    await waitFor(() => expect(result.current).not.toBeNull());

    act(() => {
      rerender({ name: 'FcCommandLine' });
    });

    await waitFor(() => expect(result.current).not.toBeNull());
  });
});
