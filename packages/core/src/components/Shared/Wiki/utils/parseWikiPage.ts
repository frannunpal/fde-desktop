/**
 * Parse wiki page content with frontmatter
 * @module Wiki/utils
 */

import matter from 'gray-matter';
import type { WikiPage, WikiPageMeta } from '../types';
import { titleToPermalink } from './extractPermalinks';

/**
 * Convert a date value to ISO date string (YYYY-MM-DD)
 */
function dateToString(date: unknown): string {
  if (!date) return new Date().toISOString().split('T')[0];
  if (typeof date === 'string') return date.split('T')[0];
  if (date instanceof Date) return date.toISOString().split('T')[0];
  return String(date).split('T')[0];
}

/**
 * Parse raw markdown content with YAML frontmatter
 *
 * @param raw - The raw markdown content with frontmatter
 * @param filename - Optional filename to derive slug from
 * @returns Parsed WikiPage with metadata and content
 *
 * @example
 * ```ts
 * const page = parseWikiPage(markdown, 'window-component.md');
 * console.log(page.meta.title); // "Window Component"
 * console.log(page.content); // Markdown without frontmatter
 * ```
 */
export function parseWikiPage(raw: string, filename?: string): WikiPage {
  const { data, content } = matter(raw);

  const meta: WikiPageMeta = {
    title: data.title ?? 'Untitled',
    created: dateToString(data.created),
    updated: dateToString(data.updated),
    type: data.type ?? 'concept',
    tags: Array.isArray(data.tags) ? data.tags : [],
    sources: Array.isArray(data.sources) ? data.sources : undefined,
    contradictions: Array.isArray(data.contradictions) ? data.contradictions : undefined,
  };

  // Derive slug: prefer filename, then title, then 'untitled'
  let slug = 'untitled';
  if (filename) {
    slug = filename.replace(/\.md$/, '').toLowerCase();
  } else if (meta.title) {
    slug = titleToPermalink(meta.title);
  }

  return {
    slug,
    meta,
    content,
    raw,
  };
}

/**
 * Parse multiple wiki pages at once
 */
export function parseWikiPages(pages: Array<{ content: string; filename?: string }>): WikiPage[] {
  return pages.map(({ content, filename }) => parseWikiPage(content, filename));
}

/**
 * Extract frontmatter metadata without parsing the full content
 */
export function extractWikiMeta(raw: string): Partial<WikiPageMeta> {
  const { data } = matter(raw);
  return {
    ...data,
    created: dateToString(data.created),
    updated: dateToString(data.updated),
  } as Partial<WikiPageMeta>;
}
