import { type FC, useCallback, useState, useEffect } from 'react';
import { Text, Breadcrumbs, Anchor } from '@mantine/core';
import { useDesktopStore } from '../../../stores/desktopStore';
import type { FileNode } from '../../../interfaces/FileNode';
import { useOpenApp } from '../../../hooks/useOpenApp';
import { useNotifications } from '../../../hooks/useNotifications';
import { getAppIdForMime } from '../../../utils/getAppIdForMime';
import { buildBreadcrumbs } from '../../../utils/buildBreadcrumbs';
import { useDroppableArea, ACCEPTED_TYPES } from '../../../hooks/useDragDrop';
import { useDropMenu } from '../../../hooks/useDropMenu';
import { usePendingFsDropConsumer } from '../../../hooks/usePendingFsDropConsumer';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import FolderTree from './components/FolderTree';
import FileList from './components/FileList';
import classes from './FilesApp.module.css';

const FilesApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const win = window;
  const initialFolderId = win?.contentData?.initialFolderId as string | null | undefined;
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const openContextMenu = useDesktopStore(state => state.openContextMenu);
  const setFilesCurrentFolderId = useDesktopStore(state => state.setFilesCurrentFolderId);
  const openApp = useOpenApp();
  const { notify } = useNotifications();
  const [currentFolderId, setCurrentFolderIdLocal] = useState<string | null>(
    initialFolderId ?? null,
  );

  const { showDropMenu, DropMenuElement } = useDropMenu();

  usePendingFsDropConsumer(currentFolderId, showDropMenu);

  const { setNodeRef: setDropRef, isOver: isDropOver } = useDroppableArea({
    target: {
      type: 'filesystem-folder',
      id: currentFolderId ?? 'root',
      name: 'Current Folder',
      accepts: ACCEPTED_TYPES['filesystem-folder'],
    },
  });

  const setCurrentFolderId = useCallback(
    (id: string | null) => {
      setCurrentFolderIdLocal(id);
      setFilesCurrentFolderId(id);
      notifyReady?.({ currentFolderId: id });
    },
    [setFilesCurrentFolderId, notifyReady],
  );

  useEffect(() => {
    setFilesCurrentFolderId(initialFolderId ?? null);
    notifyReady?.({ currentFolderId: initialFolderId ?? null });
  }, [initialFolderId, setFilesCurrentFolderId, notifyReady]);

  const currentNodes =
    currentFolderId === null
      ? fsNodes.filter(n => n.parentId === null)
      : fsNodes.filter(n => n.parentId === currentFolderId);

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

  const crumbs = buildBreadcrumbs(currentFolderId, fsNodes);

  return (
    <div className={classes.root} onContextMenu={handleContextMenu}>
      <div className={classes.breadcrumbBar}>
        <Breadcrumbs separator="›" classNames={{ separator: classes.breadcrumbSep }}>
          {crumbs.map((crumb, i) => {
            const isLast = i === crumbs.length - 1;
            return isLast ? (
              <Text
                key={crumb.id ?? 'root'}
                size="xs"
                fw={500}
                data-testid={`breadcrumb-${crumb.name}`}
              >
                {crumb.name}
              </Text>
            ) : (
              <Anchor
                key={crumb.id ?? 'root'}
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
          <FileList
            nodes={currentNodes}
            onNavigate={setCurrentFolderId}
            onOpenFile={handleOpenFile}
            onNodeContextMenu={handleNodeContextMenu}
            currentFolderId={currentFolderId}
          />
          {DropMenuElement}
        </main>
      </div>
    </div>
  );
};

export default FilesApp;
