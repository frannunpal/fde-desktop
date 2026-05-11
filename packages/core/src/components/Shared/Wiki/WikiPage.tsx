/**
 * WikiPage - Renders markdown with frontmatter and wikilinks
 * @module Wiki
 */

import type { FC, ReactNode, AnchorHTMLAttributes } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkFrontmatter from 'remark-frontmatter';
import remarkWikiLink from 'remark-wiki-link';
import { Badge, Box, Group, Paper, Text, Title } from '@mantine/core';
import type { WikiPageProps, WikiPageMeta } from './types';
import { parseWikiPage } from './utils/parseWikiPage';
import { titleToPermalink } from './utils/extractPermalinks';
import classes from './WikiPage.module.css';

/**
 * Page type badge colors
 */
const TYPE_COLORS: Record<WikiPageMeta['type'], string> = {
  entity: 'blue',
  concept: 'green',
  comparison: 'orange',
  query: 'purple',
};

/**
 * Resolve wiki link href for internal navigation
 */
function resolveWikiHref(permalink: string): string {
  return `/wiki/${permalink}`;
}

/**
 * PageResolver for remark-wiki-link
 * Converts page names to permalinks following SCHEMA.md convention
 */
function createPageResolver() {
  return (name: string): string[] => [titleToPermalink(name)];
}

/**
 * WikiPage Component
 *
 * Renders markdown wiki content with:
 * - YAML frontmatter (title, tags, dates)
 * - Wikilinks [[page]] → navigable links
 * - GFM support (tables, footnotes, etc)
 *
 * @example
 * ```tsx
 * <WikiPage
 *   content={markdownContent}
 *   permalinks={['window', 'desktop-store']}
 *   onWikiLinkClick={(slug) => navigate({ to: '/wiki/$slug', params: { slug } })}
 * />
 * ```
 */
// ─── WikiLink component (module-level, no remount per render) ───────────────

interface WikiLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children?: ReactNode;
  onWikiLinkClick?: (slug: string) => void;
}

const WikiLink = ({ href, children, className: linkClassName, onWikiLinkClick }: WikiLinkProps) => {
  const isWikiLink = linkClassName?.includes('wiki-link');
  const permalink = href?.replace('/wiki/', '') ?? '';
  const isNew = linkClassName?.includes('wiki-link-new');

  if (isWikiLink && onWikiLinkClick) {
    return (
      <a
        href={href}
        className={linkClassName}
        onClick={e => {
          e.preventDefault();
          onWikiLinkClick(permalink);
        }}
        title={isNew ? `Create page: ${permalink}` : undefined}
      >
        {children}
      </a>
    );
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
};

// ─── Main component ─────────────────────────────────────────────────────────

export const WikiPage: FC<WikiPageProps> = ({
  content,
  permalinks = [],
  onWikiLinkClick,
  className,
}) => {
  const { meta, content: body } = parseWikiPage(content);

  return (
    <Paper className={className} p="md" withBorder>
      {/* Header with metadata */}
      <Box mb="md">
        <Title order={1} className={classes.title}>
          {meta.title}
        </Title>

        {/* Tags */}
        {meta.tags.length > 0 && (
          <Group gap="xs" mt="xs">
            {meta.tags.map(tag => (
              <Badge key={tag} variant="light" size="sm">
                {tag}
              </Badge>
            ))}
          </Group>
        )}

        {/* Type and dates */}
        <Group gap="md" mt="xs">
          <Badge color={TYPE_COLORS[meta.type]} variant="filled" size="sm">
            {meta.type}
          </Badge>
          <Text size="xs" c="dimmed">
            Created: {meta.created}
          </Text>
          {meta.updated !== meta.created && (
            <Text size="xs" c="dimmed">
              Updated: {meta.updated}
            </Text>
          )}
        </Group>

        {/* Sources */}
        {meta.sources && meta.sources.length > 0 && (
          <Text size="xs" c="dimmed" mt="xs">
            Sources: {meta.sources.join(', ')}
          </Text>
        )}
      </Box>

      {/* Markdown content */}
      <Box className={classes.content}>
        <Markdown
          remarkPlugins={[
            remarkGfm,
            remarkFrontmatter,
            [
              remarkWikiLink,
              {
                permalinks: Array.from(permalinks),
                pageResolver: createPageResolver(),
                hrefTemplate: resolveWikiHref,
                wikiLinkClassName: 'wiki-link',
                newClassName: 'wiki-link-new',
              },
            ],
          ]}
          components={{
            a: props => <WikiLink {...props} onWikiLinkClick={onWikiLinkClick} />,
            h1: ({ children }) => (
              <Title order={2} className={classes.h1}>
                {children}
              </Title>
            ),
            h2: ({ children }) => (
              <Title order={2} className={classes.h2}>
                {children}
              </Title>
            ),
            h3: ({ children }) => (
              <Title order={3} className={classes.h3}>
                {children}
              </Title>
            ),
            p: ({ children }) => <Text className={classes.paragraph}>{children}</Text>,
            ul: ({ children }) => <ul className={classes.list}>{children}</ul>,
            ol: ({ children }) => <ol className={classes.list}>{children}</ol>,
            li: ({ children }) => <li className={classes.listItem}>{children}</li>,
            blockquote: ({ children }) => (
              <Paper className={classes.blockquote} p="xs" bg="gray.0">
                {children}
              </Paper>
            ),
            code: ({ className, children, ...props }) => {
              const match = /language-(\w+)/.exec(className ?? '');
              const isInline = !match;
              return isInline ? (
                <code className={classes.inlineCode} {...props}>
                  {children}
                </code>
              ) : (
                <pre className={classes.codeBlock}>
                  <code className={className} {...props}>
                    {children}
                  </code>
                </pre>
              );
            },
            table: ({ children }) => (
              <div className={classes.tableWrapper}>
                <table className={classes.table}>{children}</table>
              </div>
            ),
          }}
        >
          {body}
        </Markdown>
      </Box>
    </Paper>
  );
};

export default WikiPage;
