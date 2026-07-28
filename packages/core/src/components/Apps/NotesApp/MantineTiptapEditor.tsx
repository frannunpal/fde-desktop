import { type FC, useEffect, useRef } from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { Link } from '@mantine/tiptap';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { RichTextEditor } from '@mantine/tiptap';
import { useTranslation } from 'react-i18next';
import type { FileNode } from '../../../interfaces/FileNode';
import { useDesktopStore } from '../../../stores/desktopStore';
import { resolveFileUrl } from '../../../stores/desktopStore';
import { useNotesStore, setContentLoaded, getSnapshot } from './notesStore';
import { SaveButton } from '../../Shared/SaveButton';

const WELCOME_URL = 'Desktop/NotesAppWelcome.md';

export interface MantineTiptapEditorProps {
  windowId?: string;
  appId: string;
  contentData?: { fileId?: string; initialContent?: string; initialName?: string; url?: string };
  onIsDirtyChange: (isDirty: boolean) => void;
  onMarkdownReady: (getMarkdown: () => string, setContent: (content: string) => void) => void;
  onSave?: () => void;
  isDirty?: boolean;
}

const MantineTiptapEditor: FC<MantineTiptapEditorProps> = ({
  windowId,
  appId,
  contentData,
  onIsDirtyChange,
  onMarkdownReady,
  onSave,
  isDirty = false,
}) => {
  const { t } = useTranslation('notes');
  const fileId = contentData?.fileId ?? null;
  const lastNotifiedDirty = useRef<boolean | null>(null);

  const fsNodes = useDesktopStore(state => state.fsNodes);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: false,
        underline: false,
      }),
      Markdown,
      Link.configure({ openOnClick: false }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight,
      Color,
      TextStyle,
    ],
    content: contentData?.initialContent ?? '',
    contentType: 'markdown',
    shouldRerenderOnTransaction: true,
    autofocus: true,
    onUpdate: ({ editor }) => {
      const current = editor.getMarkdown();
      // Get snapshot from store to compare
      const snapshot = windowId ? getSnapshot(windowId) : null;
      const dirty = current !== (snapshot ?? '');
      // Only notify if dirty state changed
      if (lastNotifiedDirty.current !== dirty) {
        lastNotifiedDirty.current = dirty;
        onIsDirtyChange(dirty);
      }
    },
  });

  const contentLoaded = useNotesStore(s => s.states[windowId ?? '']?.contentLoaded ?? false);

  // Load content from file if fileId is provided
  useEffect(() => {
    if (!fileId || !editor || contentLoaded) return;
    const node = fsNodes.find(n => n.id === fileId);
    if (!node || node.type !== 'file') return;
    const fileNode = node as FileNode;
    if (fileNode.content) {
      editor.commands.setContent(fileNode.content, { emitUpdate: false, contentType: 'markdown' });
      if (windowId) setContentLoaded(windowId, true);
    }
  }, [fileId, editor, appId, fsNodes, contentLoaded, windowId]);

  // Initial content load
  useEffect(() => {
    if (!editor || !windowId || contentLoaded) return;

    let cancelled = false;
    const abortController = new AbortController();

    const loadContent = async () => {
      try {
        if (contentData?.initialContent) {
          if (!cancelled) {
            editor.commands.setContent(contentData.initialContent, {
              emitUpdate: false,
              contentType: 'markdown',
            });
            setContentLoaded(windowId, true);
          }
          return;
        }

        if (contentData?.url) {
          const content = await resolveFileUrl(contentData.url, abortController.signal);
          if (!cancelled && content) {
            editor.commands.setContent(content, { emitUpdate: false, contentType: 'markdown' });
            setContentLoaded(windowId, true);
          }
          return;
        }

        if (contentData?.fileId) {
          return;
        }

        const base = import.meta.env.BASE_URL as string;
        const response = await fetch(`${base}${WELCOME_URL}`, { signal: abortController.signal });
        if (!cancelled && response.ok) {
          const content = await response.text();
          editor.commands.setContent(content, { emitUpdate: false, contentType: 'markdown' });
          setContentLoaded(windowId, true);
        }
      } catch (error) {
        if (!cancelled && error instanceof Error && error.name !== 'AbortError') {
          console.warn('Failed to load content:', error);
        }
      }
    };

    loadContent();

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [editor, contentData, windowId, contentLoaded]);

  // Expose getMarkdown and setContent to parent
  useEffect(() => {
    const getMarkdown = () => editor?.getMarkdown() ?? '';
    const setContent = (content: string) =>
      editor?.commands.setContent(content, { emitUpdate: false, contentType: 'markdown' });
    onMarkdownReady(getMarkdown, setContent);
  }, [editor, onMarkdownReady]);

  // Build labels from i18n
  const labels = {
    boldControlLabel: t('toolbar.bold'),
    italicControlLabel: t('toolbar.italic'),
    underlineControlLabel: t('toolbar.underline', 'Underline'),
    strikeControlLabel: t('toolbar.strikethrough'),
    clearFormattingControlLabel: t('toolbar.clearFormatting', 'Clear formatting'),
    codeControlLabel: t('toolbar.inlineCode'),
    codeBlockControlLabel: t('toolbar.codeBlock'),
    h1ControlLabel: t('toolbar.heading1'),
    h2ControlLabel: t('toolbar.heading2'),
    h3ControlLabel: t('toolbar.heading3', 'Heading 3'),
    h4ControlLabel: t('toolbar.heading4', 'Heading 4'),
    bulletListControlLabel: t('toolbar.bulletList'),
    orderedListControlLabel: t('toolbar.orderedList'),
    blockquoteControlLabel: t('toolbar.blockquote'),
    hrControlLabel: t('toolbar.horizontalRule'),
    linkControlLabel: t('toolbar.link', 'Link'),
    unlinkControlLabel: t('toolbar.unlink', 'Remove link'),
    alignLeftControlLabel: t('toolbar.alignLeft', 'Align left'),
    alignCenterControlLabel: t('toolbar.alignCenter', 'Align center'),
    alignRightControlLabel: t('toolbar.alignRight', 'Align right'),
    alignJustifyControlLabel: t('toolbar.alignJustify', 'Justify'),
    highlightControlLabel: t('toolbar.highlight', 'Highlight'),
    colorPickerControlLabel: t('toolbar.textColor', 'Text color'),
    undoControlLabel: t('common:actions.undo'),
    redoControlLabel: t('common:actions.redo'),
    linkEditorInputLabel: t('linkEditor.url', 'Enter URL'),
    linkEditorInputPlaceholder: 'https://example.com/',
    linkEditorSave: t('common:actions.save', 'Save'),
    linkEditorExternalLink: t('linkEditor.openExternal', 'Open in new tab'),
    linkEditorInternalLink: t('linkEditor.openInternal', 'Open in same tab'),
    colorPickerCancel: t('colorPicker.cancel', 'Cancel'),
    colorPickerClear: t('colorPicker.clear', 'Clear color'),
    colorPickerColorPicker: t('colorPicker.picker', 'Color picker'),
    colorPickerPalette: t('colorPicker.palette', 'Palette'),
    colorPickerSave: t('common:actions.save', 'Save'),
    colorPickerColorLabel: (color: string) => t('colorPicker.color', `Set text color ${color}`),
    subscriptControlLabel: t('toolbar.subscript', 'Subscript'),
    superscriptControlLabel: t('toolbar.superscript', 'Superscript'),
  };

  // Color palette for text color (Mantine default colors)
  const colorPalette = [
    '#25262b',
    '#868e96',
    '#fa5252',
    '#e64980',
    '#be4bdb',
    '#7950f2',
    '#4c6ef5',
    '#228be6',
    '#15aabf',
    '#12b886',
    '#40c057',
    '#82c91e',
    '#fab005',
    '#fd7e14',
  ];

  return (
    <RichTextEditor editor={editor} labels={labels}>
      <RichTextEditor.Toolbar sticky stickyOffset={0}>
        {onSave && <SaveButton isDirty={isDirty} onSave={onSave} size="md" />}

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.Bold />
          <RichTextEditor.Italic />
          <RichTextEditor.Underline />
          <RichTextEditor.Strikethrough />
          <RichTextEditor.ClearFormatting />
          <RichTextEditor.Highlight />
          <RichTextEditor.Code />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.H1 />
          <RichTextEditor.H2 />
          <RichTextEditor.H3 />
          <RichTextEditor.H4 />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.Blockquote />
          <RichTextEditor.Hr />
          <RichTextEditor.BulletList />
          <RichTextEditor.OrderedList />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.Link />
          <RichTextEditor.Unlink />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.AlignLeft />
          <RichTextEditor.AlignCenter />
          <RichTextEditor.AlignJustify />
          <RichTextEditor.AlignRight />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.ColorPicker colors={colorPalette} />
          <RichTextEditor.UnsetColor />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.CodeBlock />
        </RichTextEditor.ControlsGroup>

        <RichTextEditor.ControlsGroup>
          <RichTextEditor.Undo />
          <RichTextEditor.Redo />
        </RichTextEditor.ControlsGroup>
      </RichTextEditor.Toolbar>

      <RichTextEditor.Content />
    </RichTextEditor>
  );
};

export default MantineTiptapEditor;
