import { type FC } from 'react';
import { Box, Text, Group, Paper } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { FdeSkin } from '../../../../interfaces';
import { DEFAULT_FDE_THEME } from '../../../Theme/defaultTheme';
import classes from './SkinCard.module.css';

interface SkinCardProps {
  skin: FdeSkin;
  isActive: boolean;
  onClick: () => void;
}

// Use dark theme colors as fallback for skin preview
const DARK_DEFAULTS = DEFAULT_FDE_THEME.dark.colors;

const SkinCard: FC<SkinCardProps> = ({ skin, isActive, onClick }) => {
  const { t } = useTranslation('settings');

  // Use skin colors with dark theme fallback for preview
  const previewColors = {
    desktop: skin.colors?.desktop ?? DARK_DEFAULTS.desktop,
    taskbar: skin.colors?.taskbar ?? DARK_DEFAULTS.taskbar,
    window: skin.colors?.window ?? DARK_DEFAULTS.window,
    accent: skin.colors?.accent ?? DARK_DEFAULTS.accent,
  };

  return (
    <Paper
      className={`${classes.skinCard} ${isActive ? classes.active : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-pressed={isActive}
      aria-label={t('skins.selectSkin', { name: skin.name })}
      data-testid={`skin-card-${skin.id}`}
      data-active={isActive}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <Box className={classes.preview}>
        {/* Mini desktop preview */}
        <Box className={classes.desktopPreview} style={{ backgroundColor: previewColors.desktop }}>
          {/* Mini window */}
          <Box className={classes.windowPreview} style={{ backgroundColor: previewColors.window }}>
            {/* Title bar */}
            <Box className={classes.titleBar} style={{ backgroundColor: previewColors.window }}>
              <Box className={classes.titleBarButtons}>
                <Box className={classes.buttonDot} style={{ backgroundColor: '#ff5f57' }} />
                <Box className={classes.buttonDot} style={{ backgroundColor: '#28c840' }} />
                <Box className={classes.buttonDot} style={{ backgroundColor: '#febc2e' }} />
              </Box>
            </Box>
          </Box>
          {/* Mini taskbar */}
          <Box
            className={classes.taskbarPreview}
            style={{ backgroundColor: previewColors.taskbar }}
          >
            <Box className={classes.accentDot} style={{ backgroundColor: previewColors.accent }} />
          </Box>
        </Box>
      </Box>
      <Group justify="space-between" mt="xs" wrap="nowrap">
        <Text size="sm" fw={isActive ? 600 : 400} truncate>
          {skin.name}
        </Text>
        {isActive && (
          <Text size="xs" c="dimmed">
            {t('skins.active')}
          </Text>
        )}
      </Group>
    </Paper>
  );
};

export default SkinCard;
