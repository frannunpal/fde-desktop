import {
  createContext,
  useMemo,
  useState,
  useCallback,
  useRef,
  useEffect,
  type FC,
  type ReactNode,
} from 'react';
import { DndContext, pointerWithin, useSensor, PointerSensor } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent, DragOverEvent } from '@dnd-kit/core';
import type { DragItemData, DropTarget, DragDropContextValue } from './types';

export const DragDropStateContext = createContext<DragDropContextValue | null>(null);

export interface DragDropProviderProps {
  children: ReactNode;
  onDrop: (item: DragItemData, target: DropTarget, position: { x: number; y: number }) => void;
  onCancel?: () => void;
}

export const DragDropProvider: FC<DragDropProviderProps> = ({ children, onDrop, onCancel }) => {
  const [activeItem, setActiveItem] = useState<DragItemData | null>(null);
  const [overTarget, setOverTarget] = useState<DropTarget | null>(null);
  // Track drop position via pointerup — captures the exact coordinates where the mouse was released.
  const dropPositionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: {
      distance: 8,
    },
  });

  useEffect(() => {
    if (!activeItem) return;

    const handlePointerUp = (e: PointerEvent) => {
      dropPositionRef.current = { x: e.clientX, y: e.clientY };
    };

    // capture:true so we get the event before dnd-kit consumes it
    window.addEventListener('pointerup', handlePointerUp, { capture: true });
    return () => window.removeEventListener('pointerup', handlePointerUp, { capture: true });
  }, [activeItem]);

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
      const position = dropPositionRef.current;

      if (over && active.data.current) {
        const item = active.data.current as DragItemData;
        const target = over.data.current as DropTarget;

        if (target.accepts.includes(item.type)) {
          onDrop(item, target, position);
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
        sensors={[pointerSensor]}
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
