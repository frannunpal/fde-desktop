import { useState, useCallback } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import { fileSystem } from '../stores/desktopStore';
import type { FSNode } from '../types/FileSystemTypes';
import type { FolderNode } from '../interfaces/FolderNode';
import type { FileNode } from '../interfaces/FileNode';

interface UseFileOperationsReturn {
  moveNode: (nodeId: string, targetFolderId: string | null) => Promise<boolean>;
  copyNode: (nodeId: string, targetFolderId: string | null) => Promise<boolean>;
  findExistingNode: (name: string, parentFolderId: string | null) => FSNode | undefined;
  replaceConfirm: {
    opened: boolean;
    pending: { node: FSNode; action: 'move' | 'copy'; targetFolderId: string | null } | null;
  };
  showReplaceConfirm: (
    node: FSNode,
    action: 'move' | 'copy',
    targetFolderId: string | null,
  ) => void;
  hideReplaceConfirm: () => void;
  handleReplaceConfirm: (replace: boolean) => Promise<boolean>;
}

async function resolveFileContent(node: FileNode): Promise<string> {
  if (node.content) return node.content;
  if (node.url) {
    const urlParams = new URLSearchParams(node.url.split('?')[1] ?? '');
    const path = urlParams.get('path');
    if (path) {
      try {
        return await fileSystem.readFile(path);
      } catch {
        return '';
      }
    }
  }
  return '';
}

async function copyFolderRecursive(
  sourceFolder: FolderNode,
  targetParentId: string | null,
): Promise<void> {
  const newFolder = await fileSystem.createFolder(
    sourceFolder.name,
    targetParentId,
    sourceFolder.iconName,
    sourceFolder.iconColor,
  );
  const children = fileSystem.getChildren(sourceFolder.id);

  for (const child of children) {
    if (child.type === 'folder') {
      await copyFolderRecursive(child as FolderNode, newFolder.id);
    } else {
      const content = await resolveFileContent(child as FileNode);
      await fileSystem.createFile(child.name, content, newFolder.id);
    }
  }
}

export function useFileOperations(): UseFileOperationsReturn {
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const setFsNodes = useDesktopStore(state => state.setFsNodes);
  const syncIcons = useDesktopStore(state => state.syncIcons);
  const addNotification = useDesktopStore(state => state.addNotification);

  const [replaceConfirm, setReplaceConfirm] = useState<{
    opened: boolean;
    pending: { node: FSNode; action: 'move' | 'copy'; targetFolderId: string | null } | null;
  }>({
    opened: false,
    pending: null,
  });

  const findExistingNode = useCallback(
    (name: string, parentFolderId: string | null): FSNode | undefined => {
      return fsNodes.find(n => n.name === name && n.parentId === parentFolderId);
    },
    [fsNodes],
  );

  const executeMoveOrCopy = useCallback(
    async (
      node: FSNode,
      targetFolderId: string | null,
      action: 'move' | 'copy',
      replaceExisting: boolean,
    ): Promise<boolean> => {
      if (targetFolderId === undefined) return false;

      if (action === 'move') {
        try {
          await fileSystem.move(node.id, targetFolderId);
          setFsNodes(fileSystem.getAllNodes());
          syncIcons();
          return true;
        } catch (error) {
          addNotification({
            id: `move-error-${Date.now()}`,
            title: 'Move Failed',
            message: error instanceof Error ? error.message : 'Unknown error',
            fcIcon: 'FcHighPriority',
          });
          return false;
        }
      }

      if (action === 'copy') {
        if (node.type === 'folder') {
          const existingFolder = findExistingNode(node.name, targetFolderId);
          if (existingFolder && replaceExisting) {
            await fileSystem.delete(existingFolder.id);
          }
          if (!existingFolder || replaceExisting) {
            await copyFolderRecursive(node as FolderNode, targetFolderId);
            setFsNodes(fileSystem.getAllNodes());
            syncIcons();
          }
          return true;
        }

        if (node.type === 'file') {
          const existingFile = findExistingNode(node.name, targetFolderId);
          if (existingFile && replaceExisting) {
            await fileSystem.delete(existingFile.id);
          }
          if (!existingFile || replaceExisting) {
            try {
              const content = await resolveFileContent(node as FileNode);
              await fileSystem.createFile(
                node.name,
                content,
                targetFolderId,
              );
              setFsNodes(fileSystem.getAllNodes());
              syncIcons();
              return true;
            } catch (error) {
              addNotification({
                id: `create-error-${Date.now()}`,
                title: 'Copy Failed',
                message: error instanceof Error ? error.message : 'Unknown error',
                fcIcon: 'FcHighPriority',
              });
              return false;
            }
          }
        }
      }

      return true;
    },
    [findExistingNode, setFsNodes, syncIcons, addNotification],
  );

  const moveNode = useCallback(
    async (nodeId: string, targetFolderId: string | null): Promise<boolean> => {
      const node = fsNodes.find(n => n.id === nodeId);
      if (!node || targetFolderId === undefined) return false;

      const existingNode = findExistingNode(node.name, targetFolderId);
      if (existingNode) {
        setReplaceConfirm({
          opened: true,
          pending: { node, action: 'move', targetFolderId },
        });
        return false;
      }

      return executeMoveOrCopy(node, targetFolderId, 'move', false);
    },
    [fsNodes, findExistingNode, executeMoveOrCopy],
  );

  const copyNode = useCallback(
    async (nodeId: string, targetFolderId: string | null): Promise<boolean> => {
      const node = fsNodes.find(n => n.id === nodeId);
      if (!node || targetFolderId === undefined) return false;

      const existingNode = findExistingNode(node.name, targetFolderId);
      if (existingNode) {
        setReplaceConfirm({
          opened: true,
          pending: { node, action: 'copy', targetFolderId },
        });
        return false;
      }

      return executeMoveOrCopy(node, targetFolderId, 'copy', false);
    },
    [fsNodes, findExistingNode, executeMoveOrCopy],
  );

  const showReplaceConfirm = useCallback(
    (node: FSNode, action: 'move' | 'copy', targetFolderId: string | null) => {
      setReplaceConfirm({
        opened: true,
        pending: { node, action, targetFolderId },
      });
    },
    [],
  );

  const hideReplaceConfirm = useCallback(() => {
    setReplaceConfirm({ opened: false, pending: null });
  }, []);

  const handleReplaceConfirm = useCallback(
    async (replace: boolean): Promise<boolean> => {
      if (!replaceConfirm.pending) return false;

      const { node, action, targetFolderId } = replaceConfirm.pending;
      const result = await executeMoveOrCopy(node, targetFolderId, action, replace);
      setReplaceConfirm({ opened: false, pending: null });
      return result;
    },
    [replaceConfirm.pending, executeMoveOrCopy],
  );

  return {
    moveNode,
    copyNode,
    findExistingNode,
    replaceConfirm,
    showReplaceConfirm,
    hideReplaceConfirm,
    handleReplaceConfirm,
  };
}
