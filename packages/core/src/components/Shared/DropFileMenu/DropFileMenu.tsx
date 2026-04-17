import { type FC, useEffect } from 'react';
import { Menu, Modal, Button, Text, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import VscIcon from '../VscIcon';
import type { FSNode } from '../../../types/FileSystemTypes';
import { useFileOperations } from '../../../hooks/useFileOperations';
import ContextMenuAnchor from '../../ContextMenu/ContextMenuAnchor';

interface DropFileMenuProps {
  opened: boolean;
  position: { x: number; y: number };
  sourceNode: FSNode | null;
  sourcePath: string;
  targetFolderId: string | null;
  targetPath: string;
  onClose: () => void;
}

const DropFileMenu: FC<DropFileMenuProps> = ({
  opened,
  position,
  sourceNode,
  sourcePath,
  targetFolderId,
  targetPath,
  onClose,
}) => {
  const { t } = useTranslation(['contextMenu', 'window']);

  const {
    moveNode,
    copyNode,
    findExistingNode,
    replaceConfirm,
    showReplaceConfirm,
    hideReplaceConfirm,
    handleReplaceConfirm,
  } = useFileOperations();

  useEffect(() => {
    if (!opened) {
      hideReplaceConfirm();
    }
  }, [opened, hideReplaceConfirm]);

  const handleMove = async () => {
    if (!sourceNode || targetFolderId === undefined) return;

    const existingNode = findExistingNode(sourceNode.name, targetFolderId);
    if (existingNode) {
      showReplaceConfirm(existingNode, 'move', targetFolderId);
      return;
    }

    const success = await moveNode(sourceNode.id, targetFolderId);
    if (success) onClose();
  };

  const handleCopy = async () => {
    if (!sourceNode || targetFolderId === undefined) return;

    const existingNode = findExistingNode(sourceNode.name, targetFolderId);
    if (existingNode) {
      showReplaceConfirm(existingNode, 'copy', targetFolderId);
      return;
    }

    const success = await copyNode(sourceNode.id, targetFolderId);
    if (success) onClose();
  };

  const handleReplaceMove = async (replace: boolean) => {
    await handleReplaceConfirm(replace);
    onClose();
  };

  if (!sourceNode) return null;

  return (
    <>
      <Menu
        opened={opened && !replaceConfirm.opened}
        onClose={replaceConfirm.opened ? undefined : onClose}
        closeOnClickOutside
        closeOnEscape
        closeOnItemClick={false}
        withinPortal
        position="bottom-start"
      >
        <ContextMenuAnchor x={position.x} y={position.y} />
        <Menu.Dropdown data-testid="drop-file-menu">
          <Menu.Label data-testid="drop-file-menu-label">
            {t('window:dropMenu.movePrompt', { name: sourceNode.name })}
          </Menu.Label>
          <Text size="xs" c="dimmed" px="sm" mb="xs" data-testid="drop-file-menu-paths">
            {t('window:dropMenu.from')} {sourcePath}
            <br />
            {t('window:dropMenu.to')} {targetPath}
          </Text>
          <Menu.Item
            leftSection={<VscIcon name="VscFiles" size={14} />}
            onClick={handleMove}
            data-testid="drop-file-menu-move"
          >
            {t('window:dropMenu.move')}
          </Menu.Item>
          <Menu.Item
            leftSection={<VscIcon name="VscClippy" size={14} />}
            onClick={handleCopy}
            data-testid="drop-file-menu-copy"
          >
            {t('window:dropMenu.copy')}
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item
            leftSection={<VscIcon name="VscClose" size={14} />}
            onClick={onClose}
            data-testid="drop-file-menu-cancel"
          >
            {t('window:dropMenu.cancel')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>

      <Modal
        opened={replaceConfirm.opened}
        onClose={() => handleReplaceMove(false)}
        title={<Text fw={600}>{t('common:messages.replaceFile')}</Text>}
        centered
        size="sm"
        data-testid="replace-file-modal"
      >
        <Text size="sm" mb="md">
          {t('common:messages.replaceFileMessage', { name: replaceConfirm.pending?.node.name })}
        </Text>
        <Group justify="flex-end">
          <Button
            variant="default"
            size="sm"
            onClick={() => handleReplaceMove(false)}
            leftSection={<VscIcon name="VscClose" size={14} />}
          >
            {t('common:buttons.no')}
          </Button>
          <Button
            size="sm"
            onClick={() => handleReplaceMove(true)}
            leftSection={<VscIcon name="VscCheck" size={14} />}
          >
            {t('common:messages.yesReplace')}
          </Button>
        </Group>
      </Modal>
    </>
  );
};

export default DropFileMenu;
