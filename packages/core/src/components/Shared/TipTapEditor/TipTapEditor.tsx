/**
 * TipTapEditor — Reusable rich markdown editor
 *
 * Clean interface wrapper around Mantine's RichTextEditor + TipTap.
 * Ideal for editing markdown content in any app context.
 */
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

export interface TipTapEditorProps {
  /** Initial markdown content */
  initialContent?: string;
  /** Called when content changes (debounced internally) */
  onChange?: (content: string) => void;
  /** Optional unique id for the editor instance */
  editorId?: string;
  /** Show save button */
  showSave?: boolean;
  /** Called when save is requested */
  onSave?: () => void;
  /** Whether the content is dirty (styling hint for save button) */
  isDirty?: boolean;
}

const TipTapEditor: FC<TipTapEditorProps> = ({
  initialContent = '',
  onChange,
  showSave: _showSave = false,
  onSave: _onSave,
  isDirty: _isDirty = false,
}) => {
  const { t } = useTranslation();
  const lastNotifiedContent = useRef<string | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Markdown,
      Link.configure({ openOnClick: false }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight,
      Color,
      TextStyle,
    ],
    content: initialContent,
    contentType: 'markdown',
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: ed }) => {
      const current = ed.getMarkdown();
      if (lastNotifiedContent.current !== current && onChange) {
        lastNotifiedContent.current = current;
        onChange(current);
      }
    },
  });

  // Update content if initialContent changes externally
  useEffect(() => {
    if (editor && initialContent && !editor.isDestroyed) {
      const current = editor.getMarkdown();
      if (current !== initialContent) {
        editor.commands.setContent(initialContent, {
          emitUpdate: false,
          contentType: 'markdown',
        });
      }
    }
  }, [editor, initialContent]);

  // Cleanup editor on unmount
  useEffect(() => {
    return () => {
      editor?.destroy();
    };
  }, [editor]);

  const labels = {
    boldControlLabel: t('notes:toolbar.bold', 'Bold'),
    italicControlLabel: t('notes:toolbar.italic', 'Italic'),
    underlineControlLabel: t('common:underline', 'Underline'),
    strikeControlLabel: t('notes:toolbar.strikethrough', 'Strikethrough'),
    clearFormattingControlLabel: t('notes:toolbar.clearFormatting', 'Clear formatting'),
    codeControlLabel: t('notes:toolbar.inlineCode', 'Inline code'),
    codeBlockControlLabel: t('notes:toolbar.codeBlock', 'Code block'),
    h1ControlLabel: t('notes:toolbar.heading1', 'Heading 1'),
    h2ControlLabel: t('notes:toolbar.heading2', 'Heading 2'),
    h3ControlLabel: t('notes:toolbar.heading3', 'Heading 3'),
    h4ControlLabel: t('notes:toolbar.heading4', 'Heading 4'),
    bulletListControlLabel: t('notes:toolbar.bulletList', 'Bullet list'),
    orderedListControlLabel: t('notes:toolbar.orderedList', 'Ordered list'),
    blockquoteControlLabel: t('notes:toolbar.blockquote', 'Blockquote'),
    hrControlLabel: t('notes:toolbar.horizontalRule', 'Horizontal rule'),
    linkControlLabel: t('notes:toolbar.link', 'Link'),
    unlinkControlLabel: t('notes:toolbar.unlink', 'Remove link'),
    alignLeftControlLabel: t('notes:toolbar.alignLeft', 'Align left'),
    alignCenterControlLabel: t('notes:toolbar.alignCenter', 'Align center'),
    alignRightControlLabel: t('notes:toolbar.alignRight', 'Align right'),
    alignJustifyControlLabel: t('notes:toolbar.alignJustify', 'Justify'),
    highlightControlLabel: t('notes:toolbar.highlight', 'Highlight'),
    colorPickerControlLabel: t('notes:toolbar.textColor', 'Text color'),
    undoControlLabel: t('common:actions.undo', 'Undo'),
    redoControlLabel: t('common:actions.redo', 'Redo'),
    linkEditorInputLabel: t('notes:linkEditor.url', 'Enter URL'),
    linkEditorInputPlaceholder: 'https://example.com/',
    linkEditorSave: t('common:actions.save', 'Save'),
    linkEditorExternalLink: t('notes:linkEditor.openExternal', 'Open in new tab'),
    linkEditorInternalLink: t('notes:linkEditor.openInternal', 'Open in same tab'),
    colorPickerCancel: t('colorPicker.cancel', 'Cancel'),
    colorPickerClear: t('colorPicker.clear', 'Clear color'),
    colorPickerColorPicker: t('colorPicker.picker', 'Color picker'),
    colorPickerPalette: t('colorPicker.palette', 'Palette'),
    colorPickerSave: t('common:actions.save', 'Save'),
    colorPickerColorLabel: (color: string) => t('colorPicker.color', `Set text color ${color}`),
    subscriptControlLabel: t('notes:toolbar.subscript', 'Subscript'),
    superscriptControlLabel: t('notes:toolbar.superscript', 'Superscript'),
  };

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

export default TipTapEditor;
