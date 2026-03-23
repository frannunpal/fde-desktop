import { describe, it, expect } from 'vitest';
import { appendDirtyIndicator } from './useMenuBarUtils';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';

describe('appendDirtyIndicator', () => {
  it('returns items unchanged when isDirty is false', () => {
    const items: AppMenuElement[] = [{ type: 'menu', label: 'File', items: [] }];

    const result = appendDirtyIndicator(items, false);

    expect(result).toBe(items);
    expect(result).toHaveLength(1);
  });

  it('appends dirty-indicator when isDirty is true', () => {
    const items: AppMenuElement[] = [{ type: 'menu', label: 'File', items: [] }];

    const result = appendDirtyIndicator(items, true);

    expect(result).toHaveLength(2);
    expect(result[1]).toEqual({ type: 'dirty-indicator' });
  });

  it('returns new array when dirty (immutable)', () => {
    const items: AppMenuElement[] = [{ type: 'menu', label: 'File', items: [] }];

    const result = appendDirtyIndicator(items, true);

    expect(result).not.toBe(items);
    expect(items).toHaveLength(1); // Original unchanged
  });

  it('returns same array reference when not dirty', () => {
    const items: AppMenuElement[] = [
      { type: 'menu', label: 'File', items: [] },
      { type: 'switch', label: 'Option', checked: false, onChange: () => {} },
    ];

    const result = appendDirtyIndicator(items, false);

    expect(result).toBe(items);
    expect(result).toHaveLength(2);
  });

  it('works with empty items array', () => {
    const items: AppMenuElement[] = [];

    const result = appendDirtyIndicator(items, true);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ type: 'dirty-indicator' });
  });
});
