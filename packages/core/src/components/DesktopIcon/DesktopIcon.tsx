import { type FC, useRef, useCallback } from 'react';
import { Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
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
  const lastClickRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const translatedAppName = useAppName(icon.appId);
  const { t } = useTranslation();
  const { fsNodes, selectedIconId, selectIcon, windows } = useDesktopStore(
    useShallow(s => ({
      fsNodes: s.fsNodes,
      selectedIconId: s.selectedIconId,
      selectIcon: s.selectIcon,
      windows: s.windows,
    })),
  );

  const isSelected = selectedIconId === icon.id;

  const isAppShortcut = icon.appId && !isFileIcon;
  const isAppOpen = isAppShortcut && windows.some(w => w.content === icon.appId && w.isOpen);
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

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectIcon(icon.id);

    const now = Date.now();
    const { time, x, y } = lastClickRef.current;
    const dx = Math.abs(e.clientX - x);
    const dy = Math.abs(e.clientY - y);

    if (now - time < 500 && dx < 10 && dy < 10) {
      onDoubleClick(icon.appId ?? '', icon.nodeId);
      lastClickRef.current = { time: 0, x: 0, y: 0 };
    } else {
      lastClickRef.current = { time: now, x: e.clientX, y: e.clientY };
    }
  };

  return (
    <Tooltip label={t('desktop.doubleClickToOpen')} openDelay={400} position="bottom" withinPortal>
      <div
        ref={setNodeRef}
        className={`${classes.root}${isSelected ? ` ${classes.selected}` : ''}`}
        style={{ ...style, left: icon.x, top: icon.y }}
        {...(isFileIcon ? { ...attributes, ...listeners } : {})}
        onClick={handleClick}
        onTouchEnd={handleTouchEnd}
        onContextMenu={handleContextMenu}
        role="button"
        aria-label={displayName}
        aria-selected={isSelected || undefined}
        data-selected={isSelected || undefined}
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && onDoubleClick(icon.appId ?? '', icon.nodeId)}
      >
        <span className={classes.iconImage} aria-hidden="true">
          {renderIcon()}
        </span>
        {isAppOpen && <span className={classes.openDot} aria-hidden="true" />}
        <Text size="xs" className={classes.label} truncate>
          {displayName}
        </Text>
      </div>
    </Tooltip>
  );
};

export default DesktopIcon;
