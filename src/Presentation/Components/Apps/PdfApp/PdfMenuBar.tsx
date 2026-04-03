import { type FC, memo } from 'react';
import { AppMenuBar } from '@fde-desktop/fde-core';
import { usePdfMenuBarElements } from './usePdfMenuBar';
import type { MenuBarComponentProps } from '@fde-desktop/fde-core';

export const PdfMenuBar: FC<MenuBarComponentProps> = memo(({ windowId, contentData, onExit }) => {
  const elements = usePdfMenuBarElements({
    windowId,
    contentData,
    onExit,
  });

  return <AppMenuBar elements={elements} />;
});

PdfMenuBar.displayName = 'PdfMenuBar';
