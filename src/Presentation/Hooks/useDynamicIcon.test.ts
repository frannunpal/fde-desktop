import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDynamicIcon, useDynamicIconElement } from './useDynamicIcon';

describe('useDynamicIcon', () => {
  it('should return null when name is empty', () => {
    const { result } = renderHook(() => useDynamicIcon('', 'bi'));
    expect(result.current).toBeNull();
  });

  it('should return null initially before loading', () => {
    const { result } = renderHook(() => useDynamicIcon('BiHome', 'bi'));
    expect(result.current).toBeNull();
  });

  it('should return null for fc library initially', () => {
    const { result } = renderHook(() => useDynamicIcon('FcHome', 'fc'));
    expect(result.current).toBeNull();
  });
});

describe('useDynamicIconElement', () => {
  it('should return null when icon is null', () => {
    const { result } = renderHook(() => useDynamicIconElement('', 'bi'));
    expect(result.current).toBeNull();
  });

  it('should return null initially before icon loads', () => {
    const { result } = renderHook(() => useDynamicIconElement('BiHome', 'bi', { size: 20 }));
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

    const hasStaticBiImport = /import\s*\(\s*['"]react-icons\/bi['"]\s*\)/.test(code);
    const hasStaticFcImport = /import\s*\(\s*['"]react-icons\/fc['"]\s*\)/.test(code);

    expect(hasStaticBiImport).toBe(true);
    expect(hasStaticFcImport).toBe(true);
  });

  it('should use if/else conditional for library selection', async () => {
    const module = await import('./useDynamicIcon?raw');
    const code = module.default as string;

    const hasConditionalLogic =
      /if\s*\(\s*library\s*===\s*['"]bi['"]\s*\)/.test(code) && /else\s*\{/.test(code);

    expect(hasConditionalLogic).toBe(true);
  });
});
