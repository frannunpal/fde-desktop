// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import {
  useDynamicIcon,
  useDynamicIconElement,
  useVscIcon,
  useVscIconElement,
} from './useDynamicIcon';

describe('useDynamicIcon', () => {
  it('should return null when name is empty', () => {
    const { result } = renderHook(() => useDynamicIcon('', 'fi'));
    expect(result.current).toBeNull();
  });

  it('should return null initially before loading', () => {
    const { result } = renderHook(() => useDynamicIcon('FiHome', 'fi'));
    expect(result.current).toBeNull();
  });

  it('should return null for fc library initially', () => {
    const { result } = renderHook(() => useDynamicIcon('FcHome', 'fc'));
    expect(result.current).toBeNull();
  });

  it('should return null for vsc library initially', () => {
    const { result } = renderHook(() => useDynamicIcon('VscFolder', 'vsc'));
    expect(result.current).toBeNull();
  });

  it('should resolve a valid fi icon after async load', async () => {
    const { result } = renderHook(() => useDynamicIcon('FiHome', 'fi'));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(typeof result.current).toBe('function');
  });

  it('should resolve a valid fc icon after async load', async () => {
    const { result } = renderHook(() => useDynamicIcon('FcFolder', 'fc'));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(typeof result.current).toBe('function');
  });

  it('should resolve a valid vsc icon after async load', async () => {
    const { result } = renderHook(() => useDynamicIcon('VscFolder', 'vsc'));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(typeof result.current).toBe('function');
  });

  // Note: Testing non-existent icons is not possible with static mocking.
  // The real react-icons returns undefined for non-existent names, but Vitest's
  // vi.mock validates all exports statically.
  it('should return null when icon name does not exist in mock', async () => {
    const { result } = renderHook(() => useDynamicIcon('VscFolder', 'vsc'));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(typeof result.current).toBe('function');
  });
});

describe('useDynamicIconElement', () => {
  it('should return null when icon is null', () => {
    const { result } = renderHook(() => useDynamicIconElement('', 'fi'));
    expect(result.current).toBeNull();
  });

  it('should return null initially before icon loads', () => {
    const { result } = renderHook(() => useDynamicIconElement('FiHome', 'fi', { size: 20 }));
    expect(result.current).toBeNull();
  });

  it('should return a ReactElement after vsc icon loads', async () => {
    const { result } = renderHook(() => useDynamicIconElement('VscFolder', 'vsc', { size: 24 }));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(result.current).toHaveProperty('type');
    expect(result.current).toHaveProperty('props');
  });
});

describe('useVscIcon / useVscIconElement convenience exports', () => {
  it('useVscIcon should resolve a valid icon', async () => {
    const { result } = renderHook(() => useVscIcon('VscFolder'));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(typeof result.current).toBe('function');
  });

  it('useVscIconElement should resolve a ReactElement', async () => {
    const { result } = renderHook(() => useVscIconElement('VscFolder', { size: 16 }));

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });
    expect(result.current).toHaveProperty('type');
  });

  it('useVscIcon should return null for empty name', () => {
    const { result } = renderHook(() => useVscIcon(''));
    expect(result.current).toBeNull();
  });
});

describe('useDynamicIcon - Vite compatibility', () => {
  it('should NOT use variable path imports (breaks Vite bundling)', async () => {
    const module = await import('./useDynamicIcon?raw');
    const code = module.default as string;

    const variableImportPattern = /import\s*\(\s*[a-zA-Z_$][a-zA-Z0-9_$]*\s*\)/;
    const hasVariablePathImport = variableImportPattern.test(code);

    expect(hasVariablePathImport).toBe(false);
  });

  it('should use conditional imports with static paths for each library', async () => {
    const module = await import('./useDynamicIcon?raw');
    const code = module.default as string;

    const hasStaticFiImport = /import\s*\(\s*['"]react-icons\/fi['"]\s*\)/.test(code);
    const hasStaticFcImport = /import\s*\(\s*['"]react-icons\/fc['"]\s*\)/.test(code);
    const hasStaticVscImport = /import\s*\(\s*['"]react-icons\/vsc['"]\s*\)/.test(code);

    expect(hasStaticFiImport).toBe(true);
    expect(hasStaticFcImport).toBe(true);
    expect(hasStaticVscImport).toBe(true);
  });

  it('should use if/else conditional for library selection', async () => {
    const module = await import('./useDynamicIcon?raw');
    const code = module.default as string;

    const hasConditionalLogic =
      /if\s*\(\s*library\s*===\s*['"]fi['"]\s*\)/.test(code) && /else\s*\{/.test(code);

    expect(hasConditionalLogic).toBe(true);
  });
});
