import type { ReactNode } from 'react';
import { Window, WindowButtonRegistryProvider, useDesktopStore } from '../index';
import type { WindowEntity, FileNode, FolderNode } from '../index';

export interface AppWithPickerOpenProps {
  win: WindowEntity;
  fsNodes?: Array<FileNode | FolderNode>;
  children?: ReactNode;
}

export const AppWithPickerOpen = ({ win, fsNodes = [], children }: AppWithPickerOpenProps) => {
  useDesktopStore.setState({ windows: [win], fsNodes });
  return (
    <WindowButtonRegistryProvider>
      <div style={{ position: 'relative', width: win.width, height: win.height }}>
        {children ?? <Window window={win} />}
      </div>
    </WindowButtonRegistryProvider>
  );
};
