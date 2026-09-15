// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '../../../../test/Utils/renderWithMantine';
import type { FSNode } from '../../../../types/FileSystemTypes';

// The real hook resolves icons through a dynamic import (async, null on the
// first render). Mock it so grid/list icon assertions are synchronous.
vi.mock('../../../../hooks/useDynamicIcon', () => ({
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

import FileList from './FileList';

const nodes: FSNode[] = [
  {
    id: 'folder-photos',
    name: 'Photos',
    type: 'folder',
    parentId: null,
    children: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-image',
    name: 'wallpaper.jpg',
    type: 'file',
    parentId: null,
    content: '',
    mimeType: 'image/jpeg',
    url: 'Photos/wallpaper.jpg',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-doc',
    name: 'readme.txt',
    type: 'file',
    parentId: null,
    content: 'hello',
    mimeType: 'text/plain',
    url: 'readme.txt',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const defaultProps = {
  nodes,
  onNavigate: vi.fn(),
  onOpenFile: vi.fn(),
  onNodeContextMenu: vi.fn(),
  currentFolderId: null,
  lastCreatedNodeId: null,
};

describe('FileList — grid view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders an image thumbnail for image files', () => {
    render(<FileList {...defaultProps} viewMode="grid" />, { wrapper });

    const card = screen.getByLabelText('Open file wallpaper.jpg');
    const thumbnail = card.querySelector('[data-testid="files-thumbnail-file-image"]');
    expect(thumbnail).not.toBeNull();

    const img = thumbnail!.querySelector('img');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toContain('wallpaper.jpg');
  });

  it('falls back to a type icon for folders and non-image files', () => {
    render(<FileList {...defaultProps} viewMode="grid" />, { wrapper });

    const folderCard = screen.getByLabelText('Open folder Photos');
    expect(folderCard.querySelector('img')).toBeNull();
    expect(folderCard.querySelector('svg')?.getAttribute('data-testid')).toBe('icon-VscFolder');

    const docCard = screen.getByLabelText('Open file readme.txt');
    expect(docCard.querySelector('img')).toBeNull();
    expect(docCard.querySelector('svg')?.getAttribute('data-testid')).toBe('icon-VscFile');
  });

  it('renders no thumbnails in list mode (default)', () => {
    render(<FileList {...defaultProps} />, { wrapper });

    expect(screen.queryByTestId('files-thumbnail-file-image')).toBeNull();

    const card = screen.getByLabelText('Open file wallpaper.jpg');
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('svg')?.getAttribute('data-testid')).toBe('icon-VscFileMedia');
  });

  it('keeps double-click navigation and the context menu in grid mode', () => {
    render(<FileList {...defaultProps} viewMode="grid" />, { wrapper });

    fireEvent.doubleClick(screen.getByLabelText('Open folder Photos'));
    expect(defaultProps.onNavigate).toHaveBeenCalledWith('folder-photos');

    fireEvent.contextMenu(screen.getByLabelText('Open file readme.txt'));
    expect(defaultProps.onNodeContextMenu).toHaveBeenCalledWith(expect.anything(), 'file-doc');
  });

  it('keeps the newly-created pop animation in grid mode', () => {
    const { container } = render(
      <FileList {...defaultProps} viewMode="grid" lastCreatedNodeId="file-image" />,
      { wrapper },
    );

    expect(container.querySelectorAll('[class*="cardPop"]').length).toBe(1);
  });
});
