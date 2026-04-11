import { type FC, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  Button,
  Group,
  SegmentedControl,
  Slider,
  Stack,
  Text,
  Select,
  Switch,
} from '@mantine/core';
import { useTranslation } from 'react-i18next';
import ColorPicker from '../ColorPicker/ColorPicker';
import { getPresets, findDefaultPreset, SUNSET_CONFIG } from './gradientPresets';
import { buildGradientCSS, parseGradientCSS, type GradientConfig } from '../../../utils/gradient';
import { createNoiseDataUrl } from '../../../utils/createNoise';
import {
  NOISE_WIDTH,
  NOISE_HEIGHT,
  NOISE_OPACITY_DEFAULT,
  NOISE_OPACITY_MIN,
  NOISE_OPACITY_MAX,
  NOISE_OPACITY_STEP,
} from '../../../constants/wallpaper';

export interface GradientPickerValue {
  wallpaperCSS: string;
  hasNoise: boolean;
  noiseOpacity: number;
}

export interface GradientPickerProps {
  value: string;
  onChange: (data: GradientPickerValue) => void;
  hasNoiseInitial?: boolean;
  noiseOpacityInitial?: number;
}

const GradientPicker: FC<GradientPickerProps> = ({
  value,
  onChange,
  hasNoiseInitial = true,
  noiseOpacityInitial = NOISE_OPACITY_DEFAULT,
}) => {
  const { t } = useTranslation('settings');
  const presets = useMemo(() => getPresets(), []);
  const prevDataRef = useRef<string>('');

  const defaultPresetConfig = useMemo(() => findDefaultPreset()?.config, []);

  const [config, setConfig] = useState<GradientConfig>(() => {
    // If value is empty, use the default preset with addNoise
    if (!value) {
      return {
        ...(defaultPresetConfig ?? SUNSET_CONFIG),
        addNoise: true,
        noiseOpacity: noiseOpacityInitial,
      };
    }

    // Try to parse existing value
    const parsed = parseGradientCSS(value);
    if (parsed) {
      // Initialize addNoise and noiseOpacity from props if not in parsed config
      if (parsed.addNoise === undefined) {
        parsed.addNoise = hasNoiseInitial;
      }
      if (parsed.noiseOpacity === undefined) {
        parsed.noiseOpacity = noiseOpacityInitial;
      }
      return parsed;
    }

    // Fallback to default preset
    return {
      ...(defaultPresetConfig ?? SUNSET_CONFIG),
      addNoise: hasNoiseInitial,
      noiseOpacity: noiseOpacityInitial,
    };
  });

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  const noiseDataUrl = useMemo(() => {
    if (config.addNoise) {
      return createNoiseDataUrl(NOISE_WIDTH, NOISE_HEIGHT);
    }
    return '';
  }, [config.addNoise]);

  const gradientData = useMemo((): GradientPickerValue => {
    // Build gradient without noise (pass addNoise: false to avoid double noise)
    const gradientCSS = buildGradientCSS({ ...config, addNoise: false });

    if (config.addNoise && noiseDataUrl) {
      return {
        wallpaperCSS: gradientCSS + ', url(' + noiseDataUrl.replace(/"/g, '') + ')',
        hasNoise: true,
        noiseOpacity: config.noiseOpacity ?? NOISE_OPACITY_DEFAULT,
      };
    }

    return {
      wallpaperCSS: gradientCSS,
      hasNoise: false,
      noiseOpacity: NOISE_OPACITY_DEFAULT,
    };
  }, [config, noiseDataUrl]);

  useEffect(() => {
    const dataKey = JSON.stringify(gradientData);
    if (prevDataRef.current !== dataKey) {
      prevDataRef.current = dataKey;
      onChange(gradientData);
    }
  }, [gradientData, onChange]);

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

      <Group gap="md" align="center">
        <Switch
          label={t('wallpaper.addNoise') ?? 'Add noise texture'}
          checked={config.addNoise ?? true}
          onChange={e => handleChange({ addNoise: e.currentTarget.checked })}
          aria-label={t('wallpaper.addNoise')}
        />
        {config.addNoise && (
          <Stack gap="xs" style={{ flex: 1 }}>
            <Text size="xs" c="dimmed">
              {t('wallpaper.noiseOpacity') ?? 'Noise opacity'}
            </Text>
            <Slider
              value={config.noiseOpacity ?? NOISE_OPACITY_DEFAULT}
              onChange={noiseOpacity => handleChange({ noiseOpacity })}
              min={NOISE_OPACITY_MIN}
              max={NOISE_OPACITY_MAX}
              step={NOISE_OPACITY_STEP}
              label={val => `${val}%`}
              aria-label={t('wallpaper.noiseOpacity')}
            />
          </Stack>
        )}
      </Group>
    </Stack>
  );
};

export default GradientPicker;
