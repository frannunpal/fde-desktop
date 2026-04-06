import { describe, it, expect } from 'vitest';
import { createMockWindowEntity } from './makeWindowEntity';
import type { WindowEntity } from '../../interfaces/WindowEntity';

describe('createMockWindowEntity', () => {
  describe('default values', () => {
    it('should return an object with a default id', () => {
      const entity = createMockWindowEntity();

      expect(entity.id).toBe('test-window');
    });

    it('should return an object with a default title', () => {
      const entity = createMockWindowEntity();

      expect(entity.title).toBe('Test Window');
    });

    it('should return an object with default position (0, 0)', () => {
      const entity = createMockWindowEntity();

      expect(entity.x).toBe(0);
      expect(entity.y).toBe(0);
    });

    it('should return an object with default dimensions', () => {
      const entity = createMockWindowEntity();

      expect(entity.width).toBe(800);
      expect(entity.height).toBe(600);
    });

    it('should return an object with default minimum dimensions', () => {
      const entity = createMockWindowEntity();

      expect(entity.minWidth).toBe(640);
      expect(entity.minHeight).toBe(480);
    });

    it('should return an object with isOpen set to true', () => {
      const entity = createMockWindowEntity();

      expect(entity.isOpen).toBe(true);
    });

    it('should return an object with state set to normal', () => {
      const entity = createMockWindowEntity();

      expect(entity.state).toBe('normal');
    });

    it('should return an object with zIndex set to 1', () => {
      const entity = createMockWindowEntity();

      expect(entity.zIndex).toBe(1);
    });

    it('should return an object with empty contentData', () => {
      const entity = createMockWindowEntity();

      expect(entity.contentData).toEqual({});
    });
  });

  describe('overrides', () => {
    it('should override the title', () => {
      const entity = createMockWindowEntity({ title: 'Custom Title' });

      expect(entity.title).toBe('Custom Title');
    });

    it('should override the id', () => {
      const entity = createMockWindowEntity({ id: 'custom-id' });

      expect(entity.id).toBe('custom-id');
    });

    it('should override contentData', () => {
      const entity = createMockWindowEntity({ contentData: { src: 'Desktop/file.pdf' } });

      expect(entity.contentData).toEqual({ src: 'Desktop/file.pdf' });
    });

    it('should override multiple fields simultaneously', () => {
      const entity = createMockWindowEntity({ title: 'X', width: 1024, height: 768 });

      expect(entity.title).toBe('X');
      expect(entity.width).toBe(1024);
      expect(entity.height).toBe(768);
    });

    it('should keep non-overridden defaults intact', () => {
      const entity = createMockWindowEntity({ title: 'Only Title Changed' });

      expect(entity.id).toBe('test-window');
      expect(entity.isOpen).toBe(true);
    });
  });

  describe('type compatibility', () => {
    it('should satisfy the WindowEntity type', () => {
      const entity = createMockWindowEntity();

      const typed: WindowEntity = entity;
      expect(typed).toBeDefined();
    });
  });
});
