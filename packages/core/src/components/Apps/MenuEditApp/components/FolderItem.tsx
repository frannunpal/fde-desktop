import { type FC } from 'react';
import { Box, Card, Group, Text, ActionIcon, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useFolderName } from '../../../../hooks/useFolderName';
import { useDragDropState, useDroppableArea, ACCEPTED_TYPES } from '../../../../hooks/useDragDrop';
import VscIcon from '../../../Shared/VscIcon';
import AppIcon from '../../../Shared/AppIcon';
import type { LauncherFolder } from '../../../../domain/entities/LauncherFolder';
import { APPS } from '../../../../constants/apps';
import DraggableApp from './DraggableApp';
import classes from '../MenuEditApp.module.css';

interface FolderItemProps {
  folder: LauncherFolder;
  isEditing: boolean;
  editingName: string;
  onEdit: (folderId: string) => void;
  onDelete?: (folderId: string) => void;
  onRename: (folderId: string) => void;
  onSetEditingName: (name: string) => void;
  onRemoveApp: (appId: string, folderId: string) => void;
}

const FolderItem: FC<FolderItemProps> = ({
  folder,
  isEditing,
  editingName,
  onEdit,
  onDelete,
  onRename,
  onSetEditingName,
  onRemoveApp,
}) => {
  const { t } = useTranslation('menuedit');
  const folderName = useFolderName(folder);
  const { activeItem } = useDragDropState();
  const { setNodeRef, isOver } = useDroppableArea({
    target: {
      type: 'launcher-folder',
      id: folder.id,
      name: folderName,
      accepts: ACCEPTED_TYPES['launcher-folder'],
    },
  });

  return (
    <Card
      ref={setNodeRef}
      className={classes.folderCard}
      shadow="xs"
      padding="xs"
      data-is-over={isOver && activeItem?.type === 'app' ? 'true' : undefined}
    >
      <Group justify="space-between" mb={4}>
        {isEditing ? (
          <TextInput
            value={editingName}
            onChange={e => onSetEditingName(e.target.value)}
            onBlur={() => onRename(folder.id)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onRename(folder.id);
              }
            }}
            className={classes.editingInput}
            autoFocus
            size="xs"
          />
        ) : (
          <Group gap="xs">
            <AppIcon fcIcon={folder.fcIcon} size={16} />
            <Text size="sm" fw={500}>
              {folderName}
            </Text>
            {folder.isPredefined && (
              <Text size="xs" c="dimmed">
                ({t('predefined')})
              </Text>
            )}
          </Group>
        )}
        {!folder.isPredefined && !isEditing && (
          <Group gap={4}>
            <ActionIcon
              variant="subtle"
              size="xs"
              onClick={() => onEdit(folder.id)}
              aria-label={t('rename')}
            >
              <VscIcon name="VscEdit" size={14} />
            </ActionIcon>
            {onDelete && (
              <ActionIcon
                variant="subtle"
                size="xs"
                color="red"
                onClick={() => onDelete(folder.id)}
                aria-label={t('delete')}
              >
                <VscIcon name="VscTrash" size={14} />
              </ActionIcon>
            )}
          </Group>
        )}
      </Group>
      <Box className={classes.appList}>
        {folder.appIds.map(appId => {
          const app = APPS.find(a => a.id === appId);
          if (!app) return null;
          return (
            <DraggableApp
              key={appId}
              app={app}
              sourceId={folder.id}
              onContextMenu={e => {
                e.preventDefault();
                e.stopPropagation();
                onRemoveApp(appId, folder.id);
              }}
            />
          );
        })}
      </Box>
    </Card>
  );
};

export default FolderItem;
