import type { FC } from 'react';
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
      className={classes.item}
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
}) => {
  const { t } = useTranslation('common');
  const filesSortMode = useDesktopStore(state => state.filesSortMode);

  if (nodes.length === 0) {
    return (
      <div className={classes.empty}>
        <Text size="sm" c="dimmed">
          This folder is empty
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
        />
      ))}
    </div>
  );
};

export default FileList;
