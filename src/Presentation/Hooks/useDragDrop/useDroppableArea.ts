import { useDroppable } from '@dnd-kit/core';
import { useContext } from 'react';
import { DragDropStateContext } from './DragDropStateContext.tsx';
import type { DropTarget, DragItemData } from './types';

interface UseDroppableAreaOptions {
  target: DropTarget;
  disabled?: boolean;
}

interface UseDroppableAreaReturn {
  setNodeRef: (node: HTMLElement | null) => void;
  isOver: boolean;
  active: DragItemData | null;
}

export function useDroppableArea(options: UseDroppableAreaOptions): UseDroppableAreaReturn {
  const { target, disabled = false } = options;
  const context = useContext(DragDropStateContext);

  const { setNodeRef, isOver } = useDroppable({
    id: target.id,
    data: target,
    disabled,
  });

  return {
    setNodeRef,
    isOver,
    active: context?.activeItem ?? null,
  };
}
