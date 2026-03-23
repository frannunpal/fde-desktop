import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';

/**
 * Appends a dirty-indicator element to menu items if dirty.
 * Returns a new array when dirty (immutable), or the original array when not dirty.
 *
 * @param items - The array of menu elements
 * @param isDirty - Whether there are unsaved changes
 * @returns The same array if not dirty, or a new array with dirty-indicator appended
 *
 * @example
 * const items: AppMenuElement[] = [
 *   { type: 'menu', label: 'File', items: [...] }
 * ];
 *
 * return appendDirtyIndicator(items, isDirty);
 */
export function appendDirtyIndicator(items: AppMenuElement[], isDirty: boolean): AppMenuElement[] {
  if (!isDirty) return items;

  return [...items, { type: 'dirty-indicator' as const }];
}
