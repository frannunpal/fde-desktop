import { type FC } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import { useDraggableItem } from '../../../../hooks/useDragDrop';
import AppIcon from '../../../Shared/AppIcon';
import type { AppEntry } from '../../../../interfaces/IAppEntry';
import type { DropTargetType } from '../../../../hooks/useDragDrop/types';
import classes from './DraggableApp.module.css';

interface DraggableAppProps {
  app: AppEntry;
  sourceId: string;
  sourceType: DropTargetType;
  onContextMenu?: (e: React.MouseEvent) => void;
}

const DraggableApp: FC<DraggableAppProps> = ({ app, sourceId, sourceType, onContextMenu }) => {
  const { attributes, listeners, setNodeRef, isDragging, style } = useDraggableItem({
    item: {
      type: 'app',
      id: app.id,
      name: app.name,
      sourceId,
      sourceType,
      metadata: {
        fcIcon: app.fcIcon,
        iconUrl: app.iconUrl,
        icon: app.icon,
        iconColor: app.iconColor,
      },
    },
  });

  return (
    <UnstyledButton
      ref={setNodeRef}
      className={classes.appItem}
      style={style}
      onContextMenu={onContextMenu}
      {...attributes}
      {...listeners}
    >
      <AppIcon fcIcon={app.fcIcon} iconUrl={app.iconUrl} fallback={app.icon} size={20} />
      <Text size="xs">{app.name}</Text>
      {isDragging && <div className={classes.dragOverlay} />}
    </UnstyledButton>
  );
};

export default DraggableApp;
