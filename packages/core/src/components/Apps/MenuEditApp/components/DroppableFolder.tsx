import { type FC } from 'react';
import { Box } from '@mantine/core';
import { useDroppableArea } from '../../../../hooks/useDragDrop';
import type { LauncherFolder } from '../../../../domain/entities/LauncherFolder';
import { ACCEPTED_TYPES } from '../../../../hooks/useDragDrop/constants';
import type { ReactNode } from 'react';
import classes from './DroppableFolder.module.css';

interface DroppableFolderProps {
  folder: LauncherFolder;
  children: ReactNode;
}

const DroppableFolder: FC<DroppableFolderProps> = ({ folder, children }) => {
  const { setNodeRef, isOver, active } = useDroppableArea({
    target: {
      type: 'launcher-folder',
      id: folder.id,
      name: folder.name,
      accepts: ACCEPTED_TYPES['launcher-folder'],
    },
    disabled: folder.isPredefined,
  });

  return (
    <Box
      ref={setNodeRef}
      className={classes.folderContainer}
      data-is-over={isOver && active?.type === 'app' ? 'true' : undefined}
      data-droppable-id={folder.id}
    >
      {children}
    </Box>
  );
};

export default DroppableFolder;
