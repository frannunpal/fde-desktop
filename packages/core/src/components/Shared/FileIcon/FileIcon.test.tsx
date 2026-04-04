// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { createElement } from 'react';

vi.mock('../../../hooks/useDynamicIcon', () => ({
  useVscIcon: (name: string) => {
    const MockIcon = ({ size, color }: { size?: number; color?: string }) =>
      createElement('svg', {
        'data-testid': `icon-${name}`,
        width: size ?? 20,
        height: size ?? 20,
        color,
        'aria-hidden': 'true',
      });
    MockIcon.displayName = name;
    return MockIcon;
  },
}));

import FileIcon from './FileIcon';

describe('FileIcon', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render folder icon', () => {
    const { container } = render(<FileIcon type="folder" name="My Folder" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFolder');
  });

  it('should render file icon with default VscFile', () => {
    const { container } = render(<FileIcon type="file" name="document.txt" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFile');
  });

  it('should render icon based on extension .md', () => {
    const { container } = render(<FileIcon type="file" name="README.md" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscMarkdown');
  });

  it('should render icon based on extension .pdf', () => {
    const { container } = render(<FileIcon type="file" name="document.pdf" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFilePdf');
  });

  it('should render custom icon from folderNode.iconName', () => {
    const folderNode = {
      id: '1',
      name: 'Custom',
      type: 'folder' as const,
      iconName: 'VscFolderOpened',
      children: [],
      parentId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const { container } = render(<FileIcon type="folder" name="Custom" folderNode={folderNode} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFolderOpened');
  });

  it('should apply size prop', () => {
    const { container } = render(<FileIcon type="folder" name="Folder" size={32} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('32');
    expect(svg?.getAttribute('height')).toBe('32');
  });

  it('should apply iconColor from folderNode', () => {
    const folderNode = {
      id: '1',
      name: 'Colored',
      type: 'folder' as const,
      iconColor: '#ff0000',
      children: [],
      parentId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const { container } = render(
      <FileIcon type="folder" name="Colored" folderNode={folderNode} size={24} />,
    );
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('color')).toBe('#ff0000');
  });

  it('should handle empty name for file', () => {
    const { container } = render(<FileIcon type="file" name="" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFile');
  });

  it('should render media icon for image extensions', () => {
    const { container } = render(<FileIcon type="file" name="photo.jpg" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFileMedia');
  });

  it('should render code icon for code extensions', () => {
    const { container } = render(<FileIcon type="file" name="app.ts" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('data-testid')).toBe('icon-VscFileCode');
  });
});
