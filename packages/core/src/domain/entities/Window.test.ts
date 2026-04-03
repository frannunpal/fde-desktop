import { describe, it, expect } from 'vitest';
import { createWindow } from './Window';
import type { WindowInput } from '../../types/WindowTypes';

const baseInput: WindowInput = {
  title: 'Test Window',
  content: 'notepad',
  x: 100,
  y: 150,
  width: 800,
  height: 600,
  minWidth: 200,
  minHeight: 150,
};

describe('Window Entity', () => {
  describe('createWindow', () => {
    it('should create a window with the provided input values', () => {
      const window = createWindow(baseInput);

      expect(window.title).toBe('Test Window');
      expect(window.content).toBe('notepad');
      expect(window.x).toBe(100);
      expect(window.y).toBe(150);
      expect(window.width).toBe(800);
      expect(window.height).toBe(600);
      expect(window.minWidth).toBe(200);
      expect(window.minHeight).toBe(150);
    });

    it('should set isOpen to true by default', () => {
      const window = createWindow(baseInput);

      expect(window.isOpen).toBe(true);
    });

    it('should set state to "normal" by default', () => {
      const window = createWindow(baseInput);

      expect(window.state).toBe('normal');
    });

    it('should set zIndex to 0 by default', () => {
      const window = createWindow(baseInput);

      expect(window.zIndex).toBe(0);
    });

    it('should generate a unique id', () => {
      const window1 = createWindow(baseInput);
      const window2 = createWindow(baseInput);

      expect(window1.id).toBeTruthy();
      expect(window2.id).toBeTruthy();
      expect(window1.id).not.toBe(window2.id);
    });

    it('should accept an optional icon', () => {
      const inputWithIcon: WindowInput = {
        ...baseInput,
        icon: 'notepad-icon.png',
      };

      const window = createWindow(inputWithIcon);

      expect(window.icon).toBe('notepad-icon.png');
    });

    it('should have undefined icon when not provided', () => {
      const window = createWindow(baseInput);

      expect(window.icon).toBeUndefined();
    });

    it('should set alwaysOnTop to false by default', () => {
      const window = createWindow(baseInput);

      expect(window.alwaysOnTop).toBe(false);
    });

    it('should accept optional alwaysOnTop', () => {
      const inputWithAlwaysOnTop: WindowInput = {
        ...baseInput,
        alwaysOnTop: true,
      };

      const window = createWindow(inputWithAlwaysOnTop);

      expect(window.alwaysOnTop).toBe(true);
    });
  });
});
