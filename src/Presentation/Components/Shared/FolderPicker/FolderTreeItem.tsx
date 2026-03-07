import { type FC, memo } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import FileIcon from '@presentation/Components/Apps/FilesApp/components/FileIcon';
import classes from '../FilePickerApp/FilePickerApp.module.css';

export interface FolderTreeItemProps {
  node: FolderNode;
  allNodes: FSNode[];
  currentFolderId: string | null;
  depth: number;
  onNavigate: (id: string | null) => void;
}

const FolderTreeItemComponent: FC<FolderTreeItemProps> = ({
  node,
  allNodes,
  currentFolderId,
  depth,
  onNavigate,
}) => {
  const children = allNodes.filter(
    n => n.parentId === node.id && n.type === 'folder',
  ) as FolderNode[];

  return (
    <>
      <UnstyledButton
        className={classes.treeItem}
        data-active={currentFolderId === node.id || undefined}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={() => onNavigate(node.id)}
        aria-label={node.name}
        aria-current={currentFolderId === node.id ? 'page' : undefined}
      >
        <FileIcon type="folder" folderNode={node} size={14} />
        <Text size="xs" ml={6} truncate>
          {node.name}
        </Text>
      </UnstyledButton>
      {children.map(child => (
        <FolderTreeItem
          key={child.id}
          node={child}
          allNodes={allNodes}
          currentFolderId={currentFolderId}
          depth={depth + 1}
          onNavigate={onNavigate}
        />
      ))}
    </>
  );
};

export const FolderTreeItem = memo(FolderTreeItemComponent);
