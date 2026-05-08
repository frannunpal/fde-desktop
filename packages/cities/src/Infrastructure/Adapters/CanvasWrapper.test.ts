/**
 * CanvasWrapper Tests
 *
 * Note: Tests verify the wrapper interface works correctly.
 * Uses jsdom canvas which provides real 2D context.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { CanvasWrapper } from './CanvasWrapper';
import { createCanvasElement } from '../../Shared/Testing/Utils';

describe('CanvasWrapper', () => {
  let canvas: HTMLCanvasElement;
  let _ctx: CanvasRenderingContext2D;
  let wrapper: CanvasWrapper;

  beforeEach(() => {
    const result = createCanvasElement(800, 600);
    canvas = result.canvas;
    _ctx = result.ctx;
    wrapper = new CanvasWrapper(canvas, 800, 600);
  });

  describe('constructor', () => {
    it('should create wrapper with correct dimensions', () => {
      expect(wrapper.width).toBe(800);
      expect(wrapper.height).toBe(600);
    });

    it('should have 2D context', () => {
      expect(wrapper.ctx).toBeDefined();
    });
  });

  describe('updateContainerSize', () => {
    it('should update dimensions', () => {
      wrapper.updateContainerSize(1024, 768);

      expect(wrapper.width).toBe(1024);
      expect(wrapper.height).toBe(768);
    });
  });

  describe('style methods', () => {
    it('should set fill style', () => {
      wrapper.setFillStyle('#ff0000');
      expect(wrapper.ctx.fillStyle).toBe('#ff0000');
    });

    it('should set stroke style', () => {
      wrapper.setStrokeStyle('#00ff00');
      expect(wrapper.ctx.strokeStyle).toBe('#00ff00');
    });

    it('should set line width', () => {
      wrapper.setLineWidth(5);
      expect(wrapper.ctx.lineWidth).toBe(5);
    });

    it('should set global alpha', () => {
      wrapper.setGlobalAlpha(0.5);
      expect(wrapper.ctx.globalAlpha).toBe(0.5);
    });
  });

  describe('drawing methods', () => {
    it('should draw polygon without errors', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];

      expect(() => wrapper.drawPolygon(polygon)).not.toThrow();
    });

    it('should handle polygon with less than 3 points', () => {
      const invalidPolygon = [new Vector2(0, 0), new Vector2(100, 0)];

      expect(() => wrapper.drawPolygon(invalidPolygon)).not.toThrow();
    });

    it('should draw polyline without errors', () => {
      const line = [new Vector2(0, 0), new Vector2(100, 100), new Vector2(200, 50)];

      expect(() => wrapper.drawPolyline(line)).not.toThrow();
    });

    it('should handle polyline with less than 2 points', () => {
      const invalidLine = [new Vector2(0, 0)];

      expect(() => wrapper.drawPolyline(invalidLine)).not.toThrow();
    });

    it('should draw rectangle without errors', () => {
      expect(() => wrapper.drawRectangle(10, 10, 100, 50)).not.toThrow();
    });

    it('should draw circle without errors', () => {
      expect(() => wrapper.drawCircle(new Vector2(50, 50), 25)).not.toThrow();
    });

    it('should draw line without errors', () => {
      expect(() => wrapper.drawLine(new Vector2(0, 0), new Vector2(100, 100))).not.toThrow();
    });

    it('should draw cross without errors', () => {
      expect(() => wrapper.drawCross(new Vector2(50, 50), 10)).not.toThrow();
    });

    it('should draw text without errors', () => {
      expect(() => wrapper.drawText('Hello', new Vector2(10, 10))).not.toThrow();
    });
  });

  describe('path operations', () => {
    it('should support manual path creation', () => {
      expect(() => {
        wrapper.beginPath();
        wrapper.moveTo(new Vector2(0, 0));
        wrapper.lineTo(new Vector2(100, 0));
        wrapper.lineTo(new Vector2(100, 100));
        wrapper.closePath();
        wrapper.fill();
        wrapper.stroke();
      }).not.toThrow();
    });
  });

  describe('clearCanvas', () => {
    it('should clear canvas without errors', () => {
      expect(() => wrapper.clearCanvas()).not.toThrow();
    });
  });
});
