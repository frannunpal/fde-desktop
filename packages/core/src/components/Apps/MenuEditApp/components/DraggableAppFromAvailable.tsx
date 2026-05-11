import { type FC } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import { useDraggableItem } from '../../../../hooks/useDragDrop';
import AppIcon from '../../../Shared/AppIcon';
import { APPS } from '../../../../constants/apps';
import classes from '../MenuEditApp.module.css';

interface DraggableAppFromAvailableProps {
  app: (typeof APPS)[number];
  targetFolderId: string | null;
  onAdd: (appId: string, folderId: string) => void;
}

const DraggableAppFromAvailable: FC<DraggableAppFromAvailableProps> = ({
  app,
  targetFolderId,
  onAdd,
}) => {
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

export default DraggableAppFromAvailable;
