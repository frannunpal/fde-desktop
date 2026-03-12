import { useContext } from 'react';
import { DragDropStateContext } from './DragDropStateContext.tsx';
import type { DragDropContextValue } from './types';

export function useDragDropState(): DragDropContextValue {
  const context = useContext(DragDropStateContext);
  if (!context) {
    throw new Error('useDragDropState must be used within a DragDropProvider');
  }
  return context;
}
