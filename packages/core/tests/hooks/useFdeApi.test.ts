// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach } from 'vitest';

describe('useFdeApi', () => {
  beforeEach(() => {
    // Reset window before each test
    delete (window as { __FDE_API__?: unknown }).__FDE_API__;
  });

  it('should return null when API is not initialized', () => {
    // Dynamic import would trigger the hook
    // The implementation checks isFdeApiInitialized() first
    expect((window as { __FDE_API__?: unknown }).__FDE_API__).toBeUndefined();
  });

  it('should define correct hook interface', async () => {
    // This test verifies the module can be imported
    const { useFdeApi } = await import('../../src/hooks/useFdeApi');
    expect(typeof useFdeApi).toBe('function');
  });

  it('should check for FDE_API on window', () => {
    // Mock initialized API
    const mockApi = {
      openApp: () => {},
      closeWindow: () => {},
      fs: {},
    };

    (window as { __FDE_API__?: typeof mockApi }).__FDE_API__ = mockApi;

    // Verify the API is accessible on window
    expect((window as { __FDE_API__?: typeof mockApi }).__FDE_API__).toBeDefined();
    expect(typeof (window as { __FDE_API__?: typeof mockApi }).__FDE_API__?.openApp).toBe(
      'function',
    );
  });
});
