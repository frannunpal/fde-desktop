import { type FC } from 'react';
import { Box, Group, Text, ActionIcon, UnstyledButton } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useVscIconElement } from '@presentation/Hooks/useVscIcon';
import { useFolderName } from '@presentation/Hooks/useFolderName';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import VscIcon from '@presentation/Components/Shared/VscIcon/VscIcon';
import {
  useDraggableItem,
  useDroppableArea,
  useDragDropState,
} from '@presentation/Hooks/useDragDrop';
import { ACCEPTED_TYPES } from '@presentation/Hooks/useDragDrop/constants';
import { APPS } from '@shared/Constants/apps';
import type { LauncherFolder } from '@domain/Entities/LauncherFolder';
import classes from './FolderItem.module.css';

interface FolderItemProps {
  folder: LauncherFolder;
  onEdit?: (folderId: string) => void;
  onDelete?: (folderId: string) => void;
  onRemoveApp: (appId: string, folderId: string) => void;
  onAppNameChange?: (folderId: string, appId: string, newName: string) => void;
}

const FolderItem: FC<FolderItemProps> = ({ folder, onEdit, onDelete, onRemoveApp }) => {
  const { t } = useTranslation('menuedit');
  const folderName = useFolderName(folder);
  const { activeItem } = useDragDropState();
  const iconElement = useVscIconElement(folder.fcIcon, { size: 18 });

  const { setNodeRef, isOver } = useDroppableArea({
    target: {
      type: 'launcher-folder',
      id: folder.id,
      name: folderName,
      accepts: ACCEPTED_TYPES['launcher-folder'],
    },
    disabled: folder.isPredefined,
  });

  return (
    <Box
      ref={setNodeRef}
      className={classes.folderItem}
      data-is-over={isOver && activeItem?.type === 'app' ? 'true' : undefined}
    >
      <Group justify="space-between" mb={4}>
        <Group gap="xs">
          {iconElement}
          <Text size="sm" fw={500}>
            {folderName}
          </Text>
          {folder.isPredefined && (
            <Text size="xs" c="dimmed">
              ({t('predefined')})
            </Text>
          )}
        </Group>
        {!folder.isPredefined && onDelete && (
          <Group gap={4}>
            {onEdit && (
              <ActionIcon
                variant="subtle"
                size="xs"
                onClick={() => onEdit(folder.id)}
                aria-label={t('rename')}
              >
                <VscIcon name="VscEdit" size={14} />
              </ActionIcon>
            )}
            <ActionIcon
              variant="subtle"
              size="xs"
              color="red"
              onClick={() => onDelete(folder.id)}
              aria-label={t('delete')}
            >
              <VscIcon name="VscTrash" size={14} />
            </ActionIcon>
          </Group>
        )}
      </Group>
      <Box className={classes.appList}>
        {folder.appIds.map(appId => {
          const app = APPS.find(a => a.id === appId);
          if (!app) return null;

          const item = {
            type: 'app' as const,
            id: app.id,
            name: app.name,
            sourceId: folder.id,
            sourceType: 'launcher-folder' as const,
            metadata: {
              fcIcon: app.fcIcon,
              iconUrl: app.iconUrl,
              icon: app.icon,
            },
          };

          return (
            <DraggableAppInFolder
              key={appId}
              app={app}
              item={item}
              onContextMenu={e => {
                e.preventDefault();
                e.stopPropagation();
                onRemoveApp(appId, folder.id);
              }}
            />
          );
        })}
      </Box>
    </Box>
  );
};

interface DraggableAppInFolderProps {
  app: (typeof APPS)[number];
  item: {
    type: 'app';
    id: string;
    name: string;
    sourceId: string;
    sourceType: 'launcher-folder';
    metadata?: {
      fcIcon?: string;
      iconUrl?: string;
      icon?: string;
    };
  };
  onContextMenu?: (e: React.MouseEvent) => void;
}

const DraggableAppInFolder: FC<DraggableAppInFolderProps> = ({ app, item, onContextMenu }) => {
  const { attributes, listeners, setNodeRef, isDragging, style } = useDraggableItem({ item });

  const combinedStyle: React.CSSProperties = {
    ...style,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <UnstyledButton
      ref={setNodeRef}
      className={classes.appItem}
      style={combinedStyle}
      onContextMenu={onContextMenu}
      {...attributes}
      {...listeners}
    >
      <AppIcon fcIcon={app.fcIcon} iconUrl={app.iconUrl} fallback={app.icon} size={16} />
      <Text size="xs">{app.name}</Text>
    </UnstyledButton>
  );
};

export default FolderItem;
