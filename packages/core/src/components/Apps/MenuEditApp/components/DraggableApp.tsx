import { type FC } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import { useDraggableItem } from '../../../../hooks/useDragDrop';
import AppIcon from '../../../Shared/AppIcon';
import { APPS } from '../../../../constants/apps';
import classes from '../MenuEditApp.module.css';

interface DraggableAppProps {
  app: (typeof APPS)[number];
  sourceId: string;
  onContextMenu?: (e: React.MouseEvent) => void;
}

const DraggableApp: FC<DraggableAppProps> = ({ app, sourceId, onContextMenu }) => {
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

export default DraggableApp;
