import { describe, it, expect } from 'vitest';
import {
  TASKBAR_HEIGHT,
  TASKBAR_HEIGHT_WITH_MARGIN,
  TASKBAR_DEFAULT_POSITION,
  ICON_COLUMN_WIDTH,
  ICON_ROW_HEIGHT,
  ICON_MARGIN,
  DEFAULT_VIEWPORT_HEIGHT,
} from './layout';
import type { TaskbarPosition } from './layout';

describe('layout constants', () => {
  describe('taskbar constants', () => {
    it('should have TASKBAR_HEIGHT of 48 pixels', () => {
      expect(TASKBAR_HEIGHT).toBe(48);
    });

    it('should have TASKBAR_HEIGHT_WITH_MARGIN greater than TASKBAR_HEIGHT', () => {
      expect(TASKBAR_HEIGHT_WITH_MARGIN).toBeGreaterThan(TASKBAR_HEIGHT);
      expect(TASKBAR_HEIGHT_WITH_MARGIN).toBe(56);
    });

    it('should have bottom as default position', () => {
      expect(TASKBAR_DEFAULT_POSITION).toBe('bottom');
    });
  });

  describe('TaskbarPosition type', () => {
    it('should allow all position values', () => {
      const positions: TaskbarPosition[] = ['bottom', 'top', 'left', 'right'];
      expect(positions).toHaveLength(4);
    });
  });

  describe('icon grid constants', () => {
    it('should have ICON_COLUMN_WIDTH of 80 pixels', () => {
      expect(ICON_COLUMN_WIDTH).toBe(80);
    });

    it('should have ICON_ROW_HEIGHT of 80 pixels', () => {
      expect(ICON_ROW_HEIGHT).toBe(80);
    });

    it('should have ICON_MARGIN of 20 pixels', () => {
      expect(ICON_MARGIN).toBe(20);
    });

    it('should calculate correct icon spacing', () => {
      const iconWidth = ICON_COLUMN_WIDTH;
      const iconHeight = ICON_ROW_HEIGHT;
      const margin = ICON_MARGIN;

      expect(iconWidth).toBe(80);
      expect(iconHeight).toBe(80);
      expect(margin).toBe(20);

      const firstIconX = margin;
      const secondIconX = margin + iconWidth;
      expect(secondIconX - firstIconX).toBe(iconWidth);

      const firstIconY = margin;
      const secondIconY = margin + iconHeight;
      expect(secondIconY - firstIconY).toBe(iconHeight);
    });
  });

  describe('viewport constants', () => {
    it('should have DEFAULT_VIEWPORT_HEIGHT of 800 pixels', () => {
      expect(DEFAULT_VIEWPORT_HEIGHT).toBe(800);
    });

    it('should be useful for calculating max rows with taskbar', () => {
      const usableHeight = DEFAULT_VIEWPORT_HEIGHT - TASKBAR_HEIGHT;
      const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

      expect(usableHeight).toBe(752);
      expect(maxRows).toBe(9);
    });
  });

  describe('icon positioning calculations', () => {
    it('should calculate correct max rows for common viewport heights', () => {
      const testCases = [
        { viewport: 1080, expectedRows: 12 },
        { viewport: 900, expectedRows: 10 },
        { viewport: 800, expectedRows: 9 },
        { viewport: 768, expectedRows: 8 },
        { viewport: 600, expectedRows: 6 },
        { viewport: 480, expectedRows: 5 },
      ];

      testCases.forEach(({ viewport, expectedRows }) => {
        const usableHeight = viewport - TASKBAR_HEIGHT;
        const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));
        expect(maxRows).toBe(expectedRows);
      });
    });

    it('should calculate minimum 1 row for small viewports', () => {
      const smallViewport = 200;
      const usableHeight = smallViewport - TASKBAR_HEIGHT;
      const maxRows = Math.max(1, Math.floor((usableHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

      expect(maxRows).toBe(1);
    });
  });
});
