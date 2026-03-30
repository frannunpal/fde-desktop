import { type FC, useState, useCallback, useEffect, useRef } from 'react';
import { Box, Card, Group, Text, ActionIcon, UnstyledButton, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useCloseInterceptor } from '@presentation/Hooks/useCloseInterceptor';
import { useFolderName } from '@presentation/Hooks/useFolderName';
import VscIcon from '@presentation/Components/Shared/VscIcon/VscIcon';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import type { LauncherFolder } from '@domain/Entities/LauncherFolder';
import { APPS } from '@shared/Constants/apps';
import {
  DragDropProvider,
  DragOverlayComponent,
  useDragDropState,
  useDraggableItem,
  useDroppableArea,
  type DragItemData,
  type DropTarget,
  ACCEPTED_TYPES,
} from '@presentation/Hooks/useDragDrop';
import { isDocker } from '@shared/Utils/getRuntime';
import { useMenuEditStore } from './menuEditStore';
import classes from './MenuEditApp.module.css';

const FolderItem: FC<{
  folder: LauncherFolder;
  isEditing: boolean;
  editingName: string;
  onEdit: (folderId: string) => void;
  onDelete?: (folderId: string) => void;
  onRename: (folderId: string) => void;
  onSetEditingName: (name: string) => void;
  onRemoveApp: (appId: string, folderId: string) => void;
}> = ({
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
            autoFocus
            size="xs"
            style={{ flex: 1 }}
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

const DraggableApp: FC<{
  app: (typeof APPS)[number];
  sourceId: string;
  onContextMenu?: (e: React.MouseEvent) => void;
}> = ({ app, sourceId, onContextMenu }) => {
  const { attributes, listeners, setNodeRef, isDragging, style } = useDraggableItem({
    item: {
      type: 'app',
      id: app.id,
      name: app.name,
      sourceId,
      sourceType: 'launcher-folder',
      metadata: {
        fcIcon: app.fcIcon,
        iconUrl: app.iconUrl,
        icon: app.icon,
      },
    },
  });

  return (
    <UnstyledButton
      ref={setNodeRef}
      className={classes.appItem}
      style={{ ...style, opacity: isDragging ? 0.5 : 1 }}
      onContextMenu={onContextMenu}
      {...attributes}
      {...listeners}
    >
      <AppIcon fcIcon={app.fcIcon} iconUrl={app.iconUrl} fallback={app.icon} size={16} />
      <Text size="xs">{app.name}</Text>
    </UnstyledButton>
  );
};

const AvailableApps: FC<{
  customFolderId: string | null;
}> = ({ customFolderId }) => {
  const { t } = useTranslation('menuedit');
  const { activeItem } = useDragDropState();
  const { setNodeRef, isOver } = useDroppableArea({
    target: {
      type: 'available-apps',
      id: 'available-apps',
      name: 'Available Apps',
      accepts: ACCEPTED_TYPES['available-apps'],
    },
  });

  const appsInFolders = new Set(useDesktopStore.getState().launcherFolders.flatMap(f => f.appIds));
  const availableApps = APPS.filter(app => app.id !== 'settings' && app.id !== 'menuedit');
  const addAppToFolder = useDesktopStore(state => state.addAppToFolder);

  return (
    <Box
      ref={setNodeRef}
      className={classes.availableApps}
      data-is-over={isOver && activeItem?.type === 'app' ? 'true' : undefined}
    >
      <Text size="xs" c="dimmed" mb={8}>
        {t('availableApps')}
      </Text>
      {customFolderId === null && (
        <Text size="xs" c="orange" mb={4}>
          {t('canCreateNewFolder')}
        </Text>
      )}
      <Box className={classes.appGrid}>
        {availableApps
          .filter(app => !appsInFolders.has(app.id))
          .map(app => (
            <DraggableAppFromAvailable
              key={app.id}
              app={app}
              targetFolderId={customFolderId}
              onAdd={addAppToFolder}
            />
          ))}
      </Box>
    </Box>
  );
};

const DraggableAppFromAvailable: FC<{
  app: (typeof APPS)[number];
  targetFolderId: string | null;
  onAdd: (appId: string, folderId: string) => void;
}> = ({ app, targetFolderId, onAdd }) => {
  const { attributes, listeners, setNodeRef, isDragging, style } = useDraggableItem({
    item: {
      type: 'app',
      id: app.id,
      name: app.name,
      sourceId: 'available-apps',
      sourceType: 'available-apps',
      metadata: {
        fcIcon: app.fcIcon,
        iconUrl: app.iconUrl,
        icon: app.icon,
      },
    },
  });

  const handleClick = () => {
    if (targetFolderId) {
      onAdd(app.id, targetFolderId);
    }
  };

  return (
    <UnstyledButton
      ref={setNodeRef}
      className={classes.appItem}
      style={{ ...style, opacity: isDragging ? 0 : 1 }}
      onClick={handleClick}
      disabled={!targetFolderId}
      {...attributes}
      {...listeners}
    >
      <AppIcon fcIcon={app.fcIcon} iconUrl={app.iconUrl} fallback={app.icon} size={16} />
      <Text size="xs">{app.name}</Text>
    </UnstyledButton>
  );
};

const MenuEditAppContent: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const { t } = useTranslation('menuedit');
  const windowId = win?.id;

  const launcherFolders = useDesktopStore(state => state.launcherFolders);
  const setLauncherFolders = useDesktopStore(state => state.setLauncherFolders);
  const createLauncherFolder = useDesktopStore(state => state.createLauncherFolder);
  const updateLauncherFolder = useDesktopStore(state => state.updateLauncherFolder);
  const deleteLauncherFolder = useDesktopStore(state => state.deleteLauncherFolder);
  const removeAppFromFolder = useDesktopStore(state => state.removeAppFromFolder);

  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!windowId) return;
    if (initializedRef.current) return;
    initializedRef.current = true;
    useMenuEditStore.getState().reset(windowId);
  }, [windowId]);

  useEffect(() => {
    if (!windowId) return;
    const store = useMenuEditStore.getState();
    if (store.getSnapshot(windowId) === null) {
      store.takeSnapshot(windowId, launcherFolders);
    } else {
      const snapshot = store.getSnapshot(windowId);
      if (snapshot) {
        const isDirty = JSON.stringify(launcherFolders) !== JSON.stringify(snapshot);
        store.setIsDirty(windowId, isDirty);
      }
    }
  }, [windowId, launcherFolders]);

  const handleSave = useCallback(() => {
    if (!windowId) return;
    useMenuEditStore.getState().takeSnapshot(windowId, launcherFolders);
  }, [windowId, launcherFolders]);

  const revertToSnapshot = useCallback(() => {
    if (!windowId) return;
    const snapshot = useMenuEditStore.getState().getSnapshot(windowId);
    if (snapshot) {
      setLauncherFolders(snapshot);
    }
  }, [windowId, setLauncherFolders]);

  const isDirtyGetter = useCallback(() => {
    if (!windowId) return false;
    const snapshot = useMenuEditStore.getState().getSnapshot(windowId);
    return JSON.stringify(launcherFolders) !== JSON.stringify(snapshot ?? []);
  }, [windowId, launcherFolders]);

  useCloseInterceptor({
    isDirtyGetter,
    windowId: win?.id,
    onDiscard: revertToSnapshot,
    onSave: handleSave,
  });

  const handleCreateFolder = useCallback(() => {
    const folder = createLauncherFolder({
      name: t('newFolder'),
      fcIcon: 'VscFolder',
      order: launcherFolders.length,
    });
    setEditingFolderId(folder.id);
    setEditingName(folder.name);
  }, [createLauncherFolder, launcherFolders.length, t]);

  useEffect(() => {
    notifyReady?.({
      createFolder: handleCreateFolder,
      save: handleSave,
      discard: revertToSnapshot,
    });
  }, [handleCreateFolder, handleSave, revertToSnapshot, notifyReady]);

  const handleEditFolder = useCallback(
    (folderId: string) => {
      const folder = launcherFolders.find(f => f.id === folderId);
      if (folder) {
        setEditingFolderId(folder.id);
        setEditingName(folder.name);
      }
    },
    [launcherFolders],
  );

  const handleRename = useCallback(
    (folderId: string) => {
      if (editingName.trim()) {
        updateLauncherFolder(folderId, { name: editingName.trim() });
      }
      setEditingFolderId(null);
    },
    [editingName, updateLauncherFolder],
  );

  const dockerMode = isDocker();
  const predefinedFolders = launcherFolders.filter(f => f.isPredefined);
  const customFolders = launcherFolders.filter(f => !f.isPredefined);
  const firstCustomFolderId = customFolders.length > 0 ? customFolders[0].id : null;

  return (
    <Box className={classes.container} data-windowid={win?.id} data-menuedit-container>
      <Box className={classes.content}>
        {predefinedFolders.length > 0 && (
          <Box mb="md">
            <Text size="xs" c="dimmed" mb={8}>
              {t('predefinedFolders')}
            </Text>
            <Box className={classes.folderList}>
              {predefinedFolders.map(folder => (
                <FolderItem
                  key={folder.id}
                  folder={folder}
                  isEditing={false}
                  editingName=""
                  onEdit={() => {}}
                  onRemoveApp={removeAppFromFolder}
                  onRename={() => {}}
                  onSetEditingName={() => {}}
                />
              ))}
            </Box>
          </Box>
        )}

        {dockerMode && customFolders.length > 0 && (
          <Box mb="md">
            <Text size="xs" c="dimmed" mb={8}>
              {t('customFolders')}
            </Text>
            <Box className={classes.folderList}>
              {customFolders.map(folder => (
                <FolderItem
                  key={folder.id}
                  folder={folder}
                  isEditing={editingFolderId === folder.id}
                  editingName={editingName}
                  onEdit={handleEditFolder}
                  onDelete={deleteLauncherFolder}
                  onRename={handleRename}
                  onSetEditingName={setEditingName}
                  onRemoveApp={removeAppFromFolder}
                />
              ))}
            </Box>
          </Box>
        )}

        <Group justify="space-between" mb="md">
          <AvailableApps customFolderId={firstCustomFolderId} />

          <Text size="xs" c="dimmed" mt="md">
            {t('instructions')}
          </Text>
          {dockerMode && (
            <ActionIcon variant="light" onClick={handleCreateFolder} aria-label={t('addFolder')}>
              <VscIcon name="VscAdd" size={16} />
            </ActionIcon>
          )}
        </Group>
      </Box>
    </Box>
  );
};

const MenuEditApp: FC<WindowContentProps> = props => {
  const addAppToFolder = useDesktopStore(state => state.addAppToFolder);
  const removeAppFromFolder = useDesktopStore(state => state.removeAppFromFolder);

  const handleDrop = useCallback(
    (item: DragItemData, target: DropTarget) => {
      if (item.type !== 'app') return;

      if (target.type === 'available-apps') {
        if (item.sourceType === 'launcher-folder') {
          removeAppFromFolder(item.id, item.sourceId);
        }
        return;
      }

      if (target.type !== 'launcher-folder') return;

      if (item.sourceId !== target.id && item.sourceType === 'launcher-folder') {
        removeAppFromFolder(item.id, item.sourceId);
      }

      addAppToFolder(item.id, target.id);
    },
    [addAppToFolder, removeAppFromFolder],
  );

  return (
    <DragDropProvider onDrop={handleDrop}>
      <MenuEditAppContent {...props} />
      <DragOverlayComponent />
    </DragDropProvider>
  );
};

export default MenuEditApp;
