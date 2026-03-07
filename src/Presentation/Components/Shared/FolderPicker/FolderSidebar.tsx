import { type FC, memo } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import FileIcon from '@presentation/Components/Apps/FilesApp/components/FileIcon';
import { FolderTreeItem } from './FolderTreeItem';
import classes from '../FilePickerApp/FilePickerApp.module.css';

export interface FolderSidebarProps {
  currentFolderId: string | null;
  fsNodes: FSNode[];
  onNavigate: (id: string | null) => void;
}

const FolderSidebarComponent: FC<FolderSidebarProps> = ({
  currentFolderId,
  fsNodes,
  onNavigate,
}) => {
  const { t } = useTranslation('window');
  const rootFolders = fsNodes.filter(
    n => n.parentId === null && n.type === 'folder',
  ) as FolderNode[];

  return (
    <aside className={classes.sidebar}>
      <nav
        className={classes.folderTree}
        aria-label={t('fileDialog.folderTreeAria', { ns: 'common' })}
      >
        <UnstyledButton
          className={classes.treeItem}
          data-active={currentFolderId === null || undefined}
          style={{ paddingLeft: 8 }}
          onClick={() => onNavigate(null)}
          aria-label={t('common:labels.home')}
          aria-current={currentFolderId === null ? 'page' : undefined}
        >
          <FileIcon type="folder" size={14} />
          <Text size="xs" ml={6} fw={500}>
            {t('common:labels.home')}
          </Text>
        </UnstyledButton>
        {rootFolders.map(folder => (
          <FolderTreeItem
            key={folder.id}
            node={folder}
            allNodes={fsNodes}
            currentFolderId={currentFolderId}
            depth={1}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
    </aside>
  );
};

export const FolderSidebar = memo(FolderSidebarComponent);
