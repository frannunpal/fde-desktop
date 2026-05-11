import { type FC, useCallback } from 'react';
import { Stack, Text, SegmentedControl, Box, Slider, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../stores/settingsStore';
import ColorPicker from '../../../Shared/ColorPicker/ColorPicker';
import type { ThemeMode } from '../../../../interfaces/IThemeProvider';
import classes from '../SettingsApp.module.css';

type ThemeValue = ThemeMode | 'system' | 'custom';

const AppearanceSettings: FC = () => {
  const { t } = useTranslation('settings');
  const themeMode = useSettingsStore(state => state.theme.mode);
  const themeSetManually = useSettingsStore(state => state.themeSetManually);
  const customThemeColors = useSettingsStore(state => state.customThemeColors);
  const animationDuration = useSettingsStore(state => state.animationDuration);
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const setThemeAutomatic = useSettingsStore(state => state.setThemeAutomatic);
  const setCustomThemeColors = useSettingsStore(state => state.setCustomThemeColors);
  const setAnimationDuration = useSettingsStore(state => state.setAnimationDuration);

  const currentValue: ThemeValue = customThemeColors
    ? 'custom'
    : themeSetManually
      ? themeMode
      : 'system';

  const handleChange = useCallback(
    (value: string) => {
      if (value === 'system') {
        setThemeAutomatic();
        setCustomThemeColors(null);
      } else if (value === 'custom') {
        setCustomThemeColors({
          desktop: '#f0f4f8',
          taskbar: '#339af0',
          window: '#ffffff',
          accent: '#339af0',
        });
      } else {
        setThemeMode(value as ThemeMode);
        setCustomThemeColors(null);
      }
    },
    [setThemeMode, setThemeAutomatic, setCustomThemeColors],
  );

  const handleColorChange = useCallback(
    (key: 'taskbar' | 'window' | 'accent') => (color: string) => {
      if (customThemeColors) {
        setCustomThemeColors({ ...customThemeColors, [key]: color });
      }
    },
    [customThemeColors, setCustomThemeColors],
  );

  const handleAnimationChange = useCallback(
    (value: number) => {
      setAnimationDuration(value);
    },
    [setAnimationDuration],
  );

  const isCustom = currentValue === 'custom';

  return (
    <Stack gap="md" p="md">
      <Text fw={600} size="lg">
        {t('appearance.title')}
      </Text>
      <Text size="sm" c="dimmed">
        {t('appearance.description')}
      </Text>

      <SegmentedControl
        value={currentValue}
        onChange={handleChange}
        data={[
          { label: t('common:theme.light'), value: 'light' },
          { label: t('common:theme.dark'), value: 'dark' },
          { label: t('common:theme.system'), value: 'system' },
          { label: t('common:theme.custom'), value: 'custom' },
        ]}
        aria-label={t('appearance.themeMode', { defaultValue: 'Theme mode' })}
      />
      <Stack gap="sm" mt="md">
        <Box>
          <Text size="sm" fw={500} mb="xs" c={isCustom ? 'dark' : undefined}>
            {t('appearance.taskbar')}
          </Text>
          <ColorPicker
            value={customThemeColors?.taskbar ?? '#339af0'}
            onChange={handleColorChange('taskbar')}
            disabled={!isCustom}
          />
        </Box>
        <Box>
          <Text size="sm" fw={500} mb="xs" c={isCustom ? 'dark' : undefined}>
            {t('appearance.window')}
          </Text>
          <ColorPicker
            value={customThemeColors?.window ?? '#ffffff'}
            onChange={handleColorChange('window')}
            disabled={!isCustom}
          />
        </Box>
        <Box>
          <Text size="sm" fw={500} mb="xs" c={isCustom ? 'dark' : undefined}>
            {t('appearance.accent')}
          </Text>
          <ColorPicker
            value={customThemeColors?.accent ?? '#339af0'}
            onChange={handleColorChange('accent')}
            disabled={!isCustom}
          />
        </Box>
      </Stack>

      <Box mt="md">
        <Text size="sm" fw={500} mb="xs">
          {t('appearance.animationDuration')}
        </Text>
        <Text size="xs" c="dimmed" mb="sm">
          {t('appearance.animationDescription')}
        </Text>
        <Group align="center" gap="md">
          <Slider
            value={animationDuration}
            onChange={handleAnimationChange}
            min={0.1}
            max={1}
            step={0.1}
            className={classes.animationSlider}
            marks={[
              { value: 0.1, label: '0.1s' },
              { value: 0.5, label: '0.5s' },
              { value: 1, label: '1.0s' },
            ]}
            aria-label={t('appearance.animationDuration')}
          />
          <Text size="sm" fw={500} className={classes.animationLabel}>
            {animationDuration.toFixed(1)}s
          </Text>
        </Group>
      </Box>
    </Stack>
  );
};

export default AppearanceSettings;
