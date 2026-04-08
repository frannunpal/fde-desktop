import { type FC, useCallback } from 'react';
import { useSettingsStore } from '../../../../../stores/settingsStore';
import { GradientPicker } from '../../../../Shared/GradientPicker';

const GradientWallpaperModule: FC = () => {
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);

  const handleChange = useCallback(
    (css: string) => {
      setWallpaper(css);
    },
    [setWallpaper],
  );

  return <GradientPicker value={wallpaper ?? ''} onChange={handleChange} />;
};

export default GradientWallpaperModule;
