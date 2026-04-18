// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { buildDragItem } from './buildDragItem';

describe('buildDragItem', () => {
  it('maps all required fields correctly', () => {
    // Arrange
    const params = {
      id: 'file-123',
      name: 'photo.jpg',
      type: 'file' as const,
      sourceId: 'desktop-folder-1',
      sourceType: 'desktop' as const,
    };

    // Act
    const result = buildDragItem(params);

    // Assert
    expect(result.id).toBe('file-123');
    expect(result.name).toBe('photo.jpg');
    expect(result.type).toBe('file');
    expect(result.sourceId).toBe('desktop-folder-1');
    expect(result.sourceType).toBe('desktop');
  });

  it('sets metadata.mimeType when mimeType is provided', () => {
    // Arrange
    const params = {
      id: 'file-1',
      name: 'image.png',
      type: 'file' as const,
      sourceId: 'folder-1',
      sourceType: 'filesystem-folder' as const,
      mimeType: 'image/png',
    };

    // Act
    const result = buildDragItem(params);

    // Assert
    expect(result.metadata).toBeDefined();
    expect(result.metadata?.mimeType).toBe('image/png');
  });

  it('sets metadata to undefined when mimeType is omitted', () => {
    // Arrange
    const params = {
      id: 'app-1',
      name: 'Notepad',
      type: 'app' as const,
      sourceId: 'available-apps',
      sourceType: 'available-apps' as const,
    };

    // Act
    const result = buildDragItem(params);

    // Assert
    expect(result.metadata).toBeUndefined();
  });

  it('only sets mimeType in metadata — no other extra fields', () => {
    // Arrange
    const params = {
      id: 'file-2',
      name: 'doc.pdf',
      type: 'file' as const,
      sourceId: 'folder-2',
      sourceType: 'filesystem-folder' as const,
      mimeType: 'application/pdf',
    };

    // Act
    const result = buildDragItem(params);

    // Assert
    expect(result.metadata).toEqual({ mimeType: 'application/pdf' });
    const metaKeys = Object.keys(result.metadata ?? {});
    expect(metaKeys).toHaveLength(1);
    expect(metaKeys[0]).toBe('mimeType');
  });

  it('works for folder type items', () => {
    // Arrange
    const params = {
      id: 'folder-abc',
      name: 'Documents',
      type: 'folder' as const,
      sourceId: 'root',
      sourceType: 'filesystem-folder' as const,
    };

    // Act
    const result = buildDragItem(params);

    // Assert
    expect(result.type).toBe('folder');
    expect(result.metadata).toBeUndefined();
  });
});
