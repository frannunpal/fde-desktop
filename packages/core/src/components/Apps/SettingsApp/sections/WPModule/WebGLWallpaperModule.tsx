import { type FC, useCallback } from 'react';
import { SegmentedControl, Slider, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../../stores/settingsStore';
import {
  WALLPAPER_SHADER_INTENSITY_MAX,
  WALLPAPER_SHADER_INTENSITY_MIN,
  WALLPAPER_SHADER_INTENSITY_STEP,
  WALLPAPER_SHADER_PRESETS,
  WALLPAPER_SHADER_SPEED_MAX,
  WALLPAPER_SHADER_SPEED_MIN,
  WALLPAPER_SHADER_SPEED_STEP,
} from '../../../../../constants/wallpaper';
import type { WallpaperShaderPreset } from '../../../../../interfaces/ISettingsState';
import WebGLWallpaperCanvas from '../../../../Desktop/WebGLWallpaperCanvas';

const WebGLWallpaperModule: FC = () => {
  const { t } = useTranslation('settings');
  const wallpaperShader = useSettingsStore(state => state.wallpaperShader);
  const wallpaperShaderSpeed = useSettingsStore(state => state.wallpaperShaderSpeed);
  const wallpaperShaderIntensity = useSettingsStore(state => state.wallpaperShaderIntensity);
  const setWallpaperShader = useSettingsStore(state => state.setWallpaperShader);
  const setWallpaperShaderSpeed = useSettingsStore(state => state.setWallpaperShaderSpeed);
  const setWallpaperShaderIntensity = useSettingsStore(state => state.setWallpaperShaderIntensity);

  const handlePresetChange = useCallback(
    (value: string) => setWallpaperShader(value as WallpaperShaderPreset),
    [setWallpaperShader],
  );

  return (
    <Stack gap="sm" data-testid="webgl-module">
      <div
        style={{
          position: 'relative',
          height: 140,
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        <WebGLWallpaperCanvas
          preset={wallpaperShader}
          speed={wallpaperShaderSpeed}
          intensity={wallpaperShaderIntensity}
        />
      </div>

      <Text size="sm" fw={500}>
        {t('wallpaper.shaderPreset')}
      </Text>
      <SegmentedControl
        value={wallpaperShader}
        onChange={handlePresetChange}
        data={WALLPAPER_SHADER_PRESETS.map(preset => ({
          value: preset,
          label: t(`wallpaper.shaderPresets.${preset}`),
        }))}
        fullWidth
      />

      <Slider
        label={t('wallpaper.shaderSpeed')}
        thumbLabel={t('wallpaper.shaderSpeed')}
        min={WALLPAPER_SHADER_SPEED_MIN}
        max={WALLPAPER_SHADER_SPEED_MAX}
        step={WALLPAPER_SHADER_SPEED_STEP}
        value={wallpaperShaderSpeed}
        onChange={setWallpaperShaderSpeed}
      />

      <Slider
        label={t('wallpaper.shaderIntensity')}
        thumbLabel={t('wallpaper.shaderIntensity')}
        min={WALLPAPER_SHADER_INTENSITY_MIN}
        max={WALLPAPER_SHADER_INTENSITY_MAX}
        step={WALLPAPER_SHADER_INTENSITY_STEP}
        value={wallpaperShaderIntensity}
        onChange={setWallpaperShaderIntensity}
      />
    </Stack>
  );
};

export default WebGLWallpaperModule;
