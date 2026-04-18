import { type FC } from 'react';
import { DragOverlay, defaultDropAnimation } from '@dnd-kit/core';
import { Box, Text } from '@mantine/core';
import AppIcon from '../../components/Shared/AppIcon';
import FileIcon from '../../components/Shared/FileIcon/FileIcon';
import { useDragDropState } from './useDragDropState';
import { snapCenterToCursor } from './modifiers/snapCenterToCursor';
import classes from './DragOverlay.module.css';

export const DragOverlayComponent: FC = () => {
  const { activeItem } = useDragDropState();

  if (!activeItem) return null;

  const isFile = activeItem.type === 'file';
  const isFolder = activeItem.type === 'folder';

  return (
    <DragOverlay dropAnimation={defaultDropAnimation} modifiers={[snapCenterToCursor]}>
      <Box className={classes.dragOverlay} data-testid="drag-overlay">
        {isFile || isFolder ? (
          <FileIcon type={isFolder ? 'folder' : 'file'} name={activeItem.name} size={20} />
        ) : (
          <AppIcon
            fcIcon={activeItem.metadata?.fcIcon}
            iconUrl={activeItem.metadata?.iconUrl}
            fallback={activeItem.metadata?.icon}
            size={20}
          />
        )}
        <Text size="xs">{activeItem.name}</Text>
      </Box>
    </DragOverlay>
  );
};
