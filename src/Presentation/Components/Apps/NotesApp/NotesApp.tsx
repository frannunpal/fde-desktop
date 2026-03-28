import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { Extension } from '@tiptap/core';
import { useTranslation } from 'react-i18next';
import VscIcon from '@presentation/Components/Shared/VscIcon/VscIcon';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import {
  FilePickerModal,
  FileSaveModal,
  type FileSaveResult,
} from '@presentation/Components/Shared/FilePickerApp/FilePickerApp';
import { useDesktopStore, resolveFileUrl } from '@presentation/Store/desktopStore';
import { useAppTempMemoryStore } from '@presentation/Store/AppTempMemory';
import { TEXT_MIME_TYPES } from '@/Shared/Utils/getAppIdForMime';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import classes from './NotesApp.module.css';
import { useCloseInterceptor } from '@presentation/Hooks/useCloseInterceptor';
import { useNotesStore } from './notesStore';

const ACCEPTED_MD_TYPES = [...TEXT_MIME_TYPES];

const ClearMarksOnEnter = Extension.create({
  name: 'clearMarksOnEnter',
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { state, dispatch } = editor.view;
        const { selection, schema } = state;
        const { $from, empty } = selection;
        if (!empty || $from.parent.type !== schema.nodes.paragraph) return false;
        const tr = state.tr.split($from.pos).setStoredMarks([]);
        dispatch(tr);
        return true;
      },
    };
  },
});

export interface NotesAppActions {
  new: () => void;
  save: () => void;
  saveAs: () => void;
}

const WELCOME_URL = 'Desktop/NotesAppWelcome.md';

const NotesApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const { t } = useTranslation('notes');
  const win = window;
  const windowId = win?.id;
  const appId = windowId ? `notesApp-${windowId}` : 'notesApp';
  const contentData = win?.contentData as
    | { fileId?: string; initialContent?: string; initialName?: string; url?: string }
    | undefined;

  const [fileName, setFileName] = useState<string>(contentData?.initialName ?? t('untitled'));
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const pendingSaveMode = useRef<'save' | 'saveAs'>('save');
  const [fileId, setFileId] = useState<string | null>(contentData?.fileId ?? null);
  const contentSnapshotRef = useRef<string | null>(contentData?.initialContent ?? '');
  const [isDirty, setIsDirty] = useState(false);

  const contentLoaded = useNotesStore(s => s.states[windowId ?? '']?.contentLoaded ?? false);
  const setContentLoaded = useNotesStore(s => s.setContentLoaded);

  useEffect(() => {
    if (!windowId) return;
    useNotesStore.getState().reset(windowId);
  }, [windowId]);

  useEffect(() => {
    if (!windowId) return;
    useNotesStore.getState().setIsDirty(windowId, isDirty);
  }, [windowId, isDirty]);

  const createFile = useDesktopStore(state => state.createFile);
  const updateFile = useDesktopStore(state => state.updateFile);
  const fsNodes = useDesktopStore(state => state.fsNodes);

  const editor = useEditor({
    extensions: [StarterKit, Markdown, ClearMarksOnEnter],
    content: contentData?.initialContent ?? '',
    contentType: 'markdown',
    shouldRerenderOnTransaction: false,
    onCreate: () => {
      const initial = editor?.getMarkdown() ?? '';
      contentSnapshotRef.current = initial;
      if (appId) {
        useAppTempMemoryStore.getState().setSnapshot(appId, initial);
      }
    },
    onUpdate: () => {
      const current = editor?.getMarkdown() ?? '';
      const dirty = current !== (contentSnapshotRef.current ?? '');
      setIsDirty(dirty);
      if (!dirty && appId) {
        useAppTempMemoryStore.getState().setSnapshot(appId, current);
      }
    },
  });

  useEffect(() => {
    if (!fileId || !editor || contentLoaded) return;
    const node = fsNodes.find(n => n.id === fileId);
    if (!node || node.type !== 'file') return;
    const fileNode = node as FileNode;
    if (fileNode.content && fileNode.content !== (contentSnapshotRef.current ?? '')) {
      contentSnapshotRef.current = fileNode.content;
      if (appId) {
        useAppTempMemoryStore.getState().setSnapshot(appId, fileNode.content);
      }
      editor.commands.setContent(fileNode.content, { emitUpdate: false, contentType: 'markdown' });
      setContentLoaded(windowId!, true);
    }
  }, [fileId, editor, appId, fsNodes, contentLoaded, windowId, setContentLoaded]);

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
  }, [editor, contentData, windowId, contentLoaded, setContentLoaded]);

  const getMarkdown = useCallback((): string => {
    if (!editor) return '';
    return editor.getMarkdown();
  }, [editor]);

  const handleNew = useCallback(() => {
    editor?.commands.setContent('', { emitUpdate: false, contentType: 'markdown' });
    setFileId(null);
    setFileName('untitled.md');
    contentSnapshotRef.current = '';
    setIsDirty(false);
    if (windowId) {
      setContentLoaded(windowId, true);
    }
  }, [editor, windowId, setContentLoaded]);

  const handleSave = useCallback(() => {
    if (!editor) return;
    if (fileId) {
      updateFile(fileId, getMarkdown());
      contentSnapshotRef.current = getMarkdown();
      setIsDirty(false);
    } else {
      pendingSaveMode.current = 'save';
      setSaveModalOpen(true);
    }
  }, [editor, getMarkdown, updateFile, fileId]);

  const handleSaveAs = useCallback(() => {
    if (!editor) return;
    pendingSaveMode.current = 'saveAs';
    setSaveModalOpen(true);
  }, [editor]);

  const handleSaveConfirm = useCallback(
    async ({ parentId, name }: FileSaveResult) => {
      if (!editor) return;
      const content = getMarkdown();
      if (pendingSaveMode.current === 'saveAs' || !fileId) {
        const file = await createFile(name, content, parentId);
        setFileId(file.id);
        setFileName(file.name);
      } else {
        await updateFile(fileId, content);
      }
      contentSnapshotRef.current = content;
      setIsDirty(false);
      setSaveModalOpen(false);
    },
    [editor, getMarkdown, createFile, updateFile, fileId],
  );

  const [pickerOpen, setPickerOpen] = useState(false);

  const handleFileSelected = useCallback(
    (node: FileNode) => {
      setFileId(node.id);
      setFileName(node.name);
      contentSnapshotRef.current = node.content ?? '';
      setIsDirty(false);
      setPickerOpen(false);
      const url = node.url;
      if (url) {
        resolveFileUrl(url).then(md => {
          if (md) {
            editor?.commands.setContent(md, { emitUpdate: false, contentType: 'markdown' });
            if (windowId) setContentLoaded(windowId, true);
          }
        });
      } else if (node.content) {
        editor?.commands.setContent(node.content, { emitUpdate: false, contentType: 'markdown' });
        if (windowId) setContentLoaded(windowId, true);
      }
    },
    [editor, windowId, setContentLoaded],
  );

  const setPickerOpenCallback = useCallback(() => setPickerOpen(true), []);

  useEffect(() => {
    const actions: NotesAppActions = { new: handleNew, save: handleSave, saveAs: handleSaveAs };
    notifyReady?.({
      ...(win?.contentData ?? {}),
      actions,
      setPickerOpen: setPickerOpenCallback,
      isDirty,
    });
  }, [handleNew, handleSave, handleSaveAs, win, notifyReady, setPickerOpenCallback, isDirty]);

  const isDirtyGetter = useCallback(() => {
    const current = editor?.getMarkdown() ?? '';
    return current !== (contentSnapshotRef.current ?? '');
  }, [editor]);

  useCloseInterceptor({
    isDirtyGetter,
    windowId,
    onDiscard: () => {
      if (!editor) return;
      const snapshot = contentSnapshotRef.current ?? '';
      editor.commands.setContent(snapshot, { emitUpdate: false, contentType: 'markdown' });
      setIsDirty(false);
    },
    onSave: handleSave,
  });

  const editorState = useEditorState({
    editor,
    selector: ctx => ({
      canUndo: ctx.editor?.can().undo() ?? false,
      canRedo: ctx.editor?.can().redo() ?? false,
      isBold: ctx.editor?.isActive('bold') ?? false,
      isItalic: ctx.editor?.isActive('italic') ?? false,
      isStrike: ctx.editor?.isActive('strike') ?? false,
      isCode: ctx.editor?.isActive('code') ?? false,
      isH1: ctx.editor?.isActive('heading', { level: 1 }) ?? false,
      isH2: ctx.editor?.isActive('heading', { level: 2 }) ?? false,
      isBulletList: ctx.editor?.isActive('bulletList') ?? false,
      isOrderedList: ctx.editor?.isActive('orderedList') ?? false,
      isBlockquote: ctx.editor?.isActive('blockquote') ?? false,
      isCodeBlock: ctx.editor?.isActive('codeBlock') ?? false,
    }),
  });

  return (
    <div className={classes.container} data-windowid={win?.id}>
      <div className={classes.toolbar} role="toolbar" aria-label={t('toolbar.formatting')}>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isBold ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          disabled={!editor?.can().chain().focus().toggleBold().run()}
          title={t('toolbar.bold')}
          aria-label={t('toolbar.bold')}
        >
          <VscIcon name="VscBold" />
        </button>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isItalic ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          disabled={!editor?.can().chain().focus().toggleItalic().run()}
          title={t('toolbar.italic')}
          aria-label={t('toolbar.italic')}
        >
          <VscIcon name="VscItalic" />
        </button>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isStrike ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
          disabled={!editor?.can().chain().focus().toggleStrike().run()}
          title={t('toolbar.strikethrough')}
          aria-label={t('toolbar.strikethrough')}
        >
          <s>S</s>
        </button>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isCode ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleCode().run()}
          disabled={!editor?.can().chain().focus().toggleCode().run()}
          title={t('toolbar.inlineCode')}
          aria-label={t('toolbar.inlineCode')}
        >
          <VscIcon name="VscCode" />
        </button>
        <span className={classes.separator} />
        <button
          className={`${classes.toolbarBtn} ${editorState?.isH1 ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
          title={t('toolbar.heading1')}
          aria-label={t('toolbar.heading1')}
        >
          <strong>H1</strong>
        </button>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isH2 ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          title={t('toolbar.heading2')}
          aria-label={t('toolbar.heading2')}
        >
          <strong>H2</strong>
        </button>
        <span className={classes.separator} />
        <button
          className={`${classes.toolbarBtn} ${editorState?.isBulletList ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          title={t('toolbar.bulletList')}
          aria-label={t('toolbar.bulletList')}
        >
          <VscIcon name="VscListUnordered" />
        </button>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isOrderedList ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          title={t('toolbar.orderedList')}
          aria-label={t('toolbar.orderedList')}
        >
          <VscIcon name="VscListOrdered" />
        </button>
        <span className={classes.separator} />
        <button
          className={`${classes.toolbarBtn} ${editorState?.isBlockquote ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          title={t('toolbar.blockquote')}
          aria-label={t('toolbar.blockquote')}
        >
          <VscIcon name="VscQuote" />
        </button>
        <button
          className={`${classes.toolbarBtn} ${editorState?.isCodeBlock ? classes.active : ''}`}
          onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          title={t('toolbar.codeBlock')}
          aria-label={t('toolbar.codeBlock')}
        >
          <VscIcon name="VscTerminal" />
        </button>
        <button
          className={classes.toolbarBtn}
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          title={t('toolbar.horizontalRule')}
          aria-label={t('toolbar.horizontalRule')}
        >
          <VscIcon name="VscHorizontalRule" />
        </button>
        <span className={classes.separator} />
        <button
          className={classes.toolbarBtn}
          onClick={() => editor?.chain().focus().undo().run()}
          disabled={!editorState?.canUndo}
          title={t('common:actions.undo')}
          aria-label={t('common:actions.undo')}
        >
          <VscIcon name="VscDiscard" />
        </button>
        <button
          className={classes.toolbarBtn}
          onClick={() => editor?.chain().focus().redo().run()}
          disabled={!editorState?.canRedo}
          title={t('common:actions.redo')}
          aria-label={t('common:actions.redo')}
        >
          <VscIcon name="VscRedo" />
        </button>
      </div>
      <EditorContent editor={editor} className={classes.editorContent} />
      <FilePickerModal
        opened={pickerOpen}
        acceptedMimeTypes={ACCEPTED_MD_TYPES}
        onConfirm={handleFileSelected}
        onCancel={() => setPickerOpen(false)}
      />
      <FileSaveModal
        opened={saveModalOpen}
        initialName={fileName}
        onConfirm={handleSaveConfirm}
        onCancel={() => setSaveModalOpen(false)}
      />
    </div>
  );
};

export default NotesApp;
