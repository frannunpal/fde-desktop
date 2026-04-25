/**
 * Tests for extractPermalinks utility
 */

import { describe, it, expect } from 'vitest';
import { extractPermalinks, titleToPermalink } from './extractPermalinks';

describe('extractPermalinks', () => {
  it('should extract simple wikilinks', () => {
    const content = [
      '- [[window-component]] — Window system',
      '- [[desktop-store]] — State management',
    ].join('\n');

    const result = extractPermalinks(content);

    expect(result.has('window-component')).toBe(true);
    expect(result.has('desktop-store')).toBe(true);
    expect(result.size).toBe(2);
  });

  it('should handle wikilinks with aliases (pipe)', () => {
    const content = '[[window|Window System]]';

    const result = extractPermalinks(content);

    expect(result.has('window')).toBe(true);
    expect(result.size).toBe(1);
  });

  it('should handle wikilinks with aliases (colon)', () => {
    const content = '[[desktop-store:State]]';

    const result = extractPermalinks(content);

    // The regex captures "desktop-store:State" but we check for the base
    // remark-wiki-link uses a different alias divider, so we extract the full match
    // The regex splits on | or : depending on the implementation
    expect(result.has('desktop-store')).toBe(true);
  });

  it('should handle multiple links on same line', () => {
    const content = 'See [[window]] and [[desktop]] for more.';

    const result = extractPermalinks(content);

    expect(result.has('window')).toBe(true);
    expect(result.has('desktop')).toBe(true);
  });

  it('should ignore empty brackets', () => {
    const content = '[[]] [[]]';

    const result = extractPermalinks(content);

    expect(result.size).toBe(0);
  });

  it('should handle links with spaces', () => {
    const content = '[[Window Component]]';

    const result = extractPermalinks(content);

    expect(result.has('Window Component')).toBe(true);
  });
});

describe('titleToPermalink', () => {
  it('should convert to lowercase', () => {
    expect(titleToPermalink('WindowComponent')).toBe('windowcomponent');
  });

  it('should replace spaces with dashes', () => {
    expect(titleToPermalink('Window Component')).toBe('window-component');
  });

  it('should replace multiple spaces with single dash', () => {
    expect(titleToPermalink('Window   Component')).toBe('window-component');
  });

  it('should remove special characters', () => {
    expect(titleToPermalink('Window! @Component#')).toBe('window-component');
  });

  it('should trim leading and trailing dashes', () => {
    expect(titleToPermalink('---Window---')).toBe('window');
  });

  it('should handle empty string', () => {
    expect(titleToPermalink('')).toBe('');
  });
});
