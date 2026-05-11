import { type FC } from 'react';
import { Box, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDragDropState, useDroppableArea, ACCEPTED_TYPES } from '../../../../hooks/useDragDrop';
import { useDesktopStore } from '../../../../stores/desktopStore';
import { APPS } from '../../../../constants/apps';
import DraggableAppFromAvailable from './DraggableAppFromAvailable';
import classes from '../MenuEditApp.module.css';

interface AvailableAppsProps {
  customFolderId: string | null;
}

const AvailableApps: FC<AvailableAppsProps> = ({ customFolderId }) => {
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

export default AvailableApps;
