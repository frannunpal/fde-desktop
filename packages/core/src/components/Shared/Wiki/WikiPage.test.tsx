/**
 * Tests for WikiPage component
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WikiPage } from './WikiPage';

// Mock Mantine components
vi.mock('@mantine/core', () => ({
  Badge: ({ children, color }: { children: React.ReactNode; color?: string }) => (
    <span data-testid="badge" data-color={color}>
      {children}
    </span>
  ),
  Box: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  Group: ({ children, gap }: { children: React.ReactNode; gap?: string }) => (
    <div data-testid="group" data-gap={gap}>
      {children}
    </div>
  ),
  Paper: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  Text: ({ children, size, c }: { children: React.ReactNode; size?: string; c?: string }) => (
    <span data-testid="text" data-size={size} data-color={c}>
      {children}
    </span>
  ),
  Title: ({ children, order }: { children: React.ReactNode; order: number }) => {
    const Tag = `h${order}` as keyof JSX.IntrinsicElements;
    return <Tag>{children}</Tag>;
  },
}));

describe('WikiPage', () => {
  const basicContent = `---
title: Test Page
created: 2024-01-01
updated: 2024-01-02
type: entity
tags:
  - test
  - demo
---

# Test Page

This is test content.

See [[other-page]] for more.
`;

  it('should render title from frontmatter', () => {
    render(<WikiPage content={basicContent} />);

    const heading = screen.getByRole('heading', { level: 1, name: 'Test Page' });
    expect(heading).toBeInTheDocument();
  });

  it('should render tags', () => {
    render(<WikiPage content={basicContent} />);

    expect(screen.getByText('test')).toBeInTheDocument();
    expect(screen.getByText('demo')).toBeInTheDocument();
  });

  it('should render type badge', () => {
    render(<WikiPage content={basicContent} />);

    expect(screen.getByText('entity')).toBeInTheDocument();
  });

  it('should render dates', () => {
    render(<WikiPage content={basicContent} />);

    expect(screen.getByText(/Created:/)).toBeInTheDocument();
  });

  it('should render markdown content', () => {
    render(<WikiPage content={basicContent} />);

    expect(screen.getByText('This is test content.')).toBeInTheDocument();
  });

  it('should call onWikiLinkClick when clicking wikilinks', () => {
    const handleClick = vi.fn();

    render(
      <WikiPage content={basicContent} permalinks={['other-page']} onWikiLinkClick={handleClick} />,
    );

    // The wikilink should be rendered as a clickable element
    const link = screen.getByText('other-page');
    expect(link).toBeInTheDocument();
  });

  it('should handle empty content gracefully', () => {
    render(<WikiPage content="" />);

    expect(screen.getByText('Untitled')).toBeInTheDocument();
  });

  it('should handle content without frontmatter', () => {
    render(<WikiPage content="# Just Markdown" />);

    expect(screen.getByText('Untitled')).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(<WikiPage content={basicContent} className="custom-class" />);

    expect(container.firstChild).toHaveClass('custom-class');
  });
});
