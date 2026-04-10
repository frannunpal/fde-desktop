/**
 * DebugRenderer Tests
 */

import { describe, it, expect, beforeEach, beforeAll } from 'bun:test';
import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import { DebugRenderer, DEFAULT_DEBUG_OPTIONS } from './DebugRenderer';
import { TensorField } from '@/domain/geometry/TensorField';
import { GridBasisField } from '@/domain/geometry/BasisField';
import { setupDomEnvironment } from '@/test-utils/dom-mock';

describe('DebugRenderer', () => {
  let canvas: HTMLCanvasElement;
  let wrapper: CanvasWrapper;
  let controller: DomainController;
  let tensorField: TensorField;
  let renderer: DebugRenderer;

  beforeAll(() => {
    setupDomEnvironment();
  });

  beforeEach(() => {
    canvas = document.createElement('canvas');
    wrapper = new CanvasWrapper(canvas, 800, 600);
    controller = new DomainController(800, 600);
    tensorField = new TensorField();

    // Add a simple grid field for testing
    tensorField.addField(
      new GridBasisField(new Vector2(400, 300), 500, 0.01, Math.PI / 4)
    );

    renderer = new DebugRenderer(controller, wrapper, tensorField);
  });

  describe('constructor', () => {
    it('should create renderer with default options', () => {
      const options = renderer.getOptions();
      expect(options.showTensors).toBe(DEFAULT_DEBUG_OPTIONS.showTensors);
      expect(options.showCenters).toBe(DEFAULT_DEBUG_OPTIONS.showCenters);
    });

    it('should accept custom options', () => {
      const customRenderer = new DebugRenderer(controller, wrapper, tensorField, {
        showTensors: false,
        showCenters: true,
        showGridLines: true,
        tensorSpacing: 100,
      });

      const options = customRenderer.getOptions();
      expect(options.showTensors).toBe(false);
      expect(options.tensorSpacing).toBe(100);
    });
  });

  describe('draw', () => {
    it('should draw without errors', () => {
      expect(() => renderer.draw()).not.toThrow();
    });

    it('should draw with tensors disabled', () => {
      renderer.updateOptions({ showTensors: false });
      expect(() => renderer.draw()).not.toThrow();
    });

    it('should draw with centers disabled', () => {
      renderer.updateOptions({ showCenters: false });
      expect(() => renderer.draw()).not.toThrow();
    });

    it('should draw with grid lines enabled', () => {
      renderer.updateOptions({ showGridLines: true });
      expect(() => renderer.draw()).not.toThrow();
    });

    it('should draw with all features disabled', () => {
      renderer.updateOptions({
        showTensors: false,
        showCenters: false,
        showGridLines: false,
      });
      expect(() => renderer.draw()).not.toThrow();
    });
  });

  describe('updateOptions', () => {
    it('should update individual options', () => {
      renderer.updateOptions({ tensorSpacing: 25 });
      const options = renderer.getOptions();
      expect(options.tensorSpacing).toBe(25);
      // Other options should remain unchanged
      expect(options.showTensors).toBe(DEFAULT_DEBUG_OPTIONS.showTensors);
    });

    it('should update multiple options', () => {
      renderer.updateOptions({
        showTensors: false,
        showGridLines: true,
        tensorSpacing: 50,
      });
      const options = renderer.getOptions();
      expect(options.showTensors).toBe(false);
      expect(options.showGridLines).toBe(true);
      expect(options.tensorSpacing).toBe(50);
    });
  });

  describe('tensor field with radial fields', () => {
    it('should handle radial fields', () => {
      // Add a radial field
      const field = tensorField as TensorField;
      field.addRadial(new Vector2(200, 200), 100, 0.01);

      expect(() => renderer.draw()).not.toThrow();
    });
  });

  describe('zoom handling', () => {
    it('should draw correctly at different zoom levels', () => {
      controller.zoom = 2;
      expect(() => renderer.draw()).not.toThrow();

      controller.zoom = 0.5;
      expect(() => renderer.draw()).not.toThrow();

      controller.zoom = 10;
      expect(() => renderer.draw()).not.toThrow();
    });
  });

  describe('spacing', () => {
    it('should handle different tensor spacing', () => {
      renderer.updateOptions({ tensorSpacing: 10 });
      expect(() => renderer.draw()).not.toThrow();

      renderer.updateOptions({ tensorSpacing: 100 });
      expect(() => renderer.draw()).not.toThrow();
    });
  });
});