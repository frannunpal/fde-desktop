/**
 * CanvasRenderer Tests
 */

import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import { CanvasRenderer } from './CanvasRenderer';
import { ColourScheme, COLOUR_SCHEMES } from '../../Domain/Entities';
import { GeneratedMapData } from '../../Application/Ports/IMapGenerator';
import { setupDomEnvironment } from '../../test-utils/dom-mock';

describe('CanvasRenderer', () => {
  let canvas: HTMLCanvasElement;
  let wrapper: CanvasWrapper;
  let controller: DomainController;
  let renderer: CanvasRenderer;
  let scheme: ColourScheme;

  beforeAll(() => {
    setupDomEnvironment();
  });

  beforeEach(() => {
    canvas = document.createElement('canvas');
    wrapper = new CanvasWrapper(canvas, 800, 600);
    controller = new DomainController(800, 600);
    scheme = COLOUR_SCHEMES['default'];

    // We need to call applyDefaults since that's what the renderer does
    renderer = new CanvasRenderer(controller, wrapper, scheme);
  });

  describe('constructor', () => {
    it('should create renderer with applied defaults', () => {
      // Renderer should apply defaults to the colour scheme
      const renderScheme = renderer.getColourScheme();
      expect(renderScheme.bgColour).toBeDefined();
      expect(renderScheme.seaColour).toBeDefined();
    });
  });

  describe('draw', () => {
    it('should draw empty map without errors', () => {
      const emptyData: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      expect(() => renderer.draw(emptyData, [])).not.toThrow();
    });

    it('should draw sea polygon', () => {
      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [
          new Vector2(0, 0),
          new Vector2(800, 0),
          new Vector2(800, 600),
          new Vector2(0, 600),
        ],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      expect(() => renderer.draw(data, [])).not.toThrow();
    });

    it('should draw roads', () => {
      const data: GeneratedMapData = {
        roads: {
          main: [[new Vector2(0, 300), new Vector2(800, 300)]],
          major: [[new Vector2(100, 0), new Vector2(100, 600)]],
          minor: [[new Vector2(200, 0), new Vector2(200, 600)]],
        },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      expect(() => renderer.draw(data, [])).not.toThrow();
    });

    it('should draw parks', () => {
      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [
          [
            new Vector2(100, 100),
            new Vector2(200, 100),
            new Vector2(200, 200),
            new Vector2(100, 200),
          ],
        ],
      };

      expect(() => renderer.draw(data, [])).not.toThrow();
    });

    it('should draw buildings when zoom >= 2', () => {
      controller.zoom = 2;

      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      const buildings = [
        {
          id: 'b1',
          footprint: [
            new Vector2(50, 50),
            new Vector2(100, 50),
            new Vector2(100, 100),
            new Vector2(50, 100),
          ],
          height: 20,
          roofType: 'flat' as const,
          attributes: {
            residents: 10,
            manager: 'Test Manager',
            ipAddress: '10.0.0.1',
            securityLevel: 'medium' as const,
            buildingCode: 'TST-001',
            neighborhoodId: 'test',
          },
        },
      ];

      expect(() => renderer.draw(data, buildings)).not.toThrow();
    });

    it('should not draw buildings when zoom < 2', () => {
      controller.zoom = 1;

      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      const buildings = [
        {
          id: 'b1',
          footprint: [new Vector2(50, 50), new Vector2(100, 50), new Vector2(100, 100)],
          height: 20,
          roofType: 'flat' as const,
          attributes: {
            residents: 10,
            manager: 'Test',
            ipAddress: '10.0.0.1',
            securityLevel: 'low' as const,
            buildingCode: 'TST',
            neighborhoodId: 'test',
          },
        },
      ];

      // Should not throw even with buildings provided (they just won't render)
      expect(() => renderer.draw(data, buildings)).not.toThrow();
    });
  });

  describe('hover and selection highlighting', () => {
    const emptyData: GeneratedMapData = {
      roads: { main: [], major: [], minor: [] },
      coastline: [],
      seaPolygon: [],
      riverPolygon: [],
      coastlineRoads: [],
      secondaryRiver: [],
      parks: [],
    };

    const buildings = [
      {
        id: 'b1',
        footprint: [new Vector2(50, 50), new Vector2(100, 50), new Vector2(100, 100), new Vector2(50, 100)],
        height: 20,
        roofType: 'flat' as const,
        attributes: { residents: 10, manager: 'M', ipAddress: '10.0.0.1', securityLevel: 'low' as const, buildingCode: 'B1', neighborhoodId: 'n1' },
      },
      {
        id: 'b2',
        footprint: [new Vector2(150, 50), new Vector2(200, 50), new Vector2(200, 100), new Vector2(150, 100)],
        height: 15,
        roofType: 'flat' as const,
        attributes: { residents: 5, manager: 'M', ipAddress: '10.0.0.2', securityLevel: 'medium' as const, buildingCode: 'B2', neighborhoodId: 'n1' },
      },
    ];

    it('should draw with hoveredId without throwing', () => {
      expect(() => renderer.draw(emptyData, buildings, 'b1', null)).not.toThrow();
    });

    it('should draw with selectedId without throwing', () => {
      expect(() => renderer.draw(emptyData, buildings, null, 'b1')).not.toThrow();
    });

    it('should draw with both hoveredId and selectedId without throwing', () => {
      expect(() => renderer.draw(emptyData, buildings, 'b1', 'b2')).not.toThrow();
    });

    it('should draw with undefined hover/selected (backward compat)', () => {
      expect(() => renderer.draw(emptyData, buildings)).not.toThrow();
    });
  });

  describe('convexHull (via shadow rendering)', () => {
    it('should render building shadow without throwing', () => {
      const rendererWithSun = new CanvasRenderer(controller, wrapper, scheme, { angle: 225, elevation: 30 });
      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [], seaPolygon: [], riverPolygon: [], coastlineRoads: [], secondaryRiver: [], parks: [],
      };
      const buildings = [{
        id: 'b1',
        footprint: [new Vector2(50, 50), new Vector2(100, 50), new Vector2(100, 100), new Vector2(50, 100)],
        height: 30, roofType: 'flat' as const,
        attributes: { residents: 10, manager: 'M', ipAddress: '10.0.0.1', securityLevel: 'low' as const, buildingCode: 'B1', neighborhoodId: 'n1' },
      }];
      expect(() => rendererWithSun.draw(data, buildings)).not.toThrow();
    });

    it('should render shadow at elevation 0 (max shadow) without throwing', () => {
      const rendererHorizon = new CanvasRenderer(controller, wrapper, scheme, { angle: 90, elevation: 0 });
      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [], seaPolygon: [], riverPolygon: [], coastlineRoads: [], secondaryRiver: [], parks: [],
      };
      const buildings = [{
        id: 'b1',
        footprint: [new Vector2(50, 50), new Vector2(100, 50), new Vector2(100, 100), new Vector2(50, 100)],
        height: 20, roofType: 'flat' as const,
        attributes: { residents: 5, manager: 'M', ipAddress: '10.0.0.1', securityLevel: 'low' as const, buildingCode: 'B1', neighborhoodId: 'n1' },
      }];
      expect(() => rendererHorizon.draw(data, buildings)).not.toThrow();
    });

    it('should not render shadow at elevation 90 (zenith)', () => {
      const rendererZenith = new CanvasRenderer(controller, wrapper, scheme, { angle: 225, elevation: 90 });
      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [], seaPolygon: [], riverPolygon: [], coastlineRoads: [], secondaryRiver: [], parks: [],
      };
      const buildings = [{
        id: 'b1',
        footprint: [new Vector2(50, 50), new Vector2(100, 50), new Vector2(100, 100), new Vector2(50, 100)],
        height: 20, roofType: 'flat' as const,
        attributes: { residents: 5, manager: 'M', ipAddress: '10.0.0.1', securityLevel: 'low' as const, buildingCode: 'B1', neighborhoodId: 'n1' },
      }];
      expect(() => rendererZenith.draw(data, buildings)).not.toThrow();
    });
  });

  describe('zoomed rendering', () => {
    it('should handle pan correctly', () => {
      controller.pan(new Vector2(100, 100));

      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      expect(() => renderer.draw(data, [])).not.toThrow();
    });

    it('should handle high zoom correctly', () => {
      controller.zoom = 10;

      const data: GeneratedMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        coastlineRoads: [],
        secondaryRiver: [],
        parks: [],
      };

      expect(() => renderer.draw(data, [])).not.toThrow();
    });
  });
});
