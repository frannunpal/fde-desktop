import { type FC, useState, useCallback } from 'react';
import { Stepper, Button, Group, Text, FileButton, Box, Paper } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import { useDesktopStore, fileSystem } from '@presentation/Store/desktopStore';
import { useOpenApp } from '@presentation/Hooks/useOpenApp';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { FolderPickerModal } from '@presentation/Components/Shared/FilePickerApp/FilePickerApp';
import DownloadProgress from '@presentation/Components/Shared/DownloadProgress/DownloadProgress';
import type { DownloadState } from '@presentation/Hooks/useDownload';
import { getAppIdForMime } from '@/Shared/Utils/getAppIdForMime';
import { formatBytes } from '@/Shared/Utils/formatBytes';
import classes from './UploaderApp.module.css';

interface UploadState {
  status: 'idle' | 'reading' | 'done' | 'error';
  progress: DownloadState;
  error?: string;
}

const UploaderApp: FC<WindowContentProps> = ({ window: win }) => {
  const { t } = useTranslation('apps');
  const createFileAsync = useDesktopStore(state => state.createFileAsync);
  const openApp = useOpenApp();

  const [activeStep, setActiveStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [folderSelected, setFolderSelected] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadStarted, setUploadStarted] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    status: 'idle',
    progress: { status: 'idle', loaded: 0, total: null, percent: null, error: null },
  });
  const [createdFileId, setCreatedFileId] = useState<string | null>(null);
  const uploadIcon = useFcIconElement('FcUpload', { size: 120 });
  const checkIconLg = useFcIconElement('FcCheckmark', { size: 64 });
  const checkIconSm = useFcIconElement('FcCheckmark', { size: 14 });
  const infoIcon = useFcIconElement('FcInfo', { size: 64 });

  const handleFileChange = useCallback((selectedFile: File | null) => {
    if (selectedFile) {
      setFile(selectedFile);
      setActiveStep(1);
    }
  }, []);

  const handleFolderSelect = useCallback((folderId: string | null) => {
    setSelectedFolderId(folderId);
    setFolderSelected(true);
    setPickerOpen(false);
    setActiveStep(2);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!file) return;

    console.log('[UploaderApp] Starting upload for file:', file.name, 'size:', file.size);

    setUploadStarted(true);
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

      console.log('[UploaderApp] Calling createFileAsync with folderId:', selectedFolderId);
      const createStart = Date.now();
      const createdFile = await createFileAsync(file.name, '', selectedFolderId, idbUrl);
      console.log(
        '[UploaderApp] createFileAsync completed in',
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

      await new Promise(resolve => setTimeout(resolve, 1000));

      setActiveStep(3);
    } catch (err) {
      console.error('[UploaderApp] Upload FAILED:', err);
      setUploadState(prev => ({
        ...prev,
        status: 'error',
        error: err instanceof Error ? err.message : 'Upload failed',
      }));

      await new Promise(resolve => setTimeout(resolve, 1000));

      setActiveStep(3);
    }
  }, [file, selectedFolderId, createFileAsync]);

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

  if (activeStep === 3) {
    return (
      <div className={classes.container}>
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
      </div>
    );
  }

  return (
    <div className={classes.container}>
      {uploadIcon && <div className={classes.backgroundIcon}>{uploadIcon}</div>}

      <Stepper active={activeStep} orientation="horizontal" size="sm" className={classes.stepper}>
        <Stepper.Step label={t('uploader.stepSelect')} description={t('uploader.clickToUpload')}>
          <FileButton accept="*" onChange={handleFileChange}>
            {props => (
              <Button {...props} size="sm" data-testid="uploader-select-file">
                {t('uploader.clickToUpload')}
              </Button>
            )}
          </FileButton>
        </Stepper.Step>

        <Stepper.Step
          label={t('uploader.stepDestination')}
          description={
            folderSelected ? (
              <Group gap={4} align="center" style={{ display: 'inline-flex' }}>
                {checkIconSm}
                <span>{t('uploader.folderSelected')}</span>
              </Group>
            ) : (
              t('uploader.selectDestination')
            )
          }
        >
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
            <Button size="xs" onClick={() => setActiveStep(2)} data-testid="uploader-skip-folder">
              {t('uploader.next', { defaultValue: 'Next' })}
            </Button>
          </Group>
          <Text size="xs" c="dimmed" mt="xs">
            {selectedFolderId
              ? `${t('uploader.uploadTo')}: ${useDesktopStore.getState().fsNodes.find(n => n.id === selectedFolderId)?.name || ''}`
              : t('uploader.uploadToRoot')}
          </Text>
        </Stepper.Step>

        <Stepper.Step label={t('uploader.stepUpload')} description={t('uploader.uploading')}>
          {!uploadStarted ? (
            <Box className={classes.readyContainer}>
              <Text size="sm" ta="center">
                {t('uploader.readyToUpload')}
              </Text>
              <Group justify="center">
                <Button size="sm" onClick={handleUpload} data-testid="uploader-upload">
                  {t('uploader.upload')}
                </Button>
              </Group>
            </Box>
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
