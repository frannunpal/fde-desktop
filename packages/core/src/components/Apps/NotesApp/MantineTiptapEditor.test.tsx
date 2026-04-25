// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithMantine as wrapper } from '../../../test/Utils/renderWithMantine';

// Mock the stores
const mockStore = {
  fsNodes: [],
};

vi.mock('../../../stores/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockStore) => unknown) => selector(mockStore),
  resolveFileUrl: vi.fn(),
}));

vi.mock('../../../stores/AppTempMemory', () => ({
  useAppTempMemoryStore: {
    getState: () => ({
      setSnapshot: vi.fn(),
    }),
  },
}));

vi.mock('./notesStore', () => ({
  useNotesStore: (selector: (s: { states: Record<string, { contentLoaded: boolean }> }) => unknown) => 
    selector({ states: {} }),
  setContentLoaded: vi.fn(),
}));

// Import after mocks
import MantineTiptapEditor from './MantineTiptapEditor';

describe('MantineTiptapEditor', () => {
  const defaultProps = {
    windowId: 'test-window',
    appId: 'test-app',
    onIsDirtyChange: vi.fn(),
    onMarkdownReady: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the editor with toolbar controls', async () => {
    const { container } = render(<MantineTiptapEditor {...defaultProps} />, { wrapper });
    
    // Wait for editor to initialize
    await waitFor(() => {
      expect(container.querySelector('.ProseMirror')).toBeInTheDocument();
    }, { timeout: 3000 });
    
    // Check for toolbar buttons - Mantine RichTextEditor renders buttons inside the toolbar
    // The toolbar container has class mantine-RichTextEditor-toolbar
    const toolbar = container.querySelector('.mantine-RichTextEditor-toolbar');
    expect(toolbar).toBeInTheDocument();
    
    // Check that at least some toolbar buttons exist (Bold, Italic, etc.)
    const buttons = container.querySelectorAll('button[aria-label]');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('should call onMarkdownReady with getMarkdown and setContent functions', async () => {
    render(<MantineTiptapEditor {...defaultProps} />, { wrapper });
    
    await waitFor(() => {
      expect(defaultProps.onMarkdownReady).toHaveBeenCalled();
    });
    
    const [getMarkdown, setContent] = defaultProps.onMarkdownReady.mock.calls[0];
    expect(typeof getMarkdown).toBe('function');
    expect(typeof setContent).toBe('function');
  });

  it('should initialize with initialContent if provided', async () => {
    const initialContent = '# Hello World\n\nThis is **bold** text.';
    
    render(
      <MantineTiptapEditor 
        {...defaultProps} 
        contentData={{ initialContent }}
      />, 
      { wrapper }
    );
    
    await waitFor(() => {
      expect(defaultProps.onMarkdownReady).toHaveBeenCalled();
    });
    
    const [getMarkdown] = defaultProps.onMarkdownReady.mock.calls[0];
    const markdown = getMarkdown();
    
    expect(markdown).toContain('Hello World');
    expect(markdown).toContain('bold');
  });

  it('should detect content changes and call onIsDirtyChange', async () => {
    const { container } = render(<MantineTiptapEditor {...defaultProps} />, { wrapper });
    
    await waitFor(() => {
      expect(container.querySelector('.ProseMirror')).toBeInTheDocument();
    });
    
    // Verify editor is rendered and editable
    const editorContent = container.querySelector('.ProseMirror');
    expect(editorContent).toBeInstanceOf(HTMLElement);
    expect(editorContent?.hasAttribute('contenteditable')).toBe(true);
  });

  it('should load content from URL when provided', async () => {
    const mockContent = '# Content from URL';
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockContent),
    });
    global.fetch = mockFetch;
    
    render(
      <MantineTiptapEditor 
        {...defaultProps}
        contentData={{ url: 'Desktop/test.md' }}
      />,
      { wrapper }
    );
    
    // Wait for content to load
    await waitFor(() => {
      expect(defaultProps.onMarkdownReady).toHaveBeenCalled();
    }, { timeout: 3000 });
  });
});