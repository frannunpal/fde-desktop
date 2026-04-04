import type { Modifier } from '@dnd-kit/core';

export const snapCenterToCursor: Modifier = ({ activatorEvent, transform, draggingNodeRect }) => {
  if (!activatorEvent || !draggingNodeRect) {
    return transform;
  }

  const event = activatorEvent as MouseEvent | TouchEvent;
  let cursorX = 0;
  let cursorY = 0;

  if ('touches' in event && event.touches.length > 0) {
    cursorX = event.touches[0].clientX;
    cursorY = event.touches[0].clientY;
  } else if ('clientX' in event) {
    cursorX = event.clientX;
    cursorY = event.clientY;
  }

  const offsetX = cursorX - draggingNodeRect.left - draggingNodeRect.width / 2;
  const offsetY = cursorY - draggingNodeRect.top - draggingNodeRect.height / 2;

  return {
    ...transform,
    x: transform.x + offsetX,
    y: transform.y + offsetY,
  };
};
