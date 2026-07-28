/**
 * Cities Store Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createMockBuilding, createMockGeneratedMapData } from '../../test/testFactories';
import { useCitiesStore } from './citiesStore';

describe('citiesStore', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  describe('initial state', () => {
    it('should have default values', () => {
      const state = useCitiesStore.getState();

      expect(state.seed).toBe('default-city');
      expect(state.viewMode).toBe('3d');
      expect(state.colorSchemeId).toBe('default');
      expect(state.generation.status).toBe('idle');
      expect(state.mapData).toBeNull();
      expect(state.buildings).toEqual([]);
      expect(state.tensorField).toBeNull();
      expect(state.sceneNodes).toEqual([]);
      expect(state.generationWidth).toBe(800);
      expect(state.generationHeight).toBe(600);
    });
  });

  describe('persisted state setters', () => {
    it('should set seed', () => {
      useCitiesStore.getState().setSeed('test-city');
      expect(useCitiesStore.getState().seed).toBe('test-city');
    });

    it('should set view mode', () => {
      useCitiesStore.getState().setViewMode('3d');
      expect(useCitiesStore.getState().viewMode).toBe('3d');
    });

    it('should set color scheme', () => {
      useCitiesStore.getState().setColorSchemeId('apple');
      expect(useCitiesStore.getState().colorSchemeId).toBe('apple');
    });
  });

  describe('generation size', () => {
    it('should have default generation size of 800x600', () => {
      const state = useCitiesStore.getState();
      expect(state.generationWidth).toBe(800);
      expect(state.generationHeight).toBe(600);
    });

    it('should set generation size', () => {
      useCitiesStore.getState().setGenerationSize(1024, 768);
      const state = useCitiesStore.getState();
      expect(state.generationWidth).toBe(1024);
      expect(state.generationHeight).toBe(768);
    });

    it('should allow changing to HD size', () => {
      useCitiesStore.getState().setGenerationSize(1920, 1080);
      const state = useCitiesStore.getState();
      expect(state.generationWidth).toBe(1920);
      expect(state.generationHeight).toBe(1080);
    });
  });

  describe('generation state setters', () => {
    it('should set generation status', () => {
      useCitiesStore.getState().setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');
    });

    it('should set generation phase', () => {
      useCitiesStore.getState().setGenerationPhase('tensor-field', 0.1);
      const gen = useCitiesStore.getState().generation;

      expect(gen.phase).toBe('tensor-field');
      expect(gen.progress).toBe(0.1);
    });

    it('should set generation error', () => {
      useCitiesStore.getState().setGenerationError('Test error');
      const gen = useCitiesStore.getState().generation;

      expect(gen.status).toBe('error');
      expect(gen.error).toBe('Test error');
    });

    it('should reset generation', () => {
      useCitiesStore.getState().setGenerationStatus('generating');
      useCitiesStore.getState().resetGeneration();

      const gen = useCitiesStore.getState().generation;
      expect(gen.status).toBe('idle');
    });

    it('should set generation done with tensorField', () => {
      const mockMapData = createMockGeneratedMapData();
      const mockBuildings = [createMockBuilding({ id: 'b1' })];
      const mockTensorField = null;

      useCitiesStore.getState().setGenerationDone(mockMapData, mockBuildings, mockTensorField);

      const state = useCitiesStore.getState();
      expect(state.generation.status).toBe('done');
      expect(state.mapData).toBe(mockMapData);
      expect(state.buildings).toBe(mockBuildings);
      expect(state.tensorField).toBe(mockTensorField);
    });
  });

  describe('reset', () => {
    it('should reset all state', () => {
      useCitiesStore.getState().setSeed('modified');
      useCitiesStore.getState().setViewMode('3d');
      useCitiesStore.getState().setGenerationStatus('generating');

      useCitiesStore.getState().reset();

      const state = useCitiesStore.getState();
      expect(state.seed).toBe('default-city');
      expect(state.viewMode).toBe('3d');
      expect(state.generation.status).toBe('idle');
      expect(state.sceneNodes).toEqual([]);
    });
  });

  describe('scene graph actions', () => {
    beforeEach(() => {
      useCitiesStore.getState().reset();
    });

    describe('addSceneNode', () => {
      it('should add a node with default values', () => {
        useCitiesStore.getState().addSceneNode('ambient-light', 'My Light');
        const nodes = useCitiesStore.getState().sceneNodes;
        expect(nodes).toHaveLength(1);
        expect(nodes[0].schemaType).toBe('ambient-light');
        expect(nodes[0].label).toBe('My Light');
        expect(nodes[0].enabled).toBe(true);
        expect(nodes[0].values.color).toBe('#ffffff');
        expect(nodes[0].values.intensity).toBe(1.0); // paired with material.ambient=0.3
      });

      it('should auto-generate label from schemaType', () => {
        useCitiesStore.getState().addSceneNode('terrain');
        expect(useCitiesStore.getState().sceneNodes[0].label).toBe('terrain');
      });

      it('should support multiple independent nodes', () => {
        useCitiesStore.getState().addSceneNode('ambient-light', 'Ambient');
        useCitiesStore.getState().addSceneNode('directional-light', 'Sun');
        expect(useCitiesStore.getState().sceneNodes).toHaveLength(2);
        expect(useCitiesStore.getState().sceneNodes[0].values.intensity).toBe(1.0); // paired with material.ambient=0.3
        expect(useCitiesStore.getState().sceneNodes[1].values.directionX).toBe(0.5);
      });
    });

    describe('removeSceneNode', () => {
      it('should remove a node by id', () => {
        useCitiesStore.getState().addSceneNode('fog', 'Fog');
        const id = useCitiesStore.getState().sceneNodes[0].id;
        useCitiesStore.getState().removeSceneNode(id);
        expect(useCitiesStore.getState().sceneNodes).toHaveLength(0);
      });

      it('should do nothing when id does not exist', () => {
        useCitiesStore.getState().addSceneNode('terrain');
        useCitiesStore.getState().removeSceneNode('nonexistent');
        expect(useCitiesStore.getState().sceneNodes).toHaveLength(1);
      });
    });

    describe('updateNodeProperty', () => {
      it('should update a single property', () => {
        useCitiesStore.getState().addSceneNode('ambient-light');
        const id = useCitiesStore.getState().sceneNodes[0].id;
        useCitiesStore.getState().updateNodeProperty(id, 'intensity', 0.8);
        expect(useCitiesStore.getState().sceneNodes[0].values.intensity).toBe(0.8);
      });

      it('should not affect other nodes', () => {
        useCitiesStore.getState().addSceneNode('ambient-light', 'A');
        useCitiesStore.getState().addSceneNode('ambient-light', 'B');
        const idA = useCitiesStore.getState().sceneNodes[0].id;
        useCitiesStore.getState().updateNodeProperty(idA, 'intensity', 0.9);
        expect(useCitiesStore.getState().sceneNodes[0].values.intensity).toBe(0.9);
        expect(useCitiesStore.getState().sceneNodes[1].values.intensity).toBe(1.0);
      });

      it('should add new property if key does not exist', () => {
        useCitiesStore.getState().addSceneNode('terrain');
        const id = useCitiesStore.getState().sceneNodes[0].id;
        useCitiesStore.getState().updateNodeProperty(id, 'customField', 'hello');
        expect(useCitiesStore.getState().sceneNodes[0].values.customField).toBe('hello');
      });
    });

    describe('toggleNode', () => {
      it('should flip enabled state', () => {
        useCitiesStore.getState().addSceneNode('fog');
        const id = useCitiesStore.getState().sceneNodes[0].id;
        expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(true);
        useCitiesStore.getState().toggleNode(id);
        expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(false);
        useCitiesStore.getState().toggleNode(id);
        expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(true);
      });
    });

    describe('moveNode', () => {
      it('should reorder nodes', () => {
        useCitiesStore.getState().addSceneNode('terrain', 'A');
        useCitiesStore.getState().addSceneNode('terrain', 'B');
        useCitiesStore.getState().addSceneNode('terrain', 'C');
        const idA = useCitiesStore.getState().sceneNodes[0].id;
        const idC = useCitiesStore.getState().sceneNodes[2].id;

        useCitiesStore.getState().moveNode(idC, 0);
        expect(useCitiesStore.getState().sceneNodes[0].label).toBe('C');
        expect(useCitiesStore.getState().sceneNodes[1].label).toBe('A');
        expect(useCitiesStore.getState().sceneNodes[2].label).toBe('B');

        useCitiesStore.getState().moveNode(idA, 2);
        expect(useCitiesStore.getState().sceneNodes[0].label).toBe('C');
        expect(useCitiesStore.getState().sceneNodes[1].label).toBe('B');
        expect(useCitiesStore.getState().sceneNodes[2].label).toBe('A');
      });

      it('should do nothing when node id not found', () => {
        useCitiesStore.getState().addSceneNode('terrain', 'A');
        useCitiesStore.getState().moveNode('nonexistent', 0);
        expect(useCitiesStore.getState().sceneNodes).toHaveLength(1);
      });
    });

    describe('createDefaultScene', () => {
      it('should create 15 default nodes', () => {
        useCitiesStore.getState().createDefaultScene();
        const nodes = useCitiesStore.getState().sceneNodes;
        expect(nodes).toHaveLength(15);
      });

      it('should create nodes with terrain, fog, meshes, lights, effects, camera, time and style', () => {
        useCitiesStore.getState().createDefaultScene();
        const types = useCitiesStore.getState().sceneNodes.map(n => n.schemaType);
        expect(types).toContain('terrain');
        expect(types).toContain('fog');
        expect(types).toContain('building-mesh');
        expect(types).toContain('road-mesh');
        expect(types).toContain('ambient-light');
        expect(types).toContain('directional-light');
        expect(types).toContain('vignette');
        expect(types).toContain('shadow-settings');
      });

      it('should be idempotent (not recreate if nodes exist)', () => {
        useCitiesStore.getState().createDefaultScene();
        useCitiesStore.getState().createDefaultScene();
        expect(useCitiesStore.getState().sceneNodes).toHaveLength(15);
      });

      it('should set default values for directional-light', () => {
        useCitiesStore.getState().createDefaultScene();
        const sun = useCitiesStore
          .getState()
          .sceneNodes.find(n => n.schemaType === 'directional-light');
        expect(sun).toBeDefined();
        expect(sun!.values.color).toBe('#ffee88');
        expect(sun!.values.intensity).toBe(1.5); // Research: 0.5-2.0
        expect(sun!.values.directionX).toBe(0.5);
        expect(sun!.values.directionY).toBe(-1);
        expect(sun!.values.castShadow).toBe(true);
      });
    });
  });

  // ==========================================================================
  // Bugfix: v5 migration applies new lighting defaults from Obsidian research
  // ==========================================================================

  describe('v5 migration — lighting defaults from research', () => {
    it('default sunAngle is 135° (Southeast mid-morning)', () => {
      expect(useCitiesStore.getState().sunAngle).toBe(135);
    });

    it('default sunElevation is 35° (~balanced shadows)', () => {
      expect(useCitiesStore.getState().sunElevation).toBe(35);
    });

    it('default ambientIntensity is 0.2 (research: 0.05-0.2 para no aplanar)', () => {
      expect(useCitiesStore.getState().ambientIntensity).toBe(0.2);
    });

    it('default directionalIntensity is 1.5 (research: 0.5-2.0 for contrast)', () => {
      expect(useCitiesStore.getState().directionalIntensity).toBe(1.5);
    });

    it('default timeOfDay is 9.5 (mid-morning ~35° elevation)', () => {
      expect(useCitiesStore.getState().timeOfDay).toBe(9.5);
    });

    it('default fogColor is warm tint #f0ece0 (antes era #ffffff)', () => {
      expect(useCitiesStore.getState().fogColor).toBe('#f0ece0');
    });

    it('default vignetteIntensity is 0.2 (research: 0.2 day, 0.6 night)', () => {
      expect(useCitiesStore.getState().vignetteIntensity).toBe(0.2);
    });

    it('default toneMappingExposure is 1.2 (antes era 1.0)', () => {
      expect(useCitiesStore.getState().toneMappingExposure).toBe(1.2);
    });

    it('sunColor is a valid warm-white hex for mid-morning', () => {
      const color = useCitiesStore.getState().sunColor;
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      // Sanity check: should be a warm/neutral tone, not night-blue
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const _b = parseInt(color.slice(5, 7), 16);
      expect(r).toBeGreaterThanOrEqual(200);
      expect(g).toBeGreaterThanOrEqual(200);
    });
  });

  // ==========================================================================
  // Scanner state — Theatre-controlled scanner uniforms
  // ==========================================================================

  describe('scanner state', () => {
    it('scannerEnabled defaults to false', () => {
      expect(useCitiesStore.getState().scannerEnabled).toBe(false);
    });

    it('scanColor defaults to bright cyan', () => {
      expect(useCitiesStore.getState().scanColor).toBe('#00ccff');
    });

    it('scanSpeed defaults to 0.7', () => {
      expect(useCitiesStore.getState().scanSpeed).toBe(0.7);
    });

    it('dotColor defaults to muted blue', () => {
      expect(useCitiesStore.getState().dotColor).toBe('#436e84');
    });

    it('dotDensity defaults to 12', () => {
      expect(useCitiesStore.getState().dotDensity).toBe(12);
    });

    it('dotOpacity defaults to 0.4', () => {
      expect(useCitiesStore.getState().dotOpacity).toBe(0.4);
    });

    it('setScannerEnabled toggles the scanner', () => {
      useCitiesStore.getState().setScannerEnabled(true);
      expect(useCitiesStore.getState().scannerEnabled).toBe(true);
      useCitiesStore.getState().setScannerEnabled(false);
      expect(useCitiesStore.getState().scannerEnabled).toBe(false);
    });

    it('setScanColor updates scan color', () => {
      useCitiesStore.getState().setScanColor('#ff0000');
      expect(useCitiesStore.getState().scanColor).toBe('#ff0000');
    });

    it('setScanSpeed updates scan speed', () => {
      useCitiesStore.getState().setScanSpeed(1.5);
      expect(useCitiesStore.getState().scanSpeed).toBe(1.5);
    });

    it('setDotColor updates dot color', () => {
      useCitiesStore.getState().setDotColor('#00ff00');
      expect(useCitiesStore.getState().dotColor).toBe('#00ff00');
    });

    it('setDotDensity updates dot density', () => {
      useCitiesStore.getState().setDotDensity(20);
      expect(useCitiesStore.getState().dotDensity).toBe(20);
    });

    it('setDotOpacity updates dot opacity', () => {
      useCitiesStore.getState().setDotOpacity(0.8);
      expect(useCitiesStore.getState().dotOpacity).toBe(0.8);
    });

    it('reset restores all scanner fields to defaults', () => {
      useCitiesStore.getState().setScannerEnabled(true);
      useCitiesStore.getState().setScanColor('#ffffff');
      useCitiesStore.getState().setScanSpeed(2.5);
      useCitiesStore.getState().reset();
      const s = useCitiesStore.getState();
      expect(s.scannerEnabled).toBe(false);
      expect(s.scanColor).toBe('#00ccff');
      expect(s.scanSpeed).toBe(0.7);
    });
  });

  // ==========================================================================
  // Window reflection intensity — disabled by default (causes view-dependent shimmer)
  // ==========================================================================

  describe('window material defaults', () => {
    it('windowReflectionIntensity defaults to 0', () => {
      expect(useCitiesStore.getState().windowReflectionIntensity).toBe(0);
    });
  });

  // ==========================================================================
  // selectedPropertyGroup — Theatre panel property group selection
  // ==========================================================================

  describe('selectedPropertyGroup', () => {
    it('defaults to null', () => {
      expect(useCitiesStore.getState().selectedPropertyGroup).toBeNull();
    });

    it('setSelectedPropertyGroup sets the group', () => {
      useCitiesStore.getState().setSelectedPropertyGroup('Buildings');
      expect(useCitiesStore.getState().selectedPropertyGroup).toBe('Buildings');
    });

    it('setSelectedPropertyGroup can be set to Scanner', () => {
      useCitiesStore.getState().setSelectedPropertyGroup('Scanner');
      expect(useCitiesStore.getState().selectedPropertyGroup).toBe('Scanner');
    });

    it('setSelectedPropertyGroup(null) clears the selection', () => {
      useCitiesStore.getState().setSelectedPropertyGroup('Scanner');
      useCitiesStore.getState().setSelectedPropertyGroup(null);
      expect(useCitiesStore.getState().selectedPropertyGroup).toBeNull();
    });

    it('reset clears selectedPropertyGroup', () => {
      useCitiesStore.getState().setSelectedPropertyGroup('Roads');
      useCitiesStore.getState().reset();
      expect(useCitiesStore.getState().selectedPropertyGroup).toBeNull();
    });
  });

  describe('environment detection (isDev)', () => {
    it('should default to 2d in dev environment (localhost)', () => {
      // In jsdom/vitest, window.location.hostname is 'localhost'
      // so isDev() returns true -> viewMode should be '2d'
      const state = useCitiesStore.getState();
      expect(state.viewMode).toBe('2d');
    });

    it('setViewMode should work regardless of environment', () => {
      useCitiesStore.getState().setViewMode('3d-sun');
      expect(useCitiesStore.getState().viewMode).toBe('3d-sun');

      useCitiesStore.getState().setViewMode('3d');
      expect(useCitiesStore.getState().viewMode).toBe('3d');

      useCitiesStore.getState().setViewMode('2d');
      expect(useCitiesStore.getState().viewMode).toBe('2d');
    });
  });
});
