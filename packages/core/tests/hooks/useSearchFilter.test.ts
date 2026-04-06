// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSearchFilter } from '../../src';

interface TestItem {
  id: string;
  name: string;
  description: string;
}

const items: TestItem[] = [
  { id: '1', name: 'Notepad', description: 'Text editor' },
  { id: '2', name: 'Terminal', description: 'Command line' },
  { id: '3', name: 'Settings', description: 'Configuration' },
  { id: '4', name: 'DOOM', description: 'Classic game' },
];

describe('useSearchFilter', () => {
  it('should return all items when query is empty', () => {
    const { result } = renderHook(() => useSearchFilter(items, '', item => item.name));

    expect(result.current).toHaveLength(4);
    expect(result.current).toEqual(items);
  });

  it('should return all items when query is only whitespace', () => {
    const { result } = renderHook(() => useSearchFilter(items, '   ', item => item.name));

    expect(result.current).toHaveLength(4);
  });

  it('should filter items by searchable text', () => {
    const { result } = renderHook(() => useSearchFilter(items, 'notepad', item => item.name));

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('Notepad');
  });

  it('should be case-insensitive', () => {
    const { result } = renderHook(() => useSearchFilter(items, 'DOOM', item => item.name));

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('DOOM');
  });

  it('should return empty array when no matches', () => {
    const { result } = renderHook(() => useSearchFilter(items, 'nonexistent', item => item.name));

    expect(result.current).toHaveLength(0);
  });

  it('should match partial text', () => {
    const { result } = renderHook(() => useSearchFilter(items, 'term', item => item.name));

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('Terminal');
  });

  it('should handle special characters', () => {
    const specialItems = [
      { id: '1', name: 'App (beta)', description: '' },
      { id: '2', name: 'App [v2]', description: '' },
    ];

    const { result } = renderHook(() => useSearchFilter(specialItems, 'beta', item => item.name));

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('App (beta)');
  });

  it('should search in combined fields', () => {
    const { result } = renderHook(() =>
      useSearchFilter(items, 'game', item => `${item.name} ${item.description}`),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('DOOM');
  });

  it('should update when query changes', () => {
    const { result, rerender } = renderHook(
      ({ query }) => useSearchFilter(items, query, item => item.name),
      { initialProps: { query: '' } },
    );

    expect(result.current).toHaveLength(4);

    rerender({ query: 'note' });
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('Notepad');

    rerender({ query: 'set' });
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('Settings');
  });

  it('should update when items change', () => {
    const { result, rerender } = renderHook(
      ({ items: currentItems }) => useSearchFilter(currentItems, 'app', item => item.name),
      { initialProps: { items } },
    );

    expect(result.current).toHaveLength(0);

    const newItems = [...items, { id: '5', name: 'App Store', description: 'Apps' }];
    rerender({ items: newItems });

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('App Store');
  });
});

describe('useSearchFilter with multiple fields', () => {
  const items = [
    { id: 'device-info', name: 'Device Info' },
    { id: 'calendar', name: 'Calendar' },
    { id: 'pdf-viewer', name: 'PDF Viewer' },
  ];

  it('should match by id when searching with array', () => {
    const { result } = renderHook(() =>
      useSearchFilter(items, 'device-info', item => [item.id, item.name]),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].id).toBe('device-info');
  });

  it('should match by name when searching with array', () => {
    const { result } = renderHook(() =>
      useSearchFilter(items, 'info', item => [item.id, item.name]),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('Device Info');
  });

  it('should match partial id', () => {
    const { result } = renderHook(() =>
      useSearchFilter(items, 'device', item => [item.id, item.name]),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].id).toBe('device-info');
  });

  it('should return empty when no match in any field', () => {
    const { result } = renderHook(() =>
      useSearchFilter(items, 'nonexistent', item => [item.id, item.name]),
    );

    expect(result.current).toHaveLength(0);
  });

  it('should match in multiple fields', () => {
    const multiItems = [
      { id: 'test', name: 'Test App', description: 'A test application' },
      { id: 'other', name: 'Other', description: 'test description' },
    ];

    const { result } = renderHook(() =>
      useSearchFilter(multiItems, 'test', item => [item.id, item.name, item.description]),
    );

    expect(result.current).toHaveLength(2);
  });

  it('should be case-insensitive with array fields', () => {
    const { result } = renderHook(() =>
      useSearchFilter(items, 'DEVICE-INFO', item => [item.id, item.name]),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].id).toBe('device-info');
  });
});
