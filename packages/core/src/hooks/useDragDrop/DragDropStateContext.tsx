/* eslint-disable react-refresh/only-export-components */
import { createContext, useMemo, useState, useCallback, type FC, type ReactNode } from 'react';
import { DndContext, pointerWithin } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent, DragOverEvent } from '@dnd-kit/core';
import type { DragItemData, DropTarget, DragDropContextValue } from './types';

export const DragDropStateContext = createContext<DragDropContextValue | null>(null);

export interface DragDropProviderProps {
  children: ReactNode;
  onDrop: (item: DragItemData, target: DropTarget) => void;
  onCancel?: () => void;
}

export const DragDropProvider: FC<DragDropProviderProps> = ({ children, onDrop, onCancel }) => {
  const [activeItem, setActiveItem] = useState<DragItemData | null>(null);
  const [overTarget, setOverTarget] = useState<DropTarget | null>(null);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const item = event.active.data.current as DragItemData | undefined;
    if (item) {
      setActiveItem(item);
    }
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    if (event.over) {
      const target = event.over.data.current as DropTarget | undefined;
      if (target) {
        setOverTarget(target);
      }
    } else {
      setOverTarget(null);
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (over && active.data.current) {
        const item = active.data.current as DragItemData;
        const target = over.data.current as DropTarget;

        if (target.accepts.includes(item.type)) {
          onDrop(item, target);
        }
      } else if (!over && onCancel) {
        onCancel();
      }

      setActiveItem(null);
      setOverTarget(null);
    },
    [onDrop, onCancel],
  );

  const value = useMemo(() => ({ activeItem, overTarget }), [activeItem, overTarget]);

  return (
    <DragDropStateContext.Provider value={value}>
      <DndContext
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        collisionDetection={pointerWithin}
      >
        {children}
      </DndContext>
    </DragDropStateContext.Provider>
  );
};
