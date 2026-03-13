import { type FC, memo } from 'react';
import AppMenuBar from '@presentation/Components/AppMenuBar/AppMenuBar';
import { usePdfMenuBarElements } from './usePdfMenuBar';
import type { MenuBarComponentProps } from '@/Shared/Interfaces/IWindowContentProps';

export const PdfMenuBar: FC<MenuBarComponentProps> = memo(({ windowId, contentData, onExit }) => {
  const elements = usePdfMenuBarElements({
    windowId,
    contentData,
    onExit,
  });

  return <AppMenuBar elements={elements} />;
});

PdfMenuBar.displayName = 'PdfMenuBar';
