import { type FC, useCallback, useState, useEffect, useRef } from 'react';
import { Text, Breadcrumbs, Anchor, ActionIcon, TextInput, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '../../../stores/desktopStore';
import type { FileNode } from '../../../interfaces/FileNode';
import { useOpenApp } from '../../../hooks/useOpenApp';
import { useNotifications } from '../../../hooks/useNotifications';
import { getAppIdForMime } from '../../../utils/getAppIdForMime';
import { buildBreadcrumbs } from '../../../utils/buildBreadcrumbs';
import { useDroppableArea, ACCEPTED_TYPES } from '../../../hooks/useDragDrop';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import type { FileViewMode } from '../../../interfaces/IFileListProps';
import FolderTree from './components/FolderTree';
import FileList from './components/FileList';
import classes from './FilesApp.module.css';
import { randomWindowPosition } from '../../../constants/Animations';

const FilesApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const win = window;
  const initialFolderId = win?.contentData?.initialFolderId as string | null | undefined;
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const openContextMenu = useDesktopStore(state => state.openContextMenu);
  const setFilesCurrentFolderId = useDesktopStore(state => state.setFilesCurrentFolderId);
  const openApp = useOpenApp();
  const { notify } = useNotifications();
  const { t } = useTranslation('apps');
  const openWindow = useDesktopStore(state => state.openWindow);
  const lastCreatedNodeId = useDesktopStore(state => state.lastCreatedNodeId);
  const [currentFolderId, setCurrentFolderIdLocal] = useState<string | null>(
    initialFolderId ?? null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  // Local (per-window) layout mode — deliberately not persisted in a shared store.
  const [viewMode, setViewMode] = useState<FileViewMode>('list');
  const [history, setHistory] = useState<string[]>(['__root__']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const historyRef = useRef(history);
  const historyIndexRef = useRef(historyIndex);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    historyIndexRef.current = historyIndex;
  }, [historyIndex]);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const { setNodeRef: setDropRef, isOver: isDropOver } = useDroppableArea({
    target: {
      type: 'filesystem-folder',
      id: currentFolderId ?? 'root',
      name: 'Current Folder',
      accepts: ACCEPTED_TYPES['filesystem-folder'],
    },
  });

  const pushHistory = useCallback((folderId: string | null) => {
    setHistory(prev => {
      const idx = historyIndexRef.current;
      const newHistory = prev.slice(0, idx + 1);
      newHistory.push(folderId ?? '__root__');
      return newHistory;
    });
    setHistoryIndex(prev => prev + 1);
  }, []);

  const setCurrentFolderId = useCallback(
    (id: string | null) => {
      setCurrentFolderIdLocal(id);
      setFilesCurrentFolderId(id);
      setSearchQuery('');
      pushHistory(id);
      notifyReady?.({ currentFolderId: id });
    },
    [setFilesCurrentFolderId, notifyReady, pushHistory],
  );

  useEffect(() => {
    setFilesCurrentFolderId(initialFolderId ?? null);
    notifyReady?.({ currentFolderId: initialFolderId ?? null });
  }, [initialFolderId, setFilesCurrentFolderId, notifyReady]);

  const currentNodes =
    currentFolderId === null
      ? fsNodes.filter(n => n.parentId === null)
      : fsNodes.filter(n => n.parentId === currentFolderId);

  const filteredNodes = searchQuery
    ? currentNodes.filter(n => n.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : currentNodes;

  const parentFolderId = currentFolderId
    ? (fsNodes.find(n => n.id === currentFolderId)?.parentId ?? null)
    : null;

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;
  const canGoUp = currentFolderId !== null;

  const handleBack = useCallback(() => {
    if (!canGoBack) return;
    const newIdx = historyIndexRef.current - 1;
    const folderId = historyRef.current[newIdx] === '__root__' ? null : historyRef.current[newIdx];
    setHistoryIndex(newIdx);
    setCurrentFolderIdLocal(folderId);
    setFilesCurrentFolderId(folderId);
    setSearchQuery('');
  }, [canGoBack, setFilesCurrentFolderId]);

  const handleForward = useCallback(() => {
    if (!canGoForward) return;
    const newIdx = historyIndexRef.current + 1;
    const folderId = historyRef.current[newIdx] === '__root__' ? null : historyRef.current[newIdx];
    setHistoryIndex(newIdx);
    setCurrentFolderIdLocal(folderId);
    setFilesCurrentFolderId(folderId);
    setSearchQuery('');
  }, [canGoForward, setFilesCurrentFolderId]);

  const handleUp = useCallback(() => {
    if (!canGoUp) return;
    setCurrentFolderId(parentFolderId);
  }, [canGoUp, parentFolderId, setCurrentFolderId]);

  const handleHome = useCallback(() => {
    setCurrentFolderId(null);
  }, [setCurrentFolderId]);

  const handleToggleViewMode = useCallback(() => {
    setViewMode(prev => (prev === 'list' ? 'grid' : 'list'));
  }, []);

  const handleCreateFolder = useCallback(() => {
    const { x, y } = randomWindowPosition();
    openWindow({
      title: t('files.toolbar.newFolder'),
      content: 'createItem',
      icon: '📁',
      fcIcon: 'FcNewFolder',
      x,
      y,
      width: 400,
      height: 300,
      minWidth: 350,
      minHeight: 250,
      canMaximize: false,
      alwaysOnTop: true,
      contentData: { mode: 'folder', parentId: currentFolderId, currentPath: '' },
    });
  }, [openWindow, currentFolderId, t]);

  const handleCreateFile = useCallback(() => {
    const { x, y } = randomWindowPosition();
    openWindow({
      title: t('files.toolbar.newFile'),
      content: 'createItem',
      icon: '📄',
      fcIcon: 'FcFile',
      x,
      y,
      width: 400,
      height: 300,
      minWidth: 350,
      minHeight: 250,
      canMaximize: false,
      alwaysOnTop: true,
      contentData: { mode: 'file', parentId: currentFolderId, currentPath: '' },
    });
  }, [openWindow, currentFolderId, t]);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      openContextMenu(e.clientX, e.clientY, 'files');
    },
    [openContextMenu],
  );

  const handleNodeContextMenu = useCallback(
    (e: React.MouseEvent, nodeId: string) => {
      e.preventDefault();
      e.stopPropagation();
      openContextMenu(e.clientX, e.clientY, 'files', nodeId);
    },
    [openContextMenu],
  );

  const handleOpenFile = useCallback(
    (node: FileNode) => {
      try {
        const result = getAppIdForMime(node);
        if (result) {
          openApp(result.appId, { contentData: result.contentData });
        } else {
          const mimeType = node.mimeType || 'unknown';
          console.warn(`[FilesApp] Unsupported file type: ${node.name} (${mimeType})`);
          notify(
            'Unsupported file type',
            `Cannot open "${node.name}". File type "${mimeType}" is not supported.`,
            { fcIcon: 'FcDeleteRow' },
          );
        }
      } catch (error) {
        console.error('[FilesApp] Error opening file:', error);
        notify('Error opening file', `An unexpected error occurred while opening "${node.name}".`, {
          fcIcon: 'FcHighPriority',
        });
      }
    },
    [openApp, notify],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleForward();
      } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        handleUp();
      } else if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleBack, handleForward, handleUp]);

  const crumbs = buildBreadcrumbs(currentFolderId, fsNodes);
  const viewToggleLabel =
    viewMode === 'list' ? t('files.toolbar.gridView') : t('files.toolbar.listView');

  return (
    <div className={classes.root} onContextMenu={handleContextMenu}>
      <div className={classes.toolbar}>
        <Tooltip label={t('files.toolbar.home')} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={t('files.toolbar.home')}
            disabled={currentFolderId === null}
            onClick={handleHome}
          >
            🏠
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('files.toolbar.newFolder')} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={t('files.toolbar.newFolder')}
            onClick={handleCreateFolder}
          >
            📁
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('files.toolbar.newFile')} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={t('files.toolbar.newFile')}
            onClick={handleCreateFile}
          >
            📄
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('files.toolbar.back')} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={t('files.toolbar.back')}
            disabled={!canGoBack}
            onClick={handleBack}
          >
            ←
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('files.toolbar.forward')} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={t('files.toolbar.forward')}
            disabled={!canGoForward}
            onClick={handleForward}
          >
            →
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('files.toolbar.up')} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={t('files.toolbar.up')}
            disabled={!canGoUp}
            onClick={handleUp}
          >
            ↑
          </ActionIcon>
        </Tooltip>
        <Tooltip label={viewToggleLabel} withArrow>
          <ActionIcon
            variant="subtle"
            aria-label={viewToggleLabel}
            aria-pressed={viewMode === 'grid'}
            onClick={handleToggleViewMode}
            data-testid="files-view-toggle"
          >
            {viewMode === 'list' ? '▦' : '☰'}
          </ActionIcon>
        </Tooltip>
        <TextInput
          ref={searchInputRef}
          placeholder={t('files.toolbar.searchPlaceholder')}
          value={searchQuery}
          onChange={e => setSearchQuery(e.currentTarget.value)}
          size="xs"
          className={classes.searchInput}
          rightSection={
            searchQuery ? (
              <ActionIcon
                variant="subtle"
                size="xs"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                ✕
              </ActionIcon>
            ) : undefined
          }
        />
      </div>

      <div className={classes.breadcrumbBar}>
        <Breadcrumbs separator="›" classNames={{ separator: classes.breadcrumbSep }}>
          {crumbs.map((crumb, i) => {
            const isLast = i === crumbs.length - 1;
            return isLast ? (
              <Text
                key={crumb.id ?? `root-${i}`}
                size="xs"
                fw={500}
                data-testid={`breadcrumb-${crumb.name}`}
              >
                {crumb.name}
              </Text>
            ) : (
              <Anchor
                key={crumb.id ?? `root-${i}`}
                size="xs"
                onClick={() => setCurrentFolderId(crumb.id)}
                data-testid={`breadcrumb-${crumb.name}`}
              >
                {crumb.name}
              </Anchor>
            );
          })}
        </Breadcrumbs>
      </div>

      <div className={classes.body}>
        <aside className={classes.sidebar}>
          <FolderTree
            allNodes={fsNodes}
            currentFolderId={currentFolderId}
            onNavigate={setCurrentFolderId}
          />
        </aside>
        <main ref={setDropRef} className={classes.content} data-is-over={isDropOver || undefined}>
          {searchQuery && filteredNodes.length === 0 ? (
            <Text size="sm" c="dimmed" ta="center" py="xl">
              {t('files.toolbar.noResults')}
            </Text>
          ) : (
            <FileList
              nodes={filteredNodes}
              onNavigate={setCurrentFolderId}
              onOpenFile={handleOpenFile}
              onNodeContextMenu={handleNodeContextMenu}
              currentFolderId={currentFolderId}
              lastCreatedNodeId={lastCreatedNodeId}
              viewMode={viewMode}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default FilesApp;
