import type { ReactNode } from 'react';
import { ActionIcon } from '@mantine/core';
import type { WindowControlStyle } from '../../interfaces';
import VscIcon from './VscIcon';

/**
 * Available window control button styles.
 * Each style has a different visual appearance for minimize/maximize/close.
 */

/**
 * Shared props for all control button styles
 */
export interface WindowControlStyleProps {
  onClick: () => void;
  isMaximized?: boolean;
  onRestore?: () => void;
}

/**
 * Colors for macOS-style traffic lights
 */
const MACOS_COLORS = {
  close: '#ff5f57',
  minimize: '#febc2e',
  maximize: '#28c840',
} as const;

/**
 * Default style: VSCode-style icons with explicit colors for visibility
 */
export const defaultWindowControls = {
  minimize: ({ onClick }: WindowControlStyleProps): ReactNode => (
    <ActionIcon size="md" variant="subtle" c="gray.4" aria-label="Minimize" onClick={onClick}>
      <VscIcon name="VscChromeMinimize" />
    </ActionIcon>
  ),

  maximize: ({ onClick, isMaximized }: WindowControlStyleProps): ReactNode => (
    <ActionIcon
      size="md"
      variant="subtle"
      c="gray.4"
      aria-label={isMaximized ? 'Restore' : 'Maximize'}
      onClick={onClick}
    >
      <VscIcon name={isMaximized ? 'VscChromeRestore' : 'VscChromeMaximize'} />
    </ActionIcon>
  ),

  close: ({ onClick }: WindowControlStyleProps): ReactNode => (
    <ActionIcon size="md" variant="subtle" color="red" aria-label="Close" onClick={onClick}>
      <VscIcon name="VscChromeClose" />
    </ActionIcon>
  ),
};

/**
 * macOS style: Traffic light colored dots (red/yellow/green)
 * Size matches real macOS traffic lights (~12px)
 */
const TRAFFIC_LIGHT_SIZE = 18;

export const macosWindowControls = {
  minimize: ({ onClick }: WindowControlStyleProps): ReactNode => (
    <ActionIcon
      size={TRAFFIC_LIGHT_SIZE}
      variant="subtle"
      aria-label="Minimize"
      onClick={onClick}
      style={{ backgroundColor: MACOS_COLORS.minimize, borderRadius: '50%' }}
    >
      <span style={{ fontSize: 0 }}>−</span>
    </ActionIcon>
  ),

  maximize: ({ onClick, isMaximized }: WindowControlStyleProps): ReactNode => (
    <ActionIcon
      size={TRAFFIC_LIGHT_SIZE}
      variant="subtle"
      aria-label={isMaximized ? 'Restore' : 'Maximize'}
      onClick={onClick}
      style={{ backgroundColor: MACOS_COLORS.maximize, borderRadius: '50%' }}
    >
      <span style={{ fontSize: 0 }}>{isMaximized ? '⤓' : '+'}</span>
    </ActionIcon>
  ),

  close: ({ onClick }: WindowControlStyleProps): ReactNode => (
    <ActionIcon
      size={TRAFFIC_LIGHT_SIZE}
      variant="subtle"
      aria-label="Close"
      onClick={onClick}
      style={{ backgroundColor: MACOS_COLORS.close, borderRadius: '50%' }}
    >
      <span style={{ fontSize: 0 }}>×</span>
    </ActionIcon>
  ),
};

/**
 * Registry mapping style names to their implementations
 */
export const WINDOW_CONTROL_STYLES: Record<WindowControlStyle, typeof defaultWindowControls> = {
  default: defaultWindowControls,
  macos: macosWindowControls,
};

/**
 * Get window controls for a given style.
 * Returns default controls if style not found.
 */
export function getWindowControls(style: WindowControlStyle | undefined) {
  if (!style) return defaultWindowControls;
  return WINDOW_CONTROL_STYLES[style] ?? defaultWindowControls;
}
