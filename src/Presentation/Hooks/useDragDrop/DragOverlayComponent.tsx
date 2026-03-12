import { type FC } from 'react';
import { DragOverlay, defaultDropAnimation } from '@dnd-kit/core';
import { Box, Text } from '@mantine/core';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import { useDragDropState } from './useDragDropState';
import { snapCenterToCursor } from './modifiers/snapCenterToCursor';
import classes from './DragOverlay.module.css';

export const DragOverlayComponent: FC = () => {
  const { activeItem } = useDragDropState();

  if (!activeItem) return null;

  return (
    <DragOverlay dropAnimation={defaultDropAnimation} modifiers={[snapCenterToCursor]}>
      <Box className={classes.dragOverlay}>
        <AppIcon
          fcIcon={activeItem.metadata?.fcIcon}
          iconUrl={activeItem.metadata?.iconUrl}
          fallback={activeItem.metadata?.icon}
          size={20}
        />
        <Text size="xs">{activeItem.name}</Text>
      </Box>
    </DragOverlay>
  );
};
