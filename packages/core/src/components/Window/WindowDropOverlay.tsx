import { type FC } from 'react';
import { Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useWindowDropZone } from '../../hooks/useDragDrop';
import { useFcIconElement } from '../../hooks/useDynamicIcon';
import { useSettingsStore } from '../../stores/settingsStore';
import { useAppReady } from './useAppReady';
import classes from './WindowDropOverlay.module.css';

interface WindowDropOverlayProps {
  windowId: string;
  appId: string;
}

const WindowDropOverlay: FC<WindowDropOverlayProps> = ({ windowId, appId }) => {
  const { t } = useTranslation('window');
  const { getContentData } = useAppReady();
  const contentData = getContentData();
  const currentFolderId = contentData?.currentFolderId as string | null | undefined;
  const animationDuration = useSettingsStore(state => state.animationDuration);

  const { setNodeRef, isOver, isDragging, isCompatible, isIncompatible } = useWindowDropZone({
    windowId,
    appId,
    currentFolderId: currentFolderId ?? undefined,
  });

  const cancelIcon = useFcIconElement('FcCancel', { size: 64 });
  const overlayStyle = { '--animation-duration': `${animationDuration}s` } as React.CSSProperties;

  if (!isDragging) return null;

  return (
    <div ref={setNodeRef} className={classes.overlayRoot} style={overlayStyle}>
      {isOver && isIncompatible && (
        <div
          className={classes.overlay}
          data-incompatible
          data-testid="window-drop-overlay-incompatible"
        >
          {cancelIcon}
          <Text size="sm" className={classes.incompatibleText}>
            {t('dropOverlay.incompatibleFile')}
          </Text>
        </div>
      )}
      {isOver && isCompatible && (
        <div
          className={classes.overlay}
          data-is-over={isOver || undefined}
          data-testid="window-drop-overlay"
        >
          <div className={classes.badge}>
            <Text size="sm" fw={600}>
              {t('dropOverlay.dropToOpen')}
            </Text>
          </div>
        </div>
      )}
    </div>
  );
};

export default WindowDropOverlay;
