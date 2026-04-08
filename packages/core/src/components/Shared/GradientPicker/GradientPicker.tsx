import { type FC, useState, useCallback, useEffect, useMemo } from 'react';
import { Button, Group, SegmentedControl, Slider, Stack, Text, Select } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import ColorPicker from '../ColorPicker/ColorPicker';
import { getPresets, SUNSET_CONFIG } from './gradientPresets';
import { buildGradientCSS, parseGradientCSS, type GradientConfig } from '../../../utils/gradient';

export interface GradientPickerProps {
  value: string;
  onChange: (css: string) => void;
}

const GradientPicker: FC<GradientPickerProps> = ({ value, onChange }) => {
  const { t } = useTranslation('settings');
  const presets = useMemo(() => getPresets(), []);

  const [config, setConfig] = useState<GradientConfig>(() => {
    if (value) {
      const parsed = parseGradientCSS(value);
      if (parsed) return parsed;
    }
    return SUNSET_CONFIG;
  });

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  useEffect(() => {
    const css = buildGradientCSS(config);
    onChange(css);
  }, [config, onChange]);

  const handleChange = useCallback((partial: Partial<GradientConfig>) => {
    setConfig(prev => ({ ...prev, ...partial }));
    setSelectedPreset(null);
  }, []);

  const handleAddColor = useCallback(() => {
    if (config.colors.length >= 5) return;
    const newColors = [...config.colors];
    const lastColor = newColors[newColors.length - 1];
    newColors.push({ color: '#ffffff', position: lastColor.position });
    handleChange({ colors: newColors });
  }, [config.colors, handleChange]);

  const handleRemoveColor = useCallback(
    (index: number) => {
      if (config.colors.length <= 2) return;
      const newColors = config.colors.filter((_, i) => i !== index);
      handleChange({ colors: newColors });
    },
    [config.colors, handleChange],
  );

  const handleColorChange = useCallback(
    (index: number, color: string) => {
      const newColors = [...config.colors];
      newColors[index] = { ...newColors[index], color };
      handleChange({ colors: newColors });
    },
    [config.colors, handleChange],
  );

  const handlePositionChange = useCallback(
    (index: number, position: number) => {
      const newColors = [...config.colors];
      newColors[index] = { ...newColors[index], position };
      handleChange({ colors: newColors });
    },
    [config.colors, handleChange],
  );

  const handlePresetChange = useCallback(
    (presetName: string | null) => {
      if (!presetName) return;
      const preset = presets.find(p => p.name === presetName);
      if (preset) {
        setConfig(preset.config);
        setSelectedPreset(presetName);
      }
    },
    [presets],
  );

  return (
    <Stack gap="md" style={{ overflow: 'hidden' }}>
      <SegmentedControl
        value={config.type}
        onChange={v => handleChange({ type: v as GradientConfig['type'] })}
        data={[
          { value: 'linear', label: t('wallpaper.linear') ?? 'Linear' },
          { value: 'radial', label: t('wallpaper.radial') ?? 'Radial' },
          { value: 'conic', label: t('wallpaper.conic') ?? 'Conic' },
        ]}
        aria-label={t('wallpaper.gradientType')}
      />

      {config.type === 'linear' && (
        <Stack gap="l">
          <Text size="sm" fw={500}>
            {t('wallpaper.angle')}
          </Text>
          <Slider
            value={config.angle ?? 0}
            onChange={angle => handleChange({ angle })}
            min={0}
            max={360}
            step={1}
            marks={[
              { value: 0, label: '0°' },
              { value: 90, label: '90°' },
              { value: 180, label: '180°' },
              { value: 270, label: '270°' },
              { value: 360, label: '360°' },
            ]}
            aria-label={t('wallpaper.angle')}
          />
        </Stack>
      )}

      <Select
        value={selectedPreset}
        onChange={handlePresetChange}
        placeholder={t('wallpaper.gradientPreset') ?? 'Select a preset'}
        data={presets.map(p => p.name)}
        aria-label={t('wallpaper.gradientPreset')}
        clearable
      />

      <Stack gap="sm">
        {config.colors.map((color, idx) => (
          <Group key={idx} gap="sm" align="flex-start">
            <Stack gap="xs" style={{ flex: 1 }}>
              <Text size="xs" c="dimmed">
                {t('wallpaper.gradientPosition', {
                  index: idx + 1,
                  defaultValue: `Position ${idx + 1}`,
                })}
              </Text>
              <Slider
                value={color.position}
                onChange={position => handlePositionChange(idx, position)}
                min={0}
                max={100}
                step={1}
                label={val => `${val}%`}
                aria-label={`${t('wallpaper.gradientPosition', { index: idx + 1 })} ${idx + 1}`}
              />
            </Stack>
            <ColorPicker
              value={color.color}
              onChange={c => handleColorChange(idx, c)}
              aria-label={`${t('wallpaper.colors') ?? 'Color'} ${idx + 1}`}
            />
            {config.colors.length > 2 && (
              <Button
                onClick={() => handleRemoveColor(idx)}
                variant="subtle"
                color="red"
                size="xs"
                aria-label={t('wallpaper.removeColor') ?? 'Remove'}
              >
                ×
              </Button>
            )}
          </Group>
        ))}

        {config.colors.length < 5 && (
          <Button onClick={handleAddColor} variant="outline" size="xs">
            {t('wallpaper.addColor') ?? '+ Add color'}
          </Button>
        )}
      </Stack>
    </Stack>
  );
};

export default GradientPicker;
