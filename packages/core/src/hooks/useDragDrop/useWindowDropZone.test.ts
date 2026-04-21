// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { useWindowDropZone } from './useWindowDropZone';
import { DragDropStateContext } from './DragDropStateContext';
import type { DragItemData, DragDropContextValue } from './types';

vi.mock('@dnd-kit/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    useDroppable: vi.fn(() => ({ setNodeRef: vi.fn(), isOver: false })),
  };
});

const makeWrapper =
  (activeItem: DragItemData | null) =>
  ({ children }: { children: React.ReactNode }) =>
    createElement(DragDropStateContext.Provider, {
      value: { activeItem, overTarget: null } satisfies DragDropContextValue,
      children,
    });

const makeFileDragItem = (mimeType?: string): DragItemData => ({
  type: 'file',
  id: 'node-1',
  name: 'file.jpg',
  sourceId: 'desktop',
  sourceType: 'desktop',
  metadata: mimeType ? { mimeType } : undefined,
});

const makeFolderDragItem = (): DragItemData => ({
  type: 'folder',
  id: 'folder-1',
  name: 'Documents',
  sourceId: 'desktop',
  sourceType: 'desktop',
});

describe('useWindowDropZone', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('no drag active', () => {
    it('isDragging=false when activeItem is null', () => {
      // Arrange
      const wrapper = makeWrapper(null);

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-1', appId: 'files' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isDragging).toBe(false);
    });

    it('isCompatible=false when no drag active', () => {
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-1', appId: 'files' }),
        { wrapper: makeWrapper(null) },
      );
      expect(result.current.isCompatible).toBe(false);
    });
  });

  describe('files app', () => {
    it('isDragging=true when activeItem is set', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('image/jpeg'));

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-1', appId: 'files' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isDragging).toBe(true);
    });

    it('isCompatible=true when dragging a file onto files app', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('image/jpeg'));

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-1', appId: 'files' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isCompatible).toBe(true);
      expect(result.current.isIncompatible).toBe(false);
    });

    it('isCompatible=false when dragging a folder onto files app', () => {
      // Arrange
      const wrapper = makeWrapper(makeFolderDragItem());

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-1', appId: 'files' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isCompatible).toBe(false);
    });

    it('isIncompatible=true when dragging a folder onto files app', () => {
      // Arrange
      const wrapper = makeWrapper(makeFolderDragItem());

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-1', appId: 'files' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isIncompatible).toBe(true);
    });
  });

  describe('image-viewer app', () => {
    it('isCompatible=true when mimeType is image/jpeg (matches image-viewer)', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('image/jpeg'));

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-2', appId: 'image-viewer' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isCompatible).toBe(true);
      expect(result.current.isIncompatible).toBe(false);
    });

    it('isCompatible=false when mimeType is text/plain (does not match image-viewer)', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('text/plain'));

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-2', appId: 'image-viewer' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isCompatible).toBe(false);
    });

    it('isIncompatible=true when mimeType does not match app', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('text/plain'));

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-2', appId: 'image-viewer' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isIncompatible).toBe(true);
    });

    it('isIncompatible=true when dragging a folder onto any non-files app', () => {
      // Arrange
      const wrapper = makeWrapper(makeFolderDragItem());

      // Act
      const { result } = renderHook(
        () => useWindowDropZone({ windowId: 'win-2', appId: 'image-viewer' }),
        { wrapper },
      );

      // Assert
      expect(result.current.isIncompatible).toBe(true);
      expect(result.current.isCompatible).toBe(false);
    });
  });

  describe('pdf app', () => {
    it('isCompatible=true when mimeType is application/pdf', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('application/pdf'));

      // Act
      const { result } = renderHook(() => useWindowDropZone({ windowId: 'win-3', appId: 'pdf' }), {
        wrapper,
      });

      // Assert
      expect(result.current.isCompatible).toBe(true);
    });

    it('isCompatible=false when mimeType is image/jpeg (does not match pdf)', () => {
      // Arrange
      const wrapper = makeWrapper(makeFileDragItem('image/jpeg'));

      // Act
      const { result } = renderHook(() => useWindowDropZone({ windowId: 'win-3', appId: 'pdf' }), {
        wrapper,
      });

      // Assert
      expect(result.current.isCompatible).toBe(false);
      expect(result.current.isIncompatible).toBe(true);
    });
  });

  describe('useDroppable registration', () => {
    it('passes the correct window drop zone id format to useDroppable', async () => {
      // Arrange
      const { useDroppable } = await import('@dnd-kit/core');
      const wrapper = makeWrapper(makeFileDragItem('image/jpeg'));

      // Act
      renderHook(() => useWindowDropZone({ windowId: 'win-42', appId: 'files' }), { wrapper });

      // Assert
      expect(useDroppable).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'window-drop-win-42' }),
      );
    });

    it('passes isCompatible flag in metadata to useDroppable', async () => {
      // Arrange
      const { useDroppable } = await import('@dnd-kit/core');
      const wrapper = makeWrapper(makeFileDragItem('image/jpeg'));

      // Act
      renderHook(() => useWindowDropZone({ windowId: 'win-5', appId: 'files' }), { wrapper });

      // Assert
      expect(useDroppable).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            metadata: expect.objectContaining({ isCompatible: true }),
          }),
        }),
      );
    });
  });
});
