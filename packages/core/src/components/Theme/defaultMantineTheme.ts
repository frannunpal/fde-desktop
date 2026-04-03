import type { MantineThemeOverride } from '@mantine/core';

export const DEFAULT_MANTINE_THEME: MantineThemeOverride = {
  primaryColor: 'blue',
  other: {
    desktop: {
      backgroundColor: '#1a1a2e',
    },
    taskbar: {
      backgroundColor: '#16213e',
      textColor: '#ffffff',
    },
    window: {
      backgroundColor: '#0f0f23',
      textColor: '#ffffff',
      borderRadius: '8px',
    },
    accent: '#339af0',
  },
};
