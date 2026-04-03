import { type FC, memo } from 'react';
import { AppMenuBar } from '@fde-desktop/fde-core';
import { useImageViewerMenuBarElements } from './useImageViewerMenuBar';
import type { MenuBarComponentProps } from '@fde-desktop/fde-core';

export const ImageViewerMenuBar: FC<MenuBarComponentProps> = memo(
  ({ windowId, contentData, onExit }) => {
    const elements = useImageViewerMenuBarElements({
      windowId,
      onOpenPicker: contentData?.setPickerOpen as (() => void) | undefined,
      onExit,
    });

    return <AppMenuBar elements={elements} />;
  },
);

ImageViewerMenuBar.displayName = 'ImageViewerMenuBar';
