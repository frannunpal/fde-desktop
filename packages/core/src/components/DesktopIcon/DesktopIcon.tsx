import { type FC, useRef, useCallback } from 'react';
import { Text } from '@mantine/core';
import type { DesktopIconProps } from '../../interfaces/IComponentProps';
import type { FileNode } from '../../interfaces/FileNode';
import FileIcon from '../Shared/FileIcon/FileIcon';
import AppIcon from '../Shared/AppIcon';
import { APPS } from '../../constants/apps';
import { useAppName } from '../../hooks/useAppName';
import { useDesktopStore } from '../../stores/desktopStore';
import {
  useDraggableItem,
  DRAG_ITEM_TYPES,
  DROP_TARGET_TYPES,
  buildDragItem,
} from '../../hooks/useDragDrop';
import classes from './DesktopIcon.module.css';

const DesktopIcon: FC<DesktopIconProps> = ({ icon, onDoubleClick, onContextMenu }) => {
  const app = APPS.find(a => a.id === icon.appId);
  const hasCustomIcon = icon.iconName !== undefined;
  const isFileIcon = icon.nodeId !== undefined;
  const isFolderIcon = icon.icon === '📁';
  const isPdf = icon.appId === 'pdf';
  const lastTapRef = useRef<number>(0);
  const translatedAppName = useAppName(icon.appId);
  const fsNodes = useDesktopStore(state => state.fsNodes);

  const isAppShortcut = icon.appId && !isFileIcon;
  const displayName = isAppShortcut && app ? translatedAppName : icon.name;

  const fileNode = isFileIcon
    ? (fsNodes.find(n => n.id === icon.nodeId) as FileNode | undefined)
    : undefined;

  const { attributes, listeners, setNodeRef, style } = useDraggableItem({
    item: buildDragItem({
      id: icon.nodeId ?? icon.id,
      name: icon.name,
      type: isFileIcon ? DRAG_ITEM_TYPES.FILE : DRAG_ITEM_TYPES.APP,
      sourceId: 'desktop',
      sourceType: DROP_TARGET_TYPES.DESKTOP,
      mimeType: fileNode?.mimeType,
    }),
    disabled: !isFileIcon,
  });

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();

      if (icon.nodeId) {
        e.stopPropagation();
        onContextMenu?.(e, icon.nodeId);
        return;
      }

      if (icon.appId && !app?.hasContextMenu) {
        e.stopPropagation();
      }
    },
    [icon.nodeId, icon.appId, app?.hasContextMenu, onContextMenu],
  );

  const renderIcon = () => {
    if (hasCustomIcon) {
      return (
        <FileIcon
          type="folder"
          name={icon.name}
          folderNode={{
            id: icon.id,
            name: icon.name,
            type: 'folder',
            parentId: null,
            children: [],
            iconName: icon.iconName,
            iconColor: icon.iconColor,
            createdAt: new Date(),
            updatedAt: new Date(),
          }}
          size={32}
        />
      );
    }

    if (isFolderIcon && isFileIcon) {
      return <FileIcon type="folder" name={icon.name} size={32} />;
    }

    if (isFileIcon || isPdf) {
      return <FileIcon type="file" name={icon.name} size={32} />;
    }

    return (
      <AppIcon
        fcIcon={app?.fcIcon}
        iconUrl={app?.iconUrl}
        fallback={icon.icon as string}
        size={32}
        color={app?.iconColor}
      />
    );
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      onDoubleClick(icon.appId ?? '', icon.nodeId);
    }
    lastTapRef.current = now;
  };

  return (
    <div
      ref={setNodeRef}
      className={classes.root}
      style={{ ...style, left: icon.x, top: icon.y }}
      {...(isFileIcon ? { ...attributes, ...listeners } : {})}
      onDoubleClick={() => onDoubleClick(icon.appId ?? '', icon.nodeId)}
      onTouchEnd={handleTouchEnd}
      onContextMenu={handleContextMenu}
      role="button"
      aria-label={displayName}
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onDoubleClick(icon.appId ?? '', icon.nodeId)}
    >
      <span className={classes.iconImage} aria-hidden="true">
        {renderIcon()}
      </span>
      <Text size="xs" className={classes.label} truncate>
        {displayName}
      </Text>
    </div>
  );
};

export default DesktopIcon;
