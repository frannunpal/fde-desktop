import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FileNode } from '../../../interfaces/FileNode';
import {
  FilePickerModal,
  FileSaveModal,
  type FileSaveResult,
} from '../../Shared/FilePickerApp/FilePickerApp';
import { useDesktopStore } from '../../../stores/desktopStore';
import { resolveFileUrl } from '../../../stores/desktopStore';
import { TEXT_MIME_TYPES } from '../../../utils/getAppIdForMime';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import classes from './NotesApp.module.css';
import { useCloseInterceptor } from '../../../hooks/useCloseInterceptor';
import {
  useNotesStore,
  setContentLoaded,
  takeSnapshot,
  getSnapshot,
} from './notesStore';
import { TipTapEditorLazy } from './TipTapEditorLazy';

const ACCEPTED_MD_TYPES = [...TEXT_MIME_TYPES];

export interface NotesAppActions {
  new: () => void;
  save: () => void;
  saveAs: () => void;
}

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

  // Use store for dirty state instead of local state
  const isDirty = useNotesStore(s => s.states[windowId ?? '']?.isDirty ?? false);

  // Refs to communicate with TipTapEditor
  const getMarkdownRef = useRef<(() => string) | null>(null);
  const setContentRef = useRef<((content: string) => void) | null>(null);

  // Initialize snapshot from initial content
  useEffect(() => {
    if (!windowId) return;
    useNotesStore.getState().reset(windowId);
    const initialContent = contentData?.initialContent ?? '';
    if (initialContent) {
      takeSnapshot(windowId, initialContent);
    }
  }, [windowId, contentData?.initialContent]);

  const createFile = useDesktopStore(state => state.createFile);
  const updateFile = useDesktopStore(state => state.updateFile);

  // Handle TipTapEditor ready callback
  const handleMarkdownReady = useCallback(
    (getMarkdown: () => string, setContent: (content: string) => void) => {
      getMarkdownRef.current = getMarkdown;
      setContentRef.current = setContent;
    },
    [],
  );

  const handleIsDirtyChange = useCallback(
    (dirty: boolean) => {
      if (windowId) {
        useNotesStore.getState().setIsDirty(windowId, dirty);
      }
    },
    [windowId],
  );

  const handleNew = useCallback(() => {
    setContentRef.current?.('');
    setFileId(null);
    setFileName('untitled.md');
    if (windowId) {
      takeSnapshot(windowId, '');
      setContentLoaded(windowId, true);
    }
  }, [windowId]);

  const handleSave = useCallback(() => {
    if (!getMarkdownRef.current || !windowId) return;
    const content = getMarkdownRef.current();
    if (fileId) {
      updateFile(fileId, content);
      takeSnapshot(windowId ?? '', content);
    } else {
      pendingSaveMode.current = 'save';
      setSaveModalOpen(true);
    }
  }, [updateFile, fileId, windowId]);

  const handleSaveAs = useCallback(() => {
    pendingSaveMode.current = 'saveAs';
    setSaveModalOpen(true);
  }, []);

  const handleSaveConfirm = useCallback(
    async ({ parentId, name }: FileSaveResult) => {
      if (!getMarkdownRef.current || !windowId) return;
      const content = getMarkdownRef.current();
      if (pendingSaveMode.current === 'saveAs' || !fileId) {
        const file = await createFile(name, content, parentId);
        setFileId(file.id);
        setFileName(file.name);
      } else {
        await updateFile(fileId, content);
      }
      takeSnapshot(windowId, content);
      setSaveModalOpen(false);
    },
    [createFile, updateFile, fileId, windowId],
  );

  const [pickerOpen, setPickerOpen] = useState(false);

  const handleFileSelected = useCallback(
    (node: FileNode) => {
      setFileId(node.id);
      setFileName(node.name);
      setPickerOpen(false);
      const url = node.url;
      if (url) {
        resolveFileUrl(url).then(md => {
          if (md && windowId) {
            setContentRef.current?.(md);
            takeSnapshot(windowId, md);
            setContentLoaded(windowId, true);
          }
        });
      } else if (node.content) {
        setContentRef.current?.(node.content);
        if (windowId) {
          takeSnapshot(windowId, node.content);
          setContentLoaded(windowId, true);
        }
      }
    },
    [windowId],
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
    const current = getMarkdownRef.current?.() ?? '';
    const snapshot = getSnapshot(windowId ?? '');
    return current !== (snapshot ?? '');
  }, [windowId]);

  useCloseInterceptor({
    isDirtyGetter,
    windowId,
    onDiscard: () => {
      const snapshot = getSnapshot(windowId ?? '');
      setContentRef.current?.(snapshot ?? '');
    },
    onSave: handleSave,
  });

  return (
    <div className={classes.container} data-windowid={win?.id}>
      <TipTapEditorLazy
        windowId={windowId}
        appId={appId}
        contentData={contentData}
        onIsDirtyChange={handleIsDirtyChange}
        onMarkdownReady={handleMarkdownReady}
        onSave={handleSave}
        isDirty={isDirty}
      />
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