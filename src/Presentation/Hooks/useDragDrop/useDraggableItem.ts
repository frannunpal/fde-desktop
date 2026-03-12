import { useDraggable } from '@dnd-kit/core';
import type { DragItemData } from './types';

interface UseDraggableItemOptions {
  item: DragItemData;
  disabled?: boolean;
}

interface UseDraggableItemReturn {
  attributes: React.HTMLAttributes<HTMLElement>;
  listeners: Record<string, unknown> | undefined;
  setNodeRef: (node: HTMLElement | null) => void;
  isDragging: boolean;
  transform: { x: number; y: number } | null;
  style: React.CSSProperties;
}

export function useDraggableItem(options: UseDraggableItemOptions): UseDraggableItemReturn {
  const { item, disabled = false } = options;

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `${item.sourceId}-${item.id}`,
    data: item,
    disabled,
  });

  const style: React.CSSProperties = {
    opacity: isDragging ? 0 : 1,
    cursor: disabled ? 'default' : 'grab',
  };

  return {
    attributes,
    listeners,
    setNodeRef,
    isDragging,
    transform: transform ? { x: transform.x, y: transform.y } : null,
    style,
  };
}
