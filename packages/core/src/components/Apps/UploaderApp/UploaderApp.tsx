import { type FC, useState, useCallback } from 'react';
import { Stepper, Button, Group, Text, FileButton, Box, Paper } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import type { FileNode } from '../../../interfaces/FileNode';
import { useDesktopStore } from '../../../stores/desktopStore';
import { fileSystem } from '../../../stores/desktopStore';
import { useOpenApp } from '../../../hooks/useOpenApp';
import { useFcIconElement } from '../../../hooks/useDynamicIcon';
import { FolderPickerModal } from '../../Shared/FilePickerApp/FilePickerApp';
import DownloadProgress from '../../Shared/DownloadProgress/DownloadProgress';
import type { DownloadState } from '../../../hooks/useDownload';
import { getAppIdForMime } from '../../../utils/getAppIdForMime';
import { formatBytes } from '../../../utils/formatBytes';
import classes from './UploaderApp.module.css';

interface UploadState {
  status: 'idle' | 'reading' | 'done' | 'error';
  progress: DownloadState;
  error?: string;
}

const UploaderApp: FC<WindowContentProps> = ({ window: win }) => {
  const { t } = useTranslation('apps');
  const createFile = useDesktopStore(state => state.createFile);
  const openApp = useOpenApp();

  const [activeStep, setActiveStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    status: 'idle',
    progress: { status: 'idle', loaded: 0, total: null, percent: null, error: null },
  });
  const [createdFileId, setCreatedFileId] = useState<string | null>(null);
  const uploadIcon = useFcIconElement('FcUpload', { size: 120 });
  const checkIconLg = useFcIconElement('FcCheckmark', { size: 64 });
  const infoIcon = useFcIconElement('FcInfo', { size: 64 });

  const handleFileChange = useCallback((selectedFile: File | null) => {
    if (selectedFile) {
      setFile(selectedFile);
    }
  }, []);

  const handleFolderSelect = useCallback((folderId: string | null) => {
    setSelectedFolderId(folderId);
    setPickerOpen(false);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!file) return;

    console.log('[UploaderApp] Starting upload for file:', file.name, 'size:', file.size);

    setActiveStep(1);
    setUploadState({
      status: 'reading',
      progress: { status: 'downloading', loaded: 0, total: file.size, percent: 0, error: null },
    });

    try {
      setUploadState(prev => ({
        ...prev,
        progress: {
          status: 'downloading',
          loaded: 0,
          total: file.size,
          percent: 0,
          error: null,
        },
      }));

      // Simulate progress for user feedback
      for (let i = 0; i <= 50; i += 10) {
        await new Promise(resolve => setTimeout(resolve, 50));
        setUploadState(prev => ({
          ...prev,
          progress: {
            status: 'downloading',
            loaded: Math.floor((file.size * i) / 100),
            total: file.size,
            percent: i,
            error: null,
          },
        }));
      }

      // Use hash-based deduplication via IndexedDBFileSystem
      console.log('[UploaderApp] Calling saveBlob...');
      const saveBlobStart = Date.now();
      const idbUrl = await fileSystem.saveBlob(file);
      console.log(
        '[UploaderApp] saveBlob completed in',
        Date.now() - saveBlobStart,
        'ms, url:',
        idbUrl,
      );

      setUploadState(prev => ({
        ...prev,
        progress: {
          status: 'downloading',
          loaded: Math.floor((file.size * 80) / 100),
          total: file.size,
          percent: 80,
          error: null,
        },
      }));

      console.log('[UploaderApp] Calling createFile with folderId:', selectedFolderId);
      const createStart = Date.now();
      const createdFile = await createFile(file.name, '', selectedFolderId, idbUrl);
      console.log(
        '[UploaderApp] createFile completed in',
        Date.now() - createStart,
        'ms, id:',
        createdFile.id,
      );

      setCreatedFileId(createdFile.id);

      setUploadState({
        status: 'done',
        progress: {
          status: 'done',
          loaded: file.size,
          total: file.size,
          percent: 100,
          error: null,
        },
      });
    } catch (err) {
      console.error('[UploaderApp] Upload FAILED:', err);
      setUploadState(prev => ({
        ...prev,
        status: 'error',
        error: err instanceof Error ? err.message : 'Upload failed',
      }));
    }
  }, [file, selectedFolderId, createFile]);

  const handleShowFile = useCallback(() => {
    if (!selectedFolderId) {
      openApp('files');
    } else {
      openApp('files', { contentData: { initialFolderId: selectedFolderId } });
    }
  }, [selectedFolderId, openApp]);

  const handleOpenFile = useCallback(() => {
    if (!createdFileId) return;
    const createdNode = useDesktopStore.getState().fsNodes.find(n => n.id === createdFileId);
    if (!createdNode || createdNode.type !== 'file') return;
    const fileNode = createdNode as FileNode;
    const result = getAppIdForMime(fileNode);
    if (result) {
      openApp(result.appId, { contentData: result.contentData });
    }
  }, [createdFileId, openApp]);

  if (!win) return null;

  const isSuccess = uploadState.status === 'done';
  const errorMessage = uploadState.error;

  return (
    <div className={classes.container}>
      {uploadIcon && <div className={classes.backgroundIcon}>{uploadIcon}</div>}

      <Stepper active={activeStep} orientation="horizontal" size="sm" className={classes.stepper}>
        <Stepper.Step label={t('uploader.stepConfig')} description={t('uploader.clickToUpload')}>
          <FileButton accept="*" onChange={handleFileChange}>
            {props => (
              <Button {...props} size="sm" data-testid="uploader-select-file">
                {t('uploader.clickToUpload')}
              </Button>
            )}
          </FileButton>

          {file && (
            <Box className={classes.fileInfo}>
              <Text size="sm" fw={500}>
                {file.name}
              </Text>
              <Text size="xs" c="dimmed">
                {formatBytes(file.size)}
              </Text>
            </Box>
          )}

          <Group mt="md">
            <Button
              variant="default"
              size="xs"
              onClick={() => setPickerOpen(true)}
              data-testid="uploader-select-folder"
            >
              {t('uploader.selectDestination')}
            </Button>
            <Button size="sm" onClick={handleUpload} data-testid="uploader-upload">
              {t('uploader.upload')}
            </Button>
          </Group>

          <Text size="xs" c="dimmed" mt="xs">
            {selectedFolderId
              ? `${t('uploader.uploadTo')}: ${useDesktopStore.getState().fsNodes.find(n => n.id === selectedFolderId)?.name || ''}`
              : t('uploader.uploadToRoot')}
          </Text>
        </Stepper.Step>

        <Stepper.Step label={t('uploader.stepProgress')} description={t('uploader.uploading')}>
          {uploadState.status === 'done' || uploadState.status === 'error' ? (
            <Paper shadow="sm" className={classes.resultPaper}>
              <Box className={classes.resultIcon}>{isSuccess ? checkIconLg : infoIcon}</Box>
              <Text size="lg" fw={500} ta="center">
                {isSuccess
                  ? t('uploader.uploadComplete')
                  : `${t('uploader.uploadFailed')}: ${errorMessage}`}
              </Text>
              {isSuccess && (
                <Group mt="md" justify="center">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleShowFile}
                    data-testid="uploader-show-file"
                  >
                    {t('uploader.showFile')}
                  </Button>
                  <Button size="sm" onClick={handleOpenFile} data-testid="uploader-open-file">
                    {t('uploader.openFile')}
                  </Button>
                </Group>
              )}
            </Paper>
          ) : (
            <DownloadProgress
              state={uploadState.progress}
              ariaLabel={t('uploader.uploadProgress')}
            />
          )}
        </Stepper.Step>
      </Stepper>

      <FolderPickerModal
        opened={pickerOpen}
        onConfirm={handleFolderSelect}
        onCancel={() => setPickerOpen(false)}
      />
    </div>
  );
};

export default UploaderApp;
