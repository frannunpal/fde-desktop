import { type FC, useState, useCallback, useEffect, useRef } from 'react';
import { Box, Group, Text, ActionIcon } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '../../../stores/desktopStore';
import { useCloseInterceptor } from '../../../hooks/useCloseInterceptor';
import VscIcon from '../../Shared/VscIcon';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import {
  DragDropProvider,
  DragOverlayComponent,
  type DragItemData,
  type DropTarget,
} from '../../../hooks/useDragDrop';
import { isDocker } from '../../../utils/getRuntime';
import { useMenuEditStore } from './menuEditStore';
import FolderItem from './components/FolderItem';
import AvailableApps from './components/AvailableApps';
import classes from './MenuEditApp.module.css';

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
