import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSkin } from './useSkin';

// Mock the settings store
const mockState = {
  activeSkinId: null as string | null,
  setActiveSkin: vi.fn(),
};

vi.mock('../../stores/settingsStore', () => ({
  useSettingsStore: vi.fn(selector => selector(mockState)),
}));

describe('useSkin', () => {
  it('should return null when no skin is active', () => {
    mockState.activeSkinId = null;
    const { result } = renderHook(() => useSkin());
    expect(result.current).toBeNull();
  });

  it('should return the skin when activeSkinId is set', () => {
    mockState.activeSkinId = 'dracula';
    const { result } = renderHook(() => useSkin());
    expect(result.current).not.toBeNull();
    expect(result.current?.id).toBe('dracula');
  });
});
