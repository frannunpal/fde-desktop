import { type FC } from 'react';
import { Group, ActionIcon, Tooltip } from '@mantine/core';
import { useFcIconElement } from '@fde-desktop/fde-core';
import { useInkStoryPersistStore } from '../Presentation/Stores/inkStoryStore';

export const InkChatAppMenuBar: FC = () => {
  const resetIcon = useFcIconElement('FcRefresh', { size: 16 });
  const reset = useInkStoryPersistStore(s => s.clearStoryState);

  return (
    <Group gap="xs" align="center">
      <Tooltip label="Reset story">
        <ActionIcon variant="light" color="red" onClick={reset} size="lg">
          {resetIcon}
        </ActionIcon>
      </Tooltip>
    </Group>
  );
};
