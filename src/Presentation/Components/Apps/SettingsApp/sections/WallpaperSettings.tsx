import { type FC, useCallback, useRef, useState } from 'react';
import { Button, TextInput, Group, SegmentedControl } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useResolvedUrl } from '@presentation/Hooks/useResolvedUrl';
import { FilePickerModal } from '@presentation/Components/Shared/FilePickerApp/FilePickerApp';
import SettingsSection from '@presentation/Components/Shared/SettingsSection/SettingsSection';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import defaultWallpaperSrc from '/Images/wallpaper.jpg';

const WallpaperSettings: FC = () => {
  const { t } = useTranslation('settings');
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const wallpaperModule = useSettingsStore(state => state.wallpaperModule);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperModule = useSettingsStore(state => state.setWallpaperModule);

  const [urlInput, setUrlInput] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resolvedWallpaper = useResolvedUrl(wallpaper ?? undefined);
  const previewSrc = resolvedWallpaper ?? defaultWallpaperSrc;

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = evt => {
        const result = evt.target?.result;
        if (typeof result === 'string') setWallpaper(result);
      };
      reader.readAsDataURL(file);
    },
    [setWallpaper],
  );

  const handleUrlApply = useCallback(() => {
    const trimmed = urlInput.trim();
    if (trimmed) setWallpaper(trimmed);
  }, [urlInput, setWallpaper]);

  const handleReset = useCallback(() => {
    setWallpaper(null);
    setUrlInput('');
  }, [setWallpaper]);

  const handleFsImageSelect = useCallback(
    (node: FileNode) => {
      const imageUrl = node.url
        ? node.url.startsWith('idb://')
          ? node.url
          : `${import.meta.env.BASE_URL}${node.url}`
        : null;
      if (imageUrl) {
        setWallpaper(imageUrl);
      }
      setPickerOpen(false);
    },
    [setWallpaper],
  );

  return (
    <SettingsSection title={t('wallpaper.title')}>
      <div>
        <TextInput
          label={t('wallpaper.wallpaperType')}
          size="sm"
          mb="xs"
          readOnly
          value={t('wallpaper.staticImage')}
        />
        <SegmentedControl
          value={wallpaperModule}
          onChange={setWallpaperModule}
          data={[{ value: 'default', label: t('wallpaper.staticImage') }]}
          fullWidth
        />
      </div>

      <img
        src={previewSrc}
        alt={t('wallpaper.wallpaperPreview')}
        style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 8 }}
      />

      <Group>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
          aria-label={t('wallpaper.uploadAria', { defaultValue: 'Upload wallpaper file' })}
        />
        <Button variant="light" onClick={() => setPickerOpen(true)}>
          {t('wallpaper.chooseFromImages')}
        </Button>
        <Button variant="light" onClick={() => fileInputRef.current?.click()}>
          {t('wallpaper.uploadFromDisk')}
        </Button>
        <Button variant="subtle" color="red" onClick={handleReset}>
          {t('wallpaper.resetToDefault')}
        </Button>
      </Group>

      <Group align="flex-end">
        <TextInput
          label={t('wallpaper.orEnterUrl')}
          placeholder="https://example.com/image.jpg"
          value={urlInput}
          onChange={e => setUrlInput(e.currentTarget.value)}
          style={{ flex: 1 }}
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
    </SettingsSection>
  );
};

export default WallpaperSettings;
