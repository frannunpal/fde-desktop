import { type FC, useCallback } from 'react';
import { useSettingsStore } from '../../../../../stores/settingsStore';
import { GradientPicker, type GradientPickerValue } from '../../../../Shared/GradientPicker';

const GradientWallpaperModule: FC = () => {
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const wallpaperHasNoise = useSettingsStore(state => state.wallpaperHasNoise);
  const wallpaperNoiseOpacity = useSettingsStore(state => state.wallpaperNoiseOpacity);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperHasNoise = useSettingsStore(state => state.setWallpaperHasNoise);
  const setWallpaperNoiseOpacity = useSettingsStore(state => state.setWallpaperNoiseOpacity);

  const handleChange = useCallback(
    (data: GradientPickerValue) => {
      setWallpaper(data.wallpaperCSS);
      setWallpaperHasNoise(data.hasNoise);
      setWallpaperNoiseOpacity(data.noiseOpacity);
    },
    [setWallpaper, setWallpaperHasNoise, setWallpaperNoiseOpacity],
  );

  return (
    <GradientPicker
      value={wallpaper ?? ''}
      onChange={handleChange}
      hasNoiseInitial={wallpaperHasNoise}
      noiseOpacityInitial={wallpaperNoiseOpacity}
    />
  );
};

export default GradientWallpaperModule;
