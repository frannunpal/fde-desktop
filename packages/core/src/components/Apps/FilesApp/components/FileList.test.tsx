// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderWithMantine as wrapper } from '../../../../test/Utils/renderWithMantine';
import FileList from './FileList';

const mockFsNodes = [
  {
    id: 'folder-documents',
    name: 'Documents',
    type: 'folder' as const,
    parentId: null,
    children: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-readme',
    name: 'readme.txt',
    type: 'file' as const,
    parentId: null,
    content: 'hello',
    mimeType: 'text/plain',
    url: 'readme.txt',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const defaultProps = {
  nodes: mockFsNodes,
  onNavigate: vi.fn(),
  onOpenFile: vi.fn(),
  onNodeContextMenu: vi.fn(),
  currentFolderId: null,
  lastCreatedNodeId: null,
};

describe('FileList — empty state', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows empty state with icon and message when nodes array is empty', () => {
    render(<FileList {...defaultProps} nodes={[]} />, { wrapper });

    // The empty state message
    expect(
      screen.getByText('You must add content to be able to see it in this folder'),
    ).toBeInTheDocument();

    // The folder icon SVG should be present
    const svg = document.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg!.getAttribute('width')).toBe('64');
  });

  it('does NOT show empty state when nodes are present', () => {
    render(<FileList {...defaultProps} />, { wrapper });

    expect(
      screen.queryByText('You must add content to be able to see it in this folder'),
    ).toBeNull();
  });

  it('renders file items when nodes are present', () => {
    render(<FileList {...defaultProps} />, { wrapper });

    expect(screen.getByLabelText('Open folder Documents')).toBeInTheDocument();
    expect(screen.getByLabelText('Open file readme.txt')).toBeInTheDocument();
  });

  it('applies itemPop class to newly created node', () => {
    const { container } = render(<FileList {...defaultProps} lastCreatedNodeId="file-readme" />, {
      wrapper,
    });

    // The newly created item should have the pop animation class
    const items = container.querySelectorAll('[class*="itemPop"]');
    expect(items.length).toBe(1);
  });

  it('does NOT apply itemPop class when lastCreatedNodeId is null', () => {
    const { container } = render(<FileList {...defaultProps} />, { wrapper });

    const items = container.querySelectorAll('[class*="itemPop"]');
    expect(items.length).toBe(0);
  });
});
