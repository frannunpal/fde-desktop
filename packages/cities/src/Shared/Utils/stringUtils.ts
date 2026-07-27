/**
 * String utility functions
 */

/** Convert camelCase to Title Case with spaces */
export function camelToTitle(s: string): string {
  return s
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, c => c.toUpperCase())
    .trim();
}
