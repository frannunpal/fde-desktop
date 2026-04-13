/**
 * DebugRenderer Tests
 */

import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import { DebugRenderer, DEFAULT_DEBUG_OPTIONS } from './DebugRenderer';
import { TensorField } from '../../domain/geometry/TensorField';
import { BasisField } from '../../domain/geometry/BasisField';
import { setupDomEnvironment } from '../../test-utils/dom-mock';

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
    tensorField.addGrid(new Vector2(200, 200), 100);
    tensorField.addGrid(new Vector2(400, 400), 100);
    renderer = new DebugRenderer(controller, wrapper, tensorField, DEFAULT_DEBUG_OPTIONS);
  });

  describe('constructor', () => {
    it('should create renderer with default options', () => {
      const options = renderer.getOptions();
      expect(options.showTensors).toBe(true);
      expect(options.showCenters).toBe(true);
      expect(options.showGridLines).toBe(false);
      expect(options.tensorSpacing).toBe(50);
    });

    it('should accept custom options', () => {
      const customRenderer = new DebugRenderer(controller, wrapper, tensorField, {
        showTensors: false,
        showCenters: false,
        showGridLines: true,
        tensorSpacing: 25,
      });
      const options = customRenderer.getOptions();
      expect(options.showTensors).toBe(false);
      expect(options.showCenters).toBe(false);
      expect(options.showGridLines).toBe(true);
      expect(options.tensorSpacing).toBe(25);
    });
  });

  describe('draw', () => {
    it('should render without errors', () => {
      expect(() => renderer.draw()).not.toThrow();
    });

    it('should render with grid lines enabled', () => {
      const customRenderer = new DebugRenderer(controller, wrapper, tensorField, {
        ...DEFAULT_DEBUG_OPTIONS,
        showGridLines: true,
      });
      expect(() => customRenderer.draw()).not.toThrow();
    });

    it('should render without tensors', () => {
      const customRenderer = new DebugRenderer(controller, wrapper, tensorField, {
        ...DEFAULT_DEBUG_OPTIONS,
        showTensors: false,
        showCenters: true,
      });
      expect(() => customRenderer.draw()).not.toThrow();
    });
  });

  describe('updateOptions', () => {
    it('should update options at runtime', () => {
      renderer.updateOptions({ tensorSpacing: 100 });
      const options = renderer.getOptions();
      expect(options.tensorSpacing).toBe(100);
    });

    it('should toggle tensor visibility', () => {
      renderer.updateOptions({ showTensors: false });
      const options = renderer.getOptions();
      expect(options.showTensors).toBe(false);
    });
  });

  describe('getOptions', () => {
    it('should return options object', () => {
      const options = renderer.getOptions();
      expect(options).toBeDefined();
    });

    it('should reflect runtime option changes', () => {
      renderer.updateOptions({ showTensors: false });
      const options = renderer.getOptions();
      expect(options.showTensors).toBe(false);
    });
  });
});
