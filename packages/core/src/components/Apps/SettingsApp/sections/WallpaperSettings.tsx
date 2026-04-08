import { type FC, useCallback } from 'react';
import { Button, SegmentedControl } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../stores/settingsStore';
import { DEFAULT_GRADIENT_CSS } from '../../../../constants/wallpaper';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import StaticWallpaperModule from './WPModule/StaticWallpaperModule';
import GradientWallpaperModule from './WPModule/GradientWallpaperModule';

const WallpaperSettings: FC = () => {
  const { t } = useTranslation('settings');
  const wallpaperModule = useSettingsStore(state => state.wallpaperModule);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperModule = useSettingsStore(state => state.setWallpaperModule);

  const handleReset = useCallback(() => {
    setWallpaper(DEFAULT_GRADIENT_CSS);
    setWallpaperModule('gradient');
  }, [setWallpaper, setWallpaperModule]);

  return (
    <SettingsSection title={t('wallpaper.title')}>
      <div>
        <SegmentedControl
          value={wallpaperModule}
          onChange={setWallpaperModule}
          data={[
            { value: 'default', label: t('wallpaper.staticImage') },
            { value: 'gradient', label: t('wallpaper.gradient') ?? 'Gradient' },
          ]}
          fullWidth
        />
      </div>

      {wallpaperModule === 'gradient' ? <GradientWallpaperModule /> : <StaticWallpaperModule />}

      <Button color="red" onClick={handleReset}>
        {t('wallpaper.resetToDefault')}
      </Button>
    </SettingsSection>
  );
};

export default WallpaperSettings;
