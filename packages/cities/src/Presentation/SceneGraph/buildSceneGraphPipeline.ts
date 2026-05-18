/**
 * buildSceneGraphPipeline — Converts scene graph nodes into deck.gl
 * layers, lights, effects, and Mapbox effects.
 *
 * Pure function (not a React hook) so it can be used in any context.
 * Wrap in useMemo() when used in React components.
 *
 * Each node's schemaType determines which SceneElementSchema function
 * is called to produce the rendered output.
 *
 * Shadow effect lifecycle: the caller is responsible for keeping a stable
 * ShadowMapEffect instance across renders. Pass it as `shadowEffect`; the
 * pipeline will call setProps() on it with the latest params and include it
 * in the returned effects array (or omit it when shadows are off/below min
 * elevation). This avoids destroying and recreating the FBO every frame.
 */
import { LightingEffect } from '@deck.gl/core';
import { AmbientLight, DirectionalLight, PointLight } from '@deck.gl/core';
import type { Effect, Layer } from '@deck.gl/core';
import { SCENE_ELEMENT_SCHEMAS } from './sceneElementSchemas';
import type { SceneNode, SceneContext, CssEffect } from './types';
import { ShadowMapEffect } from './ShadowMapEffect';

export { ShadowMapEffect };

type Light = AmbientLight | DirectionalLight | PointLight;

export interface RenderPipeline {
  layers: Layer[];
  lightingEffect: LightingEffect | null;
  effects: Effect[];
  mapboxEffects: Map<string, unknown>;
  cssEffects: CssEffect[];
}

/**
 * Build deck.gl layers from scene nodes that have toDeckGlLayers.
 */
function collectLayers(nodes: SceneNode[], ctx: SceneContext): Layer[] {
  const layers: Layer[] = [];
  for (const node of nodes) {
    if (!node.enabled) continue;
    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toDeckGlLayers) continue;
    const nodeLayers = schema.toDeckGlLayers(node, ctx);
    for (const l of nodeLayers) {
      layers.push(l);
    }
  }
  return layers;
}

/**
 * Build a LightingEffect from scene nodes that have toDeckGlLights.
 */
function buildLightingEffect(nodes: SceneNode[], ctx: SceneContext): LightingEffect | null {
  const lights: Record<string, Light> = {};
  for (const node of nodes) {
    if (!node.enabled) continue;
    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toDeckGlLights) continue;
    const nodeLights = schema.toDeckGlLights(node, ctx);
    for (const light of nodeLights) {
      lights[`${node.id}-${light.id}`] = light;
    }
  }
  if (Object.keys(lights).length === 0) return null;
  return new LightingEffect(lights);
}

/**
 * Collect Mapbox native effects (terrain, fog) from nodes.
 */
function collectMapboxEffects(nodes: SceneNode[], ctx: SceneContext): Map<string, unknown> {
  const effects = new Map<string, unknown>();
  for (const node of nodes) {
    if (!node.enabled) continue;
    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toMapboxEffects) continue;
    const nodeEffects = schema.toMapboxEffects(node, ctx);
    for (const fx of nodeEffects) {
      effects.set(fx.type as string, fx);
    }
  }
  return effects;
}

/**
 * Collect CSS-based post-processing effects (vignette, tone-mapping)
 * from scene nodes that have toCssEffects.
 */
function collectCssEffects(nodes: SceneNode[]): CssEffect[] {
  const effects: CssEffect[] = [];
  for (const node of nodes) {
    if (!node.enabled) continue;
    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toCssEffects) continue;
    const nodeEffects = schema.toCssEffects(node);
    for (const fx of nodeEffects) {
      effects.push(fx);
    }
  }
  return effects;
}

/**
 * Build the complete render pipeline from scene graph nodes.
 *
 * @param nodes — scene nodes from the store (sceneNodes)
 * @param ctx — shared context with map data, center, sun direction, etc.
 * @param shadowEffect — stable ShadowMapEffect instance owned by the caller.
 *   When shadows are active the pipeline calls setProps() on it and includes
 *   it in the returned effects array. When shadows are off it is omitted.
 *   Pass null to disable shadows entirely (no FBO allocation).
 * @returns render pipeline object
 */
export function buildSceneGraphPipeline(
  nodes: SceneNode[],
  ctx: SceneContext,
  shadowEffect: ShadowMapEffect | null = null,
): RenderPipeline {
  const layers = collectLayers(nodes, ctx);
  const lightingEffect = buildLightingEffect(nodes, ctx);
  const effects: Effect[] = lightingEffect ? [lightingEffect] : [];
  const mapboxEffects = collectMapboxEffects(nodes, ctx);
  const cssEffects = collectCssEffects(nodes);

  const shadowNode = nodes.find(
    n => n.schemaType === 'shadow-settings' && n.enabled && n.values.enabled,
  );

  if (shadowNode && shadowEffect) {
    const sunElevation = ctx.sunElevation ?? 90;
    const minSunElevation = (shadowNode.values.minSunElevation as number) ?? 3;

    if (sunElevation >= minSunElevation) {
      const lightDirection = ctx.getSunDirection?.() ?? [0, 1, 0];
      const mapSize = parseInt(String(shadowNode.values.mapSize ?? '2048'), 10);
      const opacity = (shadowNode.values.opacity as number) ?? 0.5;
      const bias = Math.max((shadowNode.values.bias as number) ?? 0.005, 0.0001);
      const pcfRadius = (shadowNode.values.pcfRadius as number) ?? 1;
      const maxBuildingHeight = (shadowNode.values.maxBuildingHeight as number) ?? 500;

      shadowEffect.setProps({
        lightDirection,
        shadowMapSize: mapSize,
        shadowColor: [0, 0, 0, opacity],
        shadowBias: bias,
        pcfRadius,
        maxBuildingHeight,
      });
      effects.push(shadowEffect);
    }
  }

  return { layers, lightingEffect, effects, mapboxEffects, cssEffects };
}
