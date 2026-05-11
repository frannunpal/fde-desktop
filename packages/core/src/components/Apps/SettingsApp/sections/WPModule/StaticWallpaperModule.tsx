import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { Button, TextInput, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../../stores/settingsStore';
import { useResolvedUrl } from '../../../../../hooks/useResolvedUrl';
import { FilePickerModal } from '../../../../Shared/FilePickerApp/FilePickerApp';
import { fileSystem } from '../../../../../stores/desktopStore';
import { isCSSGradient } from '../../../../../utils/gradient';
import { DEFAULT_WALLPAPER_URL } from '../../../../../constants/wallpaper';
import type { FileNode } from '../../../../../interfaces/FileNode';
import classes from '../../SettingsApp.module.css';

const StaticWallpaperModule: FC = () => {
  const { t } = useTranslation('settings');
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperModule = useSettingsStore(state => state.setWallpaperModule);

  const [urlInput, setUrlInput] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);
  const resolvedWallpaper = useResolvedUrl(wallpaper ?? undefined);

  // Cleanup mountedRef on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // When in 'default' (static image) mode, always show an image
  // If the wallpaper is a CSS gradient (from previous state), show the default wallpaper instead
  const isGradient = wallpaper !== null && isCSSGradient(wallpaper);
  const imgSrc = isGradient ? DEFAULT_WALLPAPER_URL : (resolvedWallpaper ?? DEFAULT_WALLPAPER_URL);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const idbUrl = await fileSystem.saveBlob(file);
        if (mountedRef.current) {
          setWallpaper(idbUrl);
          setWallpaperModule('default');
        }
      } catch (err) {
        console.error('[StaticWallpaperModule] Failed to save wallpaper:', err);
      }
    },
    [setWallpaper, setWallpaperModule],
  );

  const handleUrlApply = useCallback(() => {
    const trimmed = urlInput.trim();
    if (trimmed) {
      setWallpaper(trimmed);
      setWallpaperModule('default');
    }
  }, [urlInput, setWallpaper, setWallpaperModule]);

  const handleFsImageSelect = useCallback(
    (node: FileNode) => {
      const imageUrl = node.url
        ? node.url.startsWith('idb://')
          ? node.url
          : `${import.meta.env.BASE_URL}${node.url}`
        : null;
      if (imageUrl) {
        setWallpaper(imageUrl);
        setWallpaperModule('default');
      }
      setPickerOpen(false);
    },
    [setWallpaper, setWallpaperModule],
  );

  return (
    <>
      <img src={imgSrc} alt={t('wallpaper.wallpaperPreview')} className={classes.previewImage} />

      <Group>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className={classes.hiddenInput}
          onChange={handleFileChange}
          aria-label={t('wallpaper.uploadAria', { defaultValue: 'Upload wallpaper file' })}
        />
        <Button variant="light" onClick={() => setPickerOpen(true)}>
          {t('wallpaper.chooseFromImages')}
        </Button>
        <Button variant="light" onClick={() => fileInputRef.current?.click()}>
          {t('wallpaper.uploadFromDisk')}
        </Button>
      </Group>

      <Group align="flex-end">
        <TextInput
          label={t('wallpaper.orEnterUrl')}
          placeholder="https://example.com/image.jpg"
          value={urlInput}
          onChange={e => setUrlInput(e.currentTarget.value)}
          className={classes.urlInput}
        />
        <Button onClick={handleUrlApply} disabled={!urlInput.trim()}>
          {t('common:actions.apply')}
        </Button>
      </Group>

      <FilePickerModal
        opened={pickerOpen}
        acceptedMimeTypes={['image/*']}
        onConfirm={handleFsImageSelect}
        onCancel={() => setPickerOpen(false)}
      />
    </>
  );
};

export default StaticWallpaperModule;
