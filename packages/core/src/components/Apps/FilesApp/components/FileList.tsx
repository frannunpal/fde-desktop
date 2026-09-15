import { type FC, useEffect } from 'react';
import { Text, UnstyledButton } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { FileNode } from '../../../../interfaces/FileNode';
import type { FolderNode } from '../../../../interfaces/FolderNode';
import type { FSNode } from '../../../../types/FileSystemTypes';
import { sortNodesByMode } from '../../../../utils/sortNodes';
import { useDesktopStore } from '../../../../stores/desktopStore';
import {
  useDraggableItem,
  DRAG_ITEM_TYPES,
  DROP_TARGET_TYPES,
  buildDragItem,
} from '../../../../hooks/useDragDrop';
import FileIcon from '../../../Shared/FileIcon/FileIcon';
import { useResolvedUrl } from '../../../../hooks/useResolvedUrl';
import { IMAGE_MIME_TYPES } from '../../../../utils/getAppIdForMime';
import classes from './FileList.module.css';
import type { FileListProps, FileListItemProps } from '../../../../interfaces/IFileListProps';

/**
 * A file node renders a thumbnail in grid mode when it has a URL and an image
 * MIME type (same predicate the `image-viewer` handler uses).
 */
const isImageFile = (node: FSNode): node is FileNode =>
  node.type === 'file' &&
  !!node.url &&
  (IMAGE_MIME_TYPES.has(node.mimeType ?? '') || (node.mimeType?.startsWith('image/') ?? false));

const FileListItem: FC<FileListItemProps> = ({
  node,
  onNavigate,
  onOpenFile,
  onContextMenu,
  currentFolderId,
  isNewlyCreated,
  viewMode = 'list',
}) => {
  const isFile = node.type === 'file';
  const isGrid = viewMode === 'grid';

  const { attributes, listeners, setNodeRef, style } = useDraggableItem({
    item: buildDragItem({
      id: node.id,
      name: node.name,
      type: isFile ? DRAG_ITEM_TYPES.FILE : DRAG_ITEM_TYPES.FOLDER,
      sourceId: currentFolderId ?? 'root',
      sourceType: DROP_TARGET_TYPES.FILESYSTEM_FOLDER,
      mimeType: isFile ? (node as FileNode).mimeType : undefined,
    }),
    disabled: !isFile,
  });

  const handleDoubleClick = () => {
    if (node.type === 'folder') {
      onNavigate(node.id);
    } else {
      onOpenFile(node as FileNode);
    }
  };

  const label = node.type === 'folder' ? `Open folder ${node.name}` : `Open file ${node.name}`;

  // Thumbnails only apply to image files; everything else falls back to a type icon.
  const resolvedThumbnail = useResolvedUrl(isImageFile(node) ? node.url : undefined);

  return (
    <UnstyledButton
      ref={setNodeRef}
      className={
        isGrid
          ? isNewlyCreated
            ? classes.cardPop
            : classes.card
          : isNewlyCreated
            ? classes.itemPop
            : classes.item
      }
      style={style}
      {...(isFile ? { ...attributes, ...listeners } : {})}
      onDoubleClick={handleDoubleClick}
      onContextMenu={e => onContextMenu(e, node.id)}
      aria-label={label}
      role="option"
    >
      {isGrid ? (
        <div className={classes.thumbnail} data-testid={`files-thumbnail-${node.id}`}>
          {resolvedThumbnail ? (
            <img className={classes.thumbnailImage} src={resolvedThumbnail} alt="" />
          ) : (
            <FileIcon
              type={node.type}
              name={node.name}
              folderNode={node.type === 'folder' ? (node as FolderNode) : undefined}
              size={40}
            />
          )}
        </div>
      ) : (
        <div className={classes.icon}>
          <FileIcon
            type={node.type}
            name={node.name}
            folderNode={node.type === 'folder' ? (node as FolderNode) : undefined}
            size={32}
          />
        </div>
      )}
      <Text size="xs" className={isGrid ? classes.cardName : classes.name} truncate>
        {node.name}
      </Text>
    </UnstyledButton>
  );
};

const FileList: FC<FileListProps> = ({
  nodes,
  onNavigate,
  onOpenFile,
  onNodeContextMenu,
  currentFolderId,
  lastCreatedNodeId,
  viewMode = 'list',
}) => {
  const { t } = useTranslation('common');
  const filesSortMode = useDesktopStore(state => state.filesSortMode);
  const setLastCreatedNodeId = useDesktopStore(state => state.setLastCreatedNodeId);

  useEffect(() => {
    if (lastCreatedNodeId) {
      const timer = setTimeout(() => setLastCreatedNodeId(null), 500);
      return () => clearTimeout(timer);
    }
  }, [lastCreatedNodeId, setLastCreatedNodeId]);

  if (nodes.length === 0) {
    return (
      <div className={classes.empty}>
        <div className={classes.emptyIcon}>
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <Text size="sm" c="dimmed" ta="center">
          You must add content to be able to see it in this folder
        </Text>
      </div>
    );
  }

  const sorted = sortNodesByMode(nodes, filesSortMode);
  const isGrid = viewMode === 'grid';

  return (
    <div
      className={isGrid ? classes.cardGrid : classes.grid}
      role="listbox"
      aria-label={t('fileList.ariaLabel')}
    >
      {sorted.map(node => (
        <FileListItem
          key={node.id}
          node={node}
          onNavigate={onNavigate}
          onOpenFile={onOpenFile}
          onContextMenu={onNodeContextMenu}
          currentFolderId={currentFolderId}
          isNewlyCreated={node.id === lastCreatedNodeId}
          viewMode={viewMode}
        />
      ))}
    </div>
  );
};

export default FileList;
