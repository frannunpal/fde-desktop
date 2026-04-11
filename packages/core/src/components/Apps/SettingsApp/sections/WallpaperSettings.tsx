import { type FC, useCallback, useRef } from 'react';
import { Button, SegmentedControl } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../stores/settingsStore';
import { DEFAULT_GRADIENT_CSS, DEFAULT_WALLPAPER_URL } from '../../../../constants/wallpaper';
import { isCSSGradient } from '../../../../utils/gradient';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import StaticWallpaperModule from './WPModule/StaticWallpaperModule';
import GradientWallpaperModule from './WPModule/GradientWallpaperModule';

const WallpaperSettings: FC = () => {
  const { t } = useTranslation('settings');
  const wallpaperModule = useSettingsStore(state => state.wallpaperModule);
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperModule = useSettingsStore(state => state.setWallpaperModule);

  const lastStaticWallpaperRef = useRef<string>('');

  const handleModuleChange = useCallback(
    (module: string) => {
      if (module === 'gradient') {
        if (!isCSSGradient(wallpaper ?? '')) {
          lastStaticWallpaperRef.current = wallpaper ?? '';
        }
        setWallpaper(DEFAULT_GRADIENT_CSS);
      } else {
        const previousImage = lastStaticWallpaperRef.current || DEFAULT_WALLPAPER_URL;
        setWallpaper(previousImage);
      }
      setWallpaperModule(module);
    },
    [wallpaper, setWallpaper, setWallpaperModule],
  );

  const handleReset = useCallback(() => {
    setWallpaper(DEFAULT_GRADIENT_CSS);
    setWallpaperModule('gradient');
  }, [setWallpaper, setWallpaperModule]);

  return (
    <SettingsSection title={t('wallpaper.title')}>
      <div>
        <SegmentedControl
          value={wallpaperModule}
          onChange={handleModuleChange}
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
