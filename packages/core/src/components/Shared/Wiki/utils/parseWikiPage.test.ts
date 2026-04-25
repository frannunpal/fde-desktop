/**
 * Tests for parseWikiPage utility
 */

import { describe, it, expect } from 'vitest';
import { parseWikiPage, extractWikiMeta } from './parseWikiPage';

describe('parseWikiPage', () => {
  it('should parse frontmatter correctly', () => {
    const content = `---
title: Window Component
created: 2024-01-15
updated: 2024-01-20
type: entity
tags:
  - window
  - ui
sources:
  - raw/articles/window.md
---

# Window Component

This is the window component documentation.`;

    const result = parseWikiPage(content, 'window-component.md');

    expect(result.meta.title).toBe('Window Component');
    // gray-matter parses dates as Date objects, convert to string
    const created =
      typeof result.meta.created === 'string'
        ? result.meta.created
        : result.meta.created.split('T')[0];
    const updated =
      typeof result.meta.updated === 'string'
        ? result.meta.updated
        : result.meta.updated.split('T')[0];
    expect(created).toContain('2024-01-15');
    expect(updated).toContain('2024-01-20');
    expect(result.meta.type).toBe('entity');
    expect(result.meta.tags).toEqual(['window', 'ui']);
    expect(result.meta.sources).toEqual(['raw/articles/window.md']);
    expect(result.slug).toBe('window-component');
  });

  it('should strip frontmatter from content', () => {
    const content = `---
title: Test
---

# Heading`;

    const result = parseWikiPage(content);

    expect(result.content).not.toContain('---');
    expect(result.content).toContain('# Heading');
  });

  it('should handle missing frontmatter', () => {
    const content = '# Just markdown';

    const result = parseWikiPage(content);

    expect(result.meta.title).toBe('Untitled');
    expect(result.meta.type).toBe('concept');
    expect(result.meta.tags).toEqual([]);
    expect(result.content).toBe('# Just markdown');
  });

  it('should generate slug from title if no filename', () => {
    const content = `---
title: My Cool Component
---

Content`;

    const result = parseWikiPage(content);

    expect(result.slug).toBe('my-cool-component');
  });

  it('should preserve raw content', () => {
    const content = `---
title: Test
---

Body`;

    const result = parseWikiPage(content);

    expect(result.raw).toBe(content);
  });
});

describe('extractWikiMeta', () => {
  it('should extract metadata without full parsing', () => {
    const content = `---
title: Extracted
type: concept
created: 2024-01-01
---

Body`;

    const meta = extractWikiMeta(content);

    expect(meta.title).toBe('Extracted');
    expect(meta.type).toBe('concept');
    // gray-matter parses dates as Date objects
    expect(meta.created).toBeTruthy();
  });

  it('should return partial object for no frontmatter with defaults', () => {
    const content = 'No frontmatter here';

    const meta = extractWikiMeta(content);

    // extractWikiMeta returns defaults for missing fields
    expect(meta.title).toBeUndefined();
    expect(meta.type).toBeUndefined();
    // created/updated are added by dateToString defaults
    expect(meta.created).toBeDefined();
    expect(meta.updated).toBeDefined();
  });
});
