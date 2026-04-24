/**
 * Extract permalinks from wiki index.md
 * @module Wiki/utils
 */

/**
 * Extract all wikilinks from markdown content
 * Returns a set of permalinks for link validation
 *
 * Supports formats:
 * - [[page-name]] — simple link
 * - [[page-name|alias]] — link with pipe alias
 * - [[page-name:alias]] — link with colon alias
 *
 * @param content - The markdown content (typically index.md)
 * @returns Set of permalinks that exist in the wiki
 *
 * @example
 * ```ts
 * const indexContent = `
 * - [[window-component]] — Window system
 * - [[desktop-store]] — State management
 * `;
 * const permalinks = extractPermalinks(indexContent);
 * // Set { 'window-component', 'desktop-store' }
 * ```
 */
export function extractPermalinks(content: string): Set<string> {
  const permalinks = new Set<string>();

  // Match [[page-name]] and [[page-name|alias]] and [[page-name:alias]]
  // The regex captures:
  // - [[page-name]] → page-name
  // - [[page-name|alias]] → page-name
  // - [[page-name:alias]] → page-name:alias (we then split)
  const linkRegex = /\[\[([^\]|]+)(?:[|:][^\]]+)?\]\]/g;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(content)) !== null) {
    const rawMatch = match[1].trim();
    // Ensure pageName is not empty
    if (rawMatch) {
      // For colon-separated aliases, extract just the page name
      // [[desktop-store:State]] → desktop-store
      const pageName = rawMatch.split(':')[0].trim();
      if (pageName) {
        permalinks.add(pageName);
      }
    }
  }

  return permalinks;
}

/**
 * Convert a wiki page title to a permalink
 * Handles the SCHEMA.md naming convention (lowercase, dashes)
 *
 * @param title - The page title or filename
 * @returns URL-safe permalink
 */
export function titleToPermalink(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
