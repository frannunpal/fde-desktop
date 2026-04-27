/**
 * Wiki module exports
 * @module Wiki
 */

// Components
export { WikiPage } from './WikiPage';
export type {
  WikiPageProps,
  WikiPageMeta,
  WikiPage as WikiPageType,
  WikiLinkProps,
  ParsedWikiLink,
} from './types';

// Utilities
export { parseWikiPage, parseWikiPages, extractWikiMeta } from './utils/parseWikiPage';
export { extractPermalinks, titleToPermalink } from './utils/extractPermalinks';
