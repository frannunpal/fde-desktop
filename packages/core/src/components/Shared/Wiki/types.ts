/**
 * Types for Wiki rendering components
 * @module Wiki
 */

/**
 * Frontmatter metadata from wiki markdown files
 * Matches the SCHEMA.md structure in the wiki directory
 */
export interface WikiPageMeta {
  /** Page title */
  title: string;
  /** Creation date (YYYY-MM-DD) */
  created: string;
  /** Last update date (YYYY-MM-DD) */
  updated: string;
  /** Page type according to wiki taxonomy */
  type: 'entity' | 'concept' | 'comparison' | 'query';
  /** Tags from the wiki taxonomy */
  tags: string[];
  /** Optional source references */
  sources?: string[];
  /** Optional contradictions for review */
  contradictions?: string[];
}

/**
 * Represents a parsed wiki page
 */
export interface WikiPage {
  /** URL-safe identifier derived from filename */
  slug: string;
  /** Parsed frontmatter metadata */
  meta: WikiPageMeta;
  /** Markdown content without frontmatter */
  content: string;
  /** Raw markdown with frontmatter included */
  raw: string;
}

/**
 * Props for the WikiPage component
 */
export interface WikiPageProps {
  /** Markdown content with frontmatter */
  content: string;
  /** List of permalinks that exist (for link validation) */
  permalinks?: string[];
  /** Callback when user clicks a wikilink */
  onWikiLinkClick?: (permalink: string) => void;
  /** Custom class name */
  className?: string;
}

/**
 * Props for internal WikiLink component
 */
export interface WikiLinkProps {
  /** The permalink/slug of the target page */
  href: string;
  /** Display text for the link */
  children: React.ReactNode;
  /** Whether the target page exists */
  exists?: boolean;
  /** Click handler */
  onClick?: (permalink: string) => void;
}

/**
 * Parsed wikilink from markdown
 */
export interface ParsedWikiLink {
  /** Original text in brackets */
  value: string;
  /** URL-safe permalink */
  permalink: string;
  /** Display alias if different from value */
  alias?: string;
  /** Whether the target exists */
  exists: boolean;
}
