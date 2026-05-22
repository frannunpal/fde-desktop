/**
 * buildSceneGraphPipeline Tests
 */
import { describe, it, expect, vi } from 'vitest';
import { buildSceneGraphPipeline } from './buildSceneGraphPipeline';
import { getDefaultValues, type MapboxEffect } from './sceneElementSchemas';
import type { SceneNode, SceneContext } from './types';

/** Mock shadow effect shape used in tests */
interface ShadowEffectMock {
  setProps: (...args: unknown[]) => unknown;
}

const mockCtx: SceneContext = {
  center: [0, 0],
  zoom: 14,
};

function makeNode(schemaType: string, overrides: Partial<SceneNode> = {}): SceneNode {
  return {
    id: `node-${Math.random().toString(36).slice(2, 7)}`,
    schemaType,
    label: schemaType,
    enabled: true,
    visible: true,
    values: { ...getDefaultValues(schemaType), ...(overrides.values || {}) },
    ...overrides,
  };
}

describe('buildSceneGraphPipeline', () => {
  describe('with empty nodes', () => {
    it('returns empty layers and null lighting', () => {
      const result = buildSceneGraphPipeline([], mockCtx);
      expect(result.layers).toHaveLength(0);
      expect(result.lightingEffect).toBeNull();
      expect(result.effects).toHaveLength(0);
      expect(result.mapboxEffects.size).toBe(0);
    });
  });

  describe('with light nodes', () => {
    it('creates a LightingEffect from ambient and directional lights', () => {
      const nodes = [makeNode('ambient-light'), makeNode('directional-light')];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.lightingEffect).not.toBeNull();
      expect(result.effects).toHaveLength(1);
    });

    it('returns null when all lights are disabled', () => {
      const nodes = [makeNode('ambient-light', { enabled: false })];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.lightingEffect).toBeNull();
    });

    it('handles point lights', () => {
      const nodes = [makeNode('point-light')];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.lightingEffect).not.toBeNull();
    });
  });

  describe('with mesh nodes', () => {
    it('collects layers from building-mesh', () => {
      const nodes = [makeNode('building-mesh')];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(Array.isArray(result.layers)).toBe(true);
    });
  });

  describe('with environment nodes', () => {
    it('collects mapbox effects from terrain and fog', () => {
      const nodes = [
        makeNode('terrain', { values: { enabled: true, exaggeration: 1.2 } }),
        makeNode('fog', {
          values: {
            enabled: true,
            color: '#ffffff',
            density: 0.001,
            near: 50,
            far: 500,
          },
        }),
      ];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.mapboxEffects.has('terrain')).toBe(true);
      expect(result.mapboxEffects.has('fog')).toBe(true);
      const fog = result.mapboxEffects.get('fog') as MapboxEffect;
      expect(fog.range).toEqual([50, 500]);
    });

    it('skips disabled environment nodes', () => {
      const nodes = [makeNode('terrain', { enabled: false })];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.mapboxEffects.has('terrain')).toBe(false);
    });
  });

  describe('with default scene', () => {
    it('produces lights from default nodes', () => {
      const nodes = [
        makeNode('ambient-light'),
        makeNode('directional-light'),
        makeNode('fog'),
        makeNode('building-mesh'),
        makeNode('shadow-settings'),
        makeNode('vignette'),
        makeNode('tone-mapping'),
      ];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.lightingEffect).not.toBeNull();
      expect(result.mapboxEffects.has('fog')).toBe(true);
    });
  });

  describe('CSS effects', () => {
    it('returns empty cssEffects with no effect nodes', () => {
      const result = buildSceneGraphPipeline([], mockCtx);
      expect(result.cssEffects).toHaveLength(0);
    });

    it('collects vignette css effect', () => {
      const nodes = [makeNode('vignette')];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.cssEffects).toHaveLength(1);
      expect(result.cssEffects[0].key).toBe('vignette');
      expect(result.cssEffects[0].style.background).toContain('radial-gradient');
      expect(result.cssEffects[0].style.pointerEvents).toBe('none');
    });

    it('collects tone-mapping css effect', () => {
      const nodes = [makeNode('tone-mapping')];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.cssEffects).toHaveLength(1);
      expect(result.cssEffects[0].key).toBe('tone-mapping');
      expect(result.cssEffects[0].style.filter).toContain('brightness');
    });

    it('collects both vignette and tone-mapping effects', () => {
      const nodes = [makeNode('vignette'), makeNode('tone-mapping')];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.cssEffects).toHaveLength(2);
      expect(result.cssEffects.map(fx => fx.key)).toEqual(['vignette', 'tone-mapping']);
    });

    it('skips disabled effect nodes', () => {
      const nodes = [makeNode('vignette', { enabled: false })];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.cssEffects).toHaveLength(0);
    });

    it('vignette intensity and offset affect the gradient', () => {
      const nodes = [
        makeNode('vignette', {
          values: { intensity: 0.8, offset: 0.1 },
        }),
      ];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.cssEffects).toHaveLength(1);
      const bg = result.cssEffects[0].style.background as string;
      expect(bg).toContain('rgba(0,0,0,0.8)');
      expect(bg).toContain('5%'); // offset * 50 = 5
    });

    it('tone-mapping exposure, contrast, and saturation produce correct filter', () => {
      const nodes = [
        makeNode('tone-mapping', {
          values: { exposure: 1.5, contrast: 1.2, saturation: 0.8 },
        }),
      ];
      const result = buildSceneGraphPipeline(nodes, mockCtx);
      expect(result.cssEffects).toHaveLength(1);
      const filter = result.cssEffects[0].style.filter as string;
      expect(filter).toContain('brightness(1.5)');
      expect(filter).toContain('contrast(1.2)');
      expect(filter).toContain('saturate(0.8)');
    });
  });

  describe('Shadow effect lifecycle', () => {
    it('always pushes shadowEffect to effects when non-null, with enabled=true when active', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('shadow-settings')];
      const result = buildSceneGraphPipeline(nodes, mockCtx, shadowEffect);
      expect(shadowEffect.setProps).toHaveBeenCalled();
      expect(result.effects.some(e => e === shadowEffect)).toBe(true);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(true);
    });

    it('keeps shadowEffect in effects with enabled=false when node.enabled is false', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('shadow-settings', { enabled: false })];
      const result = buildSceneGraphPipeline(nodes, mockCtx, shadowEffect);
      expect(result.effects.some(e => e === shadowEffect)).toBe(true);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(false);
    });

    it('keeps shadowEffect in effects with enabled=false when values.enabled is false', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('shadow-settings', { values: { enabled: false } })];
      const result = buildSceneGraphPipeline(nodes, mockCtx, shadowEffect);
      expect(result.effects.some(e => e === shadowEffect)).toBe(true);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(false);
    });

    it('excludes shadowEffect when arg is null', () => {
      const nodes = [makeNode('ambient-light'), makeNode('shadow-settings')];
      const result = buildSceneGraphPipeline(nodes, mockCtx, null);
      expect(result.effects).toHaveLength(1);
      expect(result.lightingEffect).not.toBeNull();
    });

    it('keeps shadowEffect with enabled=false when scannerActive=true', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('shadow-settings')];
      const result = buildSceneGraphPipeline(
        nodes,
        { ...mockCtx, scannerActive: true },
        shadowEffect,
      );
      expect(result.effects.some(e => e === shadowEffect)).toBe(true);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(false);
    });

    it('keeps shadowEffect with enabled=false when sunElevation below minSunElevation', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [
        makeNode('shadow-settings', { values: { enabled: true, minSunElevation: 10 } }),
      ];
      const result = buildSceneGraphPipeline(nodes, { ...mockCtx, sunElevation: 5 }, shadowEffect);
      expect(result.effects.some(e => e === shadowEffect)).toBe(true);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(false);
    });

    it('calls setProps with light direction', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('shadow-settings')];
      buildSceneGraphPipeline(
        nodes,
        { ...mockCtx, sunElevation: 45, getSunDirection: () => [1, 0, 0] },
        shadowEffect,
      );
      expect(shadowEffect.setProps).toHaveBeenCalled();
      expect(shadowEffect.setProps.mock.calls[0][0].lightDirection).toEqual([1, 0, 0]);
    });

    it('always calls setProps (with enabled=false) when shadow-settings disabled', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('shadow-settings', { enabled: false })];
      buildSceneGraphPipeline(nodes, mockCtx, shadowEffect);
      expect(shadowEffect.setProps).toHaveBeenCalled();
      expect(shadowEffect.setProps.mock.calls[0][0].enabled).toBe(false);
    });

    it('adds fallback DirectionalLight when only ambient lights active', () => {
      const nodes = [makeNode('ambient-light')];
      const result = buildSceneGraphPipeline(nodes, mockCtx, null);
      expect(result.lightingEffect).not.toBeNull();
      expect(result.effects).toHaveLength(1);
    });
  });

  describe('scannerActive effects array', () => {
    it('returns LightingEffect even when scannerActive=true (needed for layer transitions)', () => {
      const nodes = [makeNode('ambient-light'), makeNode('directional-light')];
      const result = buildSceneGraphPipeline(nodes, { ...mockCtx, scannerActive: true });
      expect(result.lightingEffect).not.toBeNull();
      expect(result.effects).toHaveLength(1);
    });

    it('returns LightingEffect when scannerActive=false', () => {
      const nodes = [makeNode('ambient-light'), makeNode('directional-light')];
      const result = buildSceneGraphPipeline(nodes, { ...mockCtx, scannerActive: false });
      expect(result.lightingEffect).not.toBeNull();
      expect(result.effects).toHaveLength(1);
      expect(result.effects[0]).toBe(result.lightingEffect);
    });

    it('includes shadowEffect with enabled=false when scannerActive=true', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('ambient-light'), makeNode('shadow-settings')];
      const result = buildSceneGraphPipeline(
        nodes,
        { ...mockCtx, scannerActive: true },
        shadowEffect,
      );
      expect(result.lightingEffect).not.toBeNull();
      expect(result.effects.some(e => e === shadowEffect)).toBe(true);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(false);
    });

    it('includes both effects and sets enabled=true when scannerActive=false and shadows enabled', () => {
      const shadowEffect = { setProps: vi.fn() } as ShadowEffectMock;
      const nodes = [makeNode('ambient-light'), makeNode('shadow-settings')];
      const result = buildSceneGraphPipeline(
        nodes,
        { ...mockCtx, scannerActive: false, sunElevation: 45 },
        shadowEffect,
      );
      expect(result.lightingEffect).not.toBeNull();
      expect(result.effects).toContain(result.lightingEffect);
      expect(result.effects).toContain(shadowEffect);
      const call = shadowEffect.setProps.mock.calls[0][0];
      expect(call.enabled).toBe(true);
    });
  });
});
