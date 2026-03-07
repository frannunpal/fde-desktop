import { type FC, memo } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import { sortNodes } from '@/Shared/Utils/sortNodes';
import FileIcon from '@presentation/Components/Apps/FilesApp/components/FileIcon';
import classes from '../FilePickerApp/FilePickerApp.module.css';

export interface FolderGridProps {
  currentFolderId: string | null;
  fsNodes: FSNode[];
  onNavigate: (id: string | null) => void;
  onItemDoubleClick?: (node: FolderNode) => void;
}

const FolderGridComponent: FC<FolderGridProps> = ({
  currentFolderId,
  fsNodes,
  onNavigate,
  onItemDoubleClick,
}) => {
  const { t } = useTranslation('window');

  const currentFolderNodes = fsNodes.filter(
    n => n.parentId === currentFolderId && n.type === 'folder',
  ) as FolderNode[];

  if (currentFolderNodes.length === 0) {
    return (
      <div className={classes.empty}>
        <Text size="sm" c="dimmed">
          {t('common:messages.noSubfolders')}
        </Text>
      </div>
    );
  }

  const sortedNodes = sortNodes(currentFolderNodes as FSNode[]);

  return (
    <div
      className={classes.grid}
      role="listbox"
      aria-label={t('fileDialog.foldersAria', { ns: 'common' })}
    >
      {sortedNodes.map(node => (
        <UnstyledButton
          key={node.id}
          className={classes.item}
          onDoubleClick={() => {
            onNavigate(node.id);
            onItemDoubleClick?.(node as FolderNode);
          }}
          aria-label={t('fileDialog.openFolder', { name: node.name })}
          role="option"
        >
          <div className={classes.icon}>
            <FileIcon type="folder" name={node.name} folderNode={node as FolderNode} size={32} />
          </div>
          <Text size="xs" className={classes.name} truncate>
            {node.name}
          </Text>
        </UnstyledButton>
      ))}
    </div>
  );
};

export const FolderGrid = memo(FolderGridComponent);
