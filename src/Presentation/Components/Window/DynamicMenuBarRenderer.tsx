import type { FC } from 'react';
import type { MenuBarComponent } from '@/Shared/Interfaces/IWindowContentProps';

interface DynamicMenuBarRendererProps {
  component?: MenuBarComponent;
  windowId: string;
  contentData: Record<string, unknown> | undefined;
  onExit: () => void;
}

const DynamicMenuBarRenderer: FC<DynamicMenuBarRendererProps> = ({
  component: Component,
  windowId,
  contentData,
  onExit,
}) => {
  if (!Component) return null;
  return <Component windowId={windowId} contentData={contentData} onExit={onExit} />;
};

export default DynamicMenuBarRenderer;
