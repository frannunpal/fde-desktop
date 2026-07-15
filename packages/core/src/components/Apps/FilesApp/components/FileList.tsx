import { type FC, useEffect } from 'react';
import { Text, UnstyledButton } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { FileNode } from '../../../../interfaces/FileNode';
import type { FolderNode } from '../../../../interfaces/FolderNode';
import { sortNodesByMode } from '../../../../utils/sortNodes';
import { useDesktopStore } from '../../../../stores/desktopStore';
import {
  useDraggableItem,
  DRAG_ITEM_TYPES,
  DROP_TARGET_TYPES,
  buildDragItem,
} from '../../../../hooks/useDragDrop';
import FileIcon from '../../../Shared/FileIcon/FileIcon';
import classes from './FileList.module.css';
import type { FileListProps, FileListItemProps } from '../../../../interfaces/IFileListProps';

const FileListItem: FC<FileListItemProps> = ({
  node,
  onNavigate,
  onOpenFile,
  onContextMenu,
  currentFolderId,
  isNewlyCreated,
}) => {
  const isFile = node.type === 'file';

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

  return (
    <UnstyledButton
      ref={setNodeRef}
      className={isNewlyCreated ? classes.itemPop : classes.item}
      style={style}
      {...(isFile ? { ...attributes, ...listeners } : {})}
      onDoubleClick={handleDoubleClick}
      onContextMenu={e => onContextMenu(e, node.id)}
      aria-label={label}
      role="option"
    >
      <div className={classes.icon}>
        <FileIcon
          type={node.type}
          name={node.name}
          folderNode={node.type === 'folder' ? (node as FolderNode) : undefined}
          size={32}
        />
      </div>
      <Text size="xs" className={classes.name} truncate>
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

  return (
    <div className={classes.grid} role="listbox" aria-label={t('fileList.ariaLabel')}>
      {sorted.map(node => (
        <FileListItem
          key={node.id}
          node={node}
          onNavigate={onNavigate}
          onOpenFile={onOpenFile}
          onContextMenu={onNodeContextMenu}
          currentFolderId={currentFolderId}
          isNewlyCreated={node.id === lastCreatedNodeId}
        />
      ))}
    </div>
  );
};

export default FileList;
