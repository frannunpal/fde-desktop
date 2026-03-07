import { type FC, useCallback, useState } from 'react';
import { Text, Button, Group, UnstyledButton, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import { sortNodes } from '@/Shared/Utils/sortNodes';
import FileIcon from '@presentation/Components/Apps/FilesApp/components/FileIcon';
import {
  FolderBreadcrumbs,
  FolderSidebar,
  FolderGrid,
  PickerModal,
} from '@presentation/Components/Shared/FolderPicker';
import classes from './FilePickerApp.module.css';

export interface FilePickerAppProps {
  acceptedMimeTypes?: string[];
  onConfirm: (node: FileNode) => void;
  onCancel: () => void;
}

export interface FolderPickerAppProps {
  onConfirm: (folderId: string | null) => void;
  onCancel: () => void;
}

export interface FolderPickerModalProps extends FolderPickerAppProps {
  opened: boolean;
}

const FilePickerApp: FC<FilePickerAppProps> = ({ acceptedMimeTypes, onConfirm, onCancel }) => {
  const { t } = useTranslation('window');
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<FileNode | null>(null);

  const currentNodes =
    currentFolderId === null
      ? fsNodes.filter(n => n.parentId === null)
      : fsNodes.filter(n => n.parentId === currentFolderId);

  const visibleNodes = currentNodes.filter(n => {
    if (n.type === 'folder') return true;
    const file = n as FileNode;
    if (!acceptedMimeTypes || acceptedMimeTypes.length === 0) return true;
    return acceptedMimeTypes.some(
      accepted =>
        file.mimeType === accepted ||
        (accepted.endsWith('/*') && file.mimeType?.startsWith(accepted.slice(0, -1))),
    );
  });

  const handleNavigate = useCallback((id: string | null) => {
    setCurrentFolderId(id);
    setSelectedNode(null);
  }, []);

  const handleItemClick = useCallback((node: FSNode) => {
    if (node.type === 'file') {
      setSelectedNode(node as FileNode);
    }
  }, []);

  const handleItemDoubleClick = useCallback(
    (node: FSNode) => {
      if (node.type === 'folder') {
        handleNavigate(node.id);
      } else {
        onConfirm(node as FileNode);
      }
    },
    [handleNavigate, onConfirm],
  );

  return (
    <div className={classes.root}>
      <FolderBreadcrumbs
        currentFolderId={currentFolderId}
        fsNodes={fsNodes}
        onNavigate={handleNavigate}
      />

      <div className={classes.body}>
        <FolderSidebar
          currentFolderId={currentFolderId}
          fsNodes={fsNodes}
          onNavigate={handleNavigate}
        />

        <main className={classes.content}>
          {visibleNodes.length === 0 ? (
            <div className={classes.empty}>
              <Text size="sm" c="dimmed">
                {currentNodes.length === 0
                  ? t('common:messages.folderEmpty')
                  : t('common:messages.noMatchingFiles')}
              </Text>
            </div>
          ) : (
            <div
              className={classes.grid}
              role="listbox"
              aria-label={t('fileDialog.filesAria', { ns: 'common' })}
            >
              {sortNodes(visibleNodes).map(node => {
                const isSelected = selectedNode?.id === node.id;
                return (
                  <UnstyledButton
                    key={node.id}
                    className={classes.item}
                    data-selected={isSelected || undefined}
                    data-type={node.type}
                    onClick={() => handleItemClick(node)}
                    onDoubleClick={() => handleItemDoubleClick(node)}
                    aria-label={
                      node.type === 'folder'
                        ? t('fileDialog.openFolder', { name: node.name, ns: 'window' })
                        : t('fileDialog.selectFile', { name: node.name, ns: 'window' })
                    }
                    aria-selected={node.type === 'file' ? isSelected : undefined}
                    role="option"
                  >
                    <div className={classes.icon}>
                      <FileIcon
                        type={node.type}
                        name={node.name}
                        folderNode={node.type === 'folder' ? (node as FolderNode) : undefined}
                        size={32}
                      />
                    </div>
                    <Text size="xs" className={classes.name} truncate>
                      {node.name}
                    </Text>
                  </UnstyledButton>
                );
              })}
            </div>
          )}
        </main>
      </div>

      <div className={classes.actionBar}>
        <Text size="xs" c="dimmed" truncate className={classes.selectedLabel}>
          {selectedNode ? selectedNode.name : t('common:messages.noFileSelected')}
        </Text>
        <Group gap="xs">
          <Button
            variant="default"
            size="xs"
            onClick={onCancel}
            aria-label={t('filePicker.cancelAria', { ns: 'common' })}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button
            size="xs"
            disabled={!selectedNode}
            onClick={() => selectedNode && onConfirm(selectedNode)}
            aria-label={t('filePicker.openSelectedAria', { ns: 'common' })}
          >
            {t('common:actions.open')}
          </Button>
        </Group>
      </div>
    </div>
  );
};

export interface FilePickerModalProps extends FilePickerAppProps {
  opened: boolean;
}

export const FilePickerModal: FC<FilePickerModalProps> = ({ opened, ...pickerProps }) => {
  if (!opened) return null;
  return (
    <PickerModal opened={opened} ariaLabelKey="fileDialog.openFile">
      <FilePickerApp {...pickerProps} />
    </PickerModal>
  );
};

export interface FileSaveResult {
  parentId: string | null;
  name: string;
}

export interface FileSaveAppProps {
  initialName?: string;
  onConfirm: (result: FileSaveResult) => void;
  onCancel: () => void;
}

const FileSaveApp: FC<FileSaveAppProps> = ({
  initialName = 'untitled.md',
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation('window');
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [fileName, setFileName] = useState(initialName);

  const handleNavigate = useCallback((id: string | null) => {
    setCurrentFolderId(id);
  }, []);

  const handleSave = useCallback(() => {
    const trimmed = fileName.trim();
    if (!trimmed) return;
    onConfirm({
      parentId: currentFolderId,
      name: trimmed.endsWith('.md') ? trimmed : `${trimmed}.md`,
    });
  }, [fileName, currentFolderId, onConfirm]);

  return (
    <div className={classes.root}>
      <FolderBreadcrumbs
        currentFolderId={currentFolderId}
        fsNodes={fsNodes}
        onNavigate={handleNavigate}
      />

      <div className={classes.body}>
        <FolderSidebar
          currentFolderId={currentFolderId}
          fsNodes={fsNodes}
          onNavigate={handleNavigate}
        />

        <main className={classes.content}>
          <FolderGrid
            currentFolderId={currentFolderId}
            fsNodes={fsNodes}
            onNavigate={handleNavigate}
          />
        </main>
      </div>

      <div className={classes.saveActionBar}>
        <TextInput
          size="xs"
          placeholder={t('fileDialog.filename')}
          value={fileName}
          onChange={e => setFileName(e.currentTarget.value)}
          onKeyDown={e => e.key === 'Enter' && handleSave()}
          aria-label={t('filePicker.fileNameAria', { ns: 'common' })}
          className={classes.fileNameInput}
        />
        <Group gap="xs" style={{ flexShrink: 0 }}>
          <Button
            variant="default"
            size="xs"
            onClick={onCancel}
            aria-label={t('filePicker.cancelAria', { ns: 'common' })}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button
            size="xs"
            disabled={!fileName.trim()}
            onClick={handleSave}
            aria-label={t('fileDialog.saveFile')}
          >
            {t('common:actions.save')}
          </Button>
        </Group>
      </div>
    </div>
  );
};

export interface FileSaveModalProps extends FileSaveAppProps {
  opened: boolean;
}

export const FileSaveModal: FC<FileSaveModalProps> = ({ opened, ...saveProps }) => {
  if (!opened) return null;
  return (
    <PickerModal opened={opened} ariaLabelKey="fileDialog.saveFile">
      <FileSaveApp {...saveProps} />
    </PickerModal>
  );
};

const FolderPickerApp: FC<FolderPickerAppProps> = ({ onConfirm, onCancel }) => {
  const { t } = useTranslation('window');
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  const handleNavigate = useCallback((id: string | null) => {
    setCurrentFolderId(id);
  }, []);

  const handleConfirm = useCallback(() => {
    onConfirm(currentFolderId);
  }, [currentFolderId, onConfirm]);

  return (
    <div className={classes.root}>
      <FolderBreadcrumbs
        currentFolderId={currentFolderId}
        fsNodes={fsNodes}
        onNavigate={handleNavigate}
      />

      <div className={classes.body}>
        <FolderSidebar
          currentFolderId={currentFolderId}
          fsNodes={fsNodes}
          onNavigate={handleNavigate}
        />

        <main className={classes.content}>
          <FolderGrid
            currentFolderId={currentFolderId}
            fsNodes={fsNodes}
            onNavigate={handleNavigate}
          />
        </main>
      </div>

      <div className={classes.actionBar}>
        <Text size="xs" c="dimmed" truncate className={classes.selectedLabel}>
          {currentFolderId === null
            ? t('common:labels.home')
            : (fsNodes.find(n => n.id === currentFolderId)?.name ?? '')}
        </Text>
        <Group gap="xs">
          <Button
            variant="default"
            size="xs"
            onClick={onCancel}
            aria-label={t('filePicker.cancelAria', { ns: 'common' })}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button size="xs" onClick={handleConfirm} aria-label={t('fileDialog.selectFolder')}>
            {t('common:actions.select')}
          </Button>
        </Group>
      </div>
    </div>
  );
};

export const FolderPickerModal: FC<FolderPickerModalProps> = ({ opened, ...pickerProps }) => {
  if (!opened) return null;
  return (
    <PickerModal opened={opened} ariaLabelKey="fileDialog.selectFolder">
      <FolderPickerApp {...pickerProps} />
    </PickerModal>
  );
};

export default FilePickerApp;
