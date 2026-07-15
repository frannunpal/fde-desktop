import type { CSSProperties, ReactNode } from 'react';
import i18n from 'i18next';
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
  minimize: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <ActionIcon
        size="md"
        variant="subtle"
        c="gray.4"
        aria-label={i18n.t('common:windowControls.minimize')}
        onClick={onClick}
        onMouseDown={e => e.stopPropagation()}
        onTouchEnd={e => {
          e.preventDefault();
          onClick();
        }}
        style={{ touchAction: 'manipulation' }}
      >
        <VscIcon name="VscChromeMinimize" />
      </ActionIcon>
    );
  },

  maximize: ({ onClick, isMaximized }: WindowControlStyleProps): ReactNode => (
    <ActionIcon
      size="md"
      variant="subtle"
      c="gray.4"
      aria-label={isMaximized ? 'Restore' : 'Maximize'}
      onClick={onClick}
      onMouseDown={e => e.stopPropagation()}
      onTouchEnd={e => {
        e.preventDefault();
        onClick();
      }}
      style={{ touchAction: 'manipulation' }}
    >
      <VscIcon name={isMaximized ? 'VscChromeRestore' : 'VscChromeMaximize'} />
    </ActionIcon>
  ),

  close: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <ActionIcon
        size="md"
        variant="subtle"
        color="red"
        aria-label={i18n.t('common:windowControls.close')}
        onClick={onClick}
        onMouseDown={e => e.stopPropagation()}
        onTouchEnd={e => {
          e.preventDefault();
          onClick();
        }}
        style={{ touchAction: 'manipulation' }}
      >
        <VscIcon name="VscChromeClose" />
      </ActionIcon>
    );
  },
};

/**
 * macOS style: Traffic light colored dots (red/yellow/green)
 * Size matches real macOS traffic lights (~12px)
 */
const TRAFFIC_LIGHT_SIZE = 18;

export const macosWindowControls = {
  minimize: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <ActionIcon
        size={TRAFFIC_LIGHT_SIZE}
        variant="subtle"
        aria-label={i18n.t('common:windowControls.minimize')}
        onClick={onClick}
        onMouseDown={e => e.stopPropagation()}
        onTouchEnd={e => {
          e.preventDefault();
          onClick();
        }}
        style={{
          backgroundColor: MACOS_COLORS.minimize,
          borderRadius: '50%',
          touchAction: 'manipulation',
        }}
      >
        <span style={{ fontSize: 0 }}>−</span>
      </ActionIcon>
    );
  },

  maximize: ({ onClick, isMaximized }: WindowControlStyleProps): ReactNode => (
    <ActionIcon
      size={TRAFFIC_LIGHT_SIZE}
      variant="subtle"
      aria-label={isMaximized ? 'Restore' : 'Maximize'}
      onClick={onClick}
      onMouseDown={e => e.stopPropagation()}
      onTouchEnd={e => {
        e.preventDefault();
        onClick();
      }}
      style={{
        backgroundColor: MACOS_COLORS.maximize,
        borderRadius: '50%',
        touchAction: 'manipulation',
      }}
    >
      <span style={{ fontSize: 0 }}>{isMaximized ? '⤓' : '+'}</span>
    </ActionIcon>
  ),

  close: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <ActionIcon
        size={TRAFFIC_LIGHT_SIZE}
        variant="subtle"
        aria-label={i18n.t('common:windowControls.close')}
        onClick={onClick}
        onMouseDown={e => e.stopPropagation()}
        onTouchEnd={e => {
          e.preventDefault();
          onClick();
        }}
        style={{
          backgroundColor: MACOS_COLORS.close,
          borderRadius: '50%',
          touchAction: 'manipulation',
        }}
      >
        <span style={{ fontSize: 0 }}>×</span>
      </ActionIcon>
    );
  },
};

// =============================================================================
// Win93 style: Windows 95 — square bevel buttons
// =============================================================================

const WIN93_BUTTON_BASE: CSSProperties = {
  width: 20,
  height: 20,
  backgroundColor: '#c0c0c0',
  border: '2px solid',
  borderColor: '#ffffff #808080 #808080 #ffffff',
  borderRadius: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  fontSize: 9,
  fontWeight: 'bold',
  color: '#000000',
  fontFamily: 'monospace',
  lineHeight: 1,
  userSelect: 'none',
  flexShrink: 0,
};

export const win93WindowControls = {
  minimize: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <div
        style={WIN93_BUTTON_BASE}
        onClick={onClick}
        role="button"
        aria-label={i18n.t('common:windowControls.minimize')}
      >
        _
      </div>
    );
  },

  maximize: ({ onClick, isMaximized }: WindowControlStyleProps): ReactNode => (
    <div
      style={WIN93_BUTTON_BASE}
      onClick={onClick}
      role="button"
      aria-label={isMaximized ? 'Restore' : 'Maximize'}
    >
      {isMaximized ? '❐' : '□'}
    </div>
  ),

  close: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <div
        style={{ ...WIN93_BUTTON_BASE, marginLeft: 2 }}
        onClick={onClick}
        role="button"
        aria-label={i18n.t('common:windowControls.close')}
      >
        ✕
      </div>
    );
  },
};

// =============================================================================
// WinXD style: Windows XP Luna — rounded gradient buttons
// =============================================================================

const makeXPButtonStyle = (gradient: string, extraStyle?: CSSProperties): CSSProperties => ({
  width: 24,
  height: 22,
  background: gradient,
  borderRadius: '3px 3px 4px 4px',
  border: '1px solid rgba(0,0,0,0.3)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  fontSize: 9,
  color: 'white',
  fontWeight: 'bold',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4)',
  userSelect: 'none',
  flexShrink: 0,
  ...extraStyle,
});

const XP_GRADIENTS = {
  minimize: 'linear-gradient(180deg, #4a8ef9 0%, #2060e8 100%)',
  maximize: 'linear-gradient(180deg, #4a8ef9 0%, #2060e8 100%)',
  close: 'linear-gradient(180deg, #e8504a 0%, #c02020 100%)',
} as const;

export const winXDWindowControls = {
  minimize: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <div
        style={makeXPButtonStyle(XP_GRADIENTS.minimize)}
        onClick={onClick}
        role="button"
        aria-label={i18n.t('common:windowControls.minimize')}
      >
        _
      </div>
    );
  },

  maximize: ({ onClick, isMaximized }: WindowControlStyleProps): ReactNode => (
    <div
      style={makeXPButtonStyle(XP_GRADIENTS.maximize)}
      onClick={onClick}
      role="button"
      aria-label={isMaximized ? 'Restore' : 'Maximize'}
    >
      {isMaximized ? '❐' : '□'}
    </div>
  ),

  close: ({ onClick }: WindowControlStyleProps): ReactNode => {
    return (
      <div
        style={makeXPButtonStyle(XP_GRADIENTS.close)}
        onClick={onClick}
        role="button"
        aria-label={i18n.t('common:windowControls.close')}
      >
        ✕
      </div>
    );
  },
};

/**
 * Registry mapping style names to their implementations
 */
export const WINDOW_CONTROL_STYLES: Record<WindowControlStyle, typeof defaultWindowControls> = {
  classic: defaultWindowControls,
  macos: macosWindowControls,
  win93: win93WindowControls,
  winxd: winXDWindowControls,
};

/**
 * Get window controls for a given style.
 * Returns classic controls if style not found.
 */
export function getWindowControls(style: WindowControlStyle | undefined) {
  if (!style) return defaultWindowControls;
  return WINDOW_CONTROL_STYLES[style] ?? defaultWindowControls;
}
