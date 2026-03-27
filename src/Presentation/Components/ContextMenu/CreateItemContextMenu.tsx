import { type FC, useState } from 'react';
import { Menu, Modal, Button, Text, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import VscIcon from '@presentation/Components/Shared/VscIcon/VscIcon';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { fileSystem } from '@presentation/Store/desktopStore';
import type { DesktopSortMode } from '@/Shared/Utils/sortNodes';
import ContextMenuAnchor from './ContextMenuAnchor';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import { randomWindowPosition } from '@shared/Constants/Animations';

import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import type { FileNode } from '@/Shared/Interfaces/FileNode';

interface CreateItemContextMenuProps {
  owner: string;
  parentId: string | null;
  currentPath: string;
}

interface PendingPaste {
  node: FSNode;
  originalName: string;
}

const CreateItemContextMenu: FC<CreateItemContextMenuProps> = ({
  owner,
  parentId,
  currentPath,
}) => {
  const { t } = useTranslation('contextMenu');
  const contextMenu = useDesktopStore(state => state.contextMenu);
  const closeContextMenu = useDesktopStore(state => state.closeContextMenu);
  const copyToClipboard = useDesktopStore(state => state.copyToClipboard);
  const cutToClipboard = useDesktopStore(state => state.cutToClipboard);
  const clipboard = useDesktopStore(state => state.clipboard);
  const clearClipboard = useDesktopStore(state => state.clearClipboard);
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const addNotification = useDesktopStore(state => state.addNotification);
  const openWindow = useDesktopStore(state => state.openWindow);
  const desktopSortMode = useDesktopStore(state => state.desktopSortMode);
  const filesSortMode = useDesktopStore(state => state.filesSortMode);
  const setDesktopSortMode = useDesktopStore(state => state.setDesktopSortMode);
  const setFilesSortMode = useDesktopStore(state => state.setFilesSortMode);
  const setFsNodes = useDesktopStore(state => state.setFsNodes);
  const syncIcons = useDesktopStore(state => state.syncIcons);

  const currentSortMode = owner === 'files' ? filesSortMode : desktopSortMode;
  const handleSortMode = owner === 'files' ? setFilesSortMode : setDesktopSortMode;

  const [replaceConfirm, setReplaceConfirm] = useState<{
    opened: boolean;
    pending: PendingPaste | null;
  }>({
    opened: false,
    pending: null,
  });

  const [deleteConfirm, setDeleteConfirm] = useState<{
    opened: boolean;
    nodeId: string | null;
    nodeName: string;
  }>({ opened: false, nodeId: null, nodeName: '' });

  const isOpen = contextMenu.owner === owner;
  const targetNodeId = contextMenu.targetNodeId;
  const targetNode = targetNodeId ? fsNodes.find(n => n.id === targetNodeId) : undefined;

  const openCreateWindow = (mode: 'file' | 'folder') => {
    closeContextMenu();
    const { x, y } = randomWindowPosition();
    openWindow({
      title: mode === 'folder' ? t('createItem.folderTitle') : t('createItem.fileTitle'),
      content: 'createItem',
      icon: mode === 'folder' ? '📁' : '📄',
      fcIcon: mode === 'folder' ? 'FcNewFolder' : 'FcFile',
      x,
      y,
      width: 400,
      height: 300,
      minWidth: 350,
      minHeight: 250,
      canMaximize: false,
      alwaysOnTop: true,
      contentData: { mode, parentId, currentPath },
    });
  };

  const handleDelete = () => {
    if (targetNodeId && targetNode) {
      setDeleteConfirm({ opened: true, nodeId: targetNodeId, nodeName: targetNode.name });
    }
    closeContextMenu();
  };

  const handleDeleteConfirm = async (confirm: boolean) => {
    if (confirm && deleteConfirm.nodeId) {
      try {
        if (fileSystem.deleteAsync) {
          await fileSystem.deleteAsync(deleteConfirm.nodeId);
        } else {
          fileSystem.delete(deleteConfirm.nodeId);
        }
        setFsNodes(fileSystem.getAllNodes());
        syncIcons();
      } catch (error) {
        addNotification({
          id: `delete-error-${Date.now()}`,
          title: t('common:errors.deleteFailed'),
          message: error instanceof Error ? error.message : 'Unknown error',
          fcIcon: 'FcHighPriority',
        });
      }
    }
    setDeleteConfirm({ opened: false, nodeId: null, nodeName: '' });
  };

  const handleCut = () => {
    if (targetNode) cutToClipboard([targetNode]);
    closeContextMenu();
  };

  const handleCopy = () => {
    if (targetNode) copyToClipboard([targetNode]);
    closeContextMenu();
  };

  const findExistingNode = (name: string, parentFolderId: string | null): FSNode | undefined =>
    fsNodes.find(n => n.name === name && n.parentId === parentFolderId);

  const copyFolderRecursive = async (sourceFolder: FolderNode, targetParentId: string) => {
    let newFolder: FolderNode;
    if (fileSystem.createFolderAsync) {
      newFolder = await fileSystem.createFolderAsync(
        sourceFolder.name,
        targetParentId,
        sourceFolder.iconName,
        sourceFolder.iconColor,
      );
    } else {
      newFolder = fileSystem.createFolder(
        sourceFolder.name,
        targetParentId,
        sourceFolder.iconName,
        sourceFolder.iconColor,
      );
    }
    const children = fileSystem.getChildren(sourceFolder.id);

    for (const child of children) {
      if (child.type === 'folder') {
        await copyFolderRecursive(child as FolderNode, newFolder.id);
      } else {
        if (fileSystem.createFileAsync) {
          await fileSystem.createFileAsync(
            child.name,
            (child as FileNode).content || '',
            newFolder.id,
          );
        } else {
          fileSystem.createFile(child.name, (child as FileNode).content || '', newFolder.id);
        }
      }
    }
  };

  const executePaste = async (node: FSNode, replaceExisting: boolean) => {
    if (!parentId) return;

    if (clipboard.action === 'cut') {
      try {
        if (fileSystem.moveAsync) {
          await fileSystem.moveAsync(node.id, parentId);
        } else {
          fileSystem.move(node.id, parentId);
        }
        setFsNodes(fileSystem.getAllNodes());
        syncIcons();
      } catch (error) {
        addNotification({
          id: `move-error-${Date.now()}`,
          title: 'Move Failed',
          message: error instanceof Error ? error.message : 'Unknown error',
          fcIcon: 'FcHighPriority',
        });
        return;
      }
    } else if (clipboard.action === 'copy') {
      if (node.type === 'folder') {
        const existingFolder = findExistingNode(node.name, parentId);
        if (existingFolder && replaceExisting) {
          if (fileSystem.deleteAsync) {
            await fileSystem.deleteAsync(existingFolder.id);
          } else {
            fileSystem.delete(existingFolder.id);
          }
        }
        if (!existingFolder || replaceExisting) {
          await copyFolderRecursive(node as FolderNode, parentId);
          setFsNodes(fileSystem.getAllNodes());
          syncIcons();
        }
      } else if (node.type === 'file') {
        const existingFile = findExistingNode(node.name, parentId);
        if (existingFile && replaceExisting) {
          if (fileSystem.deleteAsync) {
            await fileSystem.deleteAsync(existingFile.id);
          } else {
            fileSystem.delete(existingFile.id);
          }
        }
        if (!existingFile || replaceExisting) {
          try {
            if (fileSystem.createFileAsync) {
              await fileSystem.createFileAsync(
                node.name,
                (node as FileNode).content || '',
                parentId,
              );
            } else {
              fileSystem.createFile(node.name, (node as FileNode).content || '', parentId);
            }
            setFsNodes(fileSystem.getAllNodes());
            syncIcons();
          } catch (error) {
            addNotification({
              id: `create-error-${Date.now()}`,
              title: 'Create File Failed',
              message: error instanceof Error ? error.message : 'Unknown error',
              fcIcon: 'FcHighPriority',
            });
          }
        }
      }
    }

    if (clipboard.action === 'cut') {
      clearClipboard();
    }
  };

  const handlePasteClick = async () => {
    if (clipboard.content.length === 0 || !parentId) return;

    const node = clipboard.content[0];
    const existingNode = findExistingNode(node.name, parentId);

    if (existingNode) {
      setReplaceConfirm({
        opened: true,
        pending: { node, originalName: node.name },
      });
    } else {
      await executePaste(node, false);
      closeContextMenu();
    }
  };

  const handleReplaceConfirm = (replace: boolean) => {
    if (replaceConfirm.pending) {
      executePaste(replaceConfirm.pending.node, replace);
    }
    setReplaceConfirm({ opened: false, pending: null });
    closeContextMenu();
  };

  const hasClipboardContent = clipboard.content.length > 0;
  const canPaste = hasClipboardContent && parentId !== null;

  const pasteLabel =
    clipboard.content.length > 1
      ? t('actions.pasteItems', { count: clipboard.content.length })
      : t('actions.paste');

  const handleSort = (mode: DesktopSortMode) => {
    handleSortMode(mode);
    closeContextMenu();
  };

  const sortOptions: Array<{ mode: DesktopSortMode; icon: string; label: string }> = [
    { mode: 'default', icon: 'FcDatabase', label: t('sort.default') },
    { mode: 'name-asc', icon: 'FcAlphabeticalSortingAz', label: t('sort.nameAsc') },
    { mode: 'name-desc', icon: 'FcAlphabeticalSortingZa', label: t('sort.nameDesc') },
    { mode: 'type', icon: 'FcFile', label: t('sort.byType') },
  ];

  return (
    <>
      <Menu
        opened={isOpen}
        onClose={closeContextMenu}
        closeOnClickOutside
        closeOnEscape
        closeOnItemClick
        withinPortal
        position="bottom-start"
      >
        <ContextMenuAnchor x={contextMenu.x} y={contextMenu.y} />
        <Menu.Dropdown>
          {targetNode ? (
            <>
              <Menu.Label>{targetNode.name}</Menu.Label>
              <Menu.Item leftSection={<VscIcon name="VscFiles" size={14} />} onClick={handleCut}>
                {t('actions.cut')}
              </Menu.Item>
              <Menu.Item leftSection={<VscIcon name="VscClippy" size={14} />} onClick={handleCopy}>
                {t('actions.copy')}
              </Menu.Item>
              {canPaste && (
                <Menu.Item
                  leftSection={<VscIcon name="VscCopy" size={14} />}
                  onClick={handlePasteClick}
                >
                  {pasteLabel}
                </Menu.Item>
              )}
              <Menu.Divider />
              <Menu.Item
                leftSection={<VscIcon name="VscTrash" size={14} />}
                color="red"
                onClick={handleDelete}
              >
                {t('actions.delete')}
              </Menu.Item>
            </>
          ) : (
            <>
              <Menu.Item
                leftSection={<VscIcon name="VscNewFolder" size={14} />}
                onClick={() => openCreateWindow('folder')}
              >
                {t('actions.createFolder')}
              </Menu.Item>
              <Menu.Item
                leftSection={<VscIcon name="VscNewFile" size={14} />}
                onClick={() => openCreateWindow('file')}
              >
                {t('actions.createFile')}
              </Menu.Item>
              {canPaste && (
                <>
                  <Menu.Divider />
                  <Menu.Item
                    leftSection={<VscIcon name="VscCopy" size={14} />}
                    onClick={handlePasteClick}
                  >
                    {pasteLabel}
                  </Menu.Item>
                </>
              )}
              {owner === 'desktop' || owner === 'files' ? (
                <>
                  <Menu.Divider />
                  <Menu.Label>{t('sort.title')}</Menu.Label>
                  {sortOptions.map(opt => (
                    <Menu.Item
                      key={opt.mode}
                      leftSection={<AppIcon fcIcon={opt.icon} size={14} />}
                      onClick={() => handleSort(opt.mode)}
                      style={currentSortMode === opt.mode ? { fontWeight: 600 } : undefined}
                      data-testid={
                        currentSortMode === opt.mode ? 'sort-option-selected' : undefined
                      }
                    >
                      {opt.label}
                    </Menu.Item>
                  ))}
                </>
              ) : null}
            </>
          )}
        </Menu.Dropdown>
      </Menu>
      <Modal
        opened={replaceConfirm.opened}
        onClose={() => handleReplaceConfirm(false)}
        title={<Text fw={600}>{t('common:messages.replaceFile')}</Text>}
        centered
        size="sm"
      >
        <Text size="sm" mb="md">
          {t('common:messages.replaceFileMessage', { name: replaceConfirm.pending?.originalName })}
        </Text>
        <Group justify="flex-end">
          <Button
            variant="default"
            size="sm"
            onClick={() => handleReplaceConfirm(false)}
            leftSection={<VscIcon name="VscClose" size={14} />}
          >
            {t('common:buttons.no')}
          </Button>
          <Button
            size="sm"
            onClick={() => handleReplaceConfirm(true)}
            leftSection={<VscIcon name="VscCheck" size={14} />}
          >
            {t('common:messages.yesReplace')}
          </Button>
        </Group>
      </Modal>
      <Modal
        opened={deleteConfirm.opened}
        onClose={() => handleDeleteConfirm(false)}
        title={<Text fw={600}>{t('deleteConfirm.title', { name: deleteConfirm.nodeName })}</Text>}
        centered
        size="sm"
      >
        <Text size="sm" mb="md">
          {t('deleteConfirm.message', { name: deleteConfirm.nodeName })}
        </Text>
        <Group justify="flex-end">
          <Button
            variant="default"
            size="sm"
            onClick={() => handleDeleteConfirm(false)}
            leftSection={<VscIcon name="VscClose" size={14} />}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button
            color="red"
            size="sm"
            onClick={() => handleDeleteConfirm(true)}
            leftSection={<VscIcon name="VscTrash" size={14} />}
          >
            {t('common:actions.delete')}
          </Button>
        </Group>
      </Modal>
    </>
  );
};

export default CreateItemContextMenu;
