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

// Stable fallback — reused across calls so no object churn on each pipeline build.
const FALLBACK_DIRECTIONAL = new DirectionalLight({
  direction: [0, -1, -1],
  color: [255, 240, 220],
  intensity: 0.5,
});

export interface RenderPipeline {
  layers: Layer[];
  lightingEffect: LightingEffect | null;
  effects: Effect[];
  mapboxEffects: Map<string, unknown>;
  cssEffects: CssEffect[];
}

// ============================================================================
// Generic collector — reduces 4 nearly-identical iteration patterns
// ============================================================================

type SchemaMethodName = 'toDeckGlLayers' | 'toMapboxEffects' | 'toCssEffects';

/**
 * Iterate enabled nodes, call the named schema method with context, and accumulate results.
 * Shared by layers, mapbox effects, and CSS effects iterations.
 */
function collectFromNodes<T>(
  nodes: SceneNode[],
  methodName: SchemaMethodName,
  ctx?: SceneContext,
): T[] {
  const results: T[] = [];
  for (const node of nodes) {
    if (!node.enabled) continue;
    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.[methodName]) continue;
    const items = ctx
      ? (schema[methodName] as (node: SceneNode, ctx: SceneContext) => T[])(node, ctx)
      : (schema[methodName] as (node: SceneNode) => T[])(node);
    for (const item of items as T[]) {
      results.push(item);
    }
  }
  return results;
}

// ============================================================================
// Pipeline builders
// ============================================================================

/**
 * Build a LightingEffect from scene nodes that have toDeckGlLights.
 * (Separate from collectFromNodes because lights need node-id prefixing for uniqueness.)
 */
function buildLightingEffect(nodes: SceneNode[], ctx: SceneContext): LightingEffect | null {
  const lights: Record<string, Light> = {};
  let hasDirectional = false;
  for (const node of nodes) {
    if (!node.enabled) continue;
    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toDeckGlLights) continue;
    for (const light of schema.toDeckGlLights(node, ctx)) {
      lights[`${node.id}-${light.id}`] = light;
      if (light instanceof DirectionalLight) {
        hasDirectional = true;
      }
    }
  }
  // If all lights are ambient-only (no directional), add a fallback so
  // deck.gl's PBR never runs without a direction vector, which can cause
  // buildings to render invisible.
  if (Object.keys(lights).length > 0 && !hasDirectional) {
    lights['_fallback-sun'] = FALLBACK_DIRECTIONAL;
  }
  if (Object.keys(lights).length === 0) return null;
  return new LightingEffect(lights);
}

/**
 * Extract a single node's value by key with a fallback.
 */
function getNodeValue<T>(node: SceneNode, key: string, fallback: T): T {
  return (node.values[key] as T) ?? fallback;
}

// ============================================================================
// Main pipeline function
// ============================================================================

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
  const layers = collectFromNodes<Layer>(nodes, 'toDeckGlLayers', ctx);
  // Always build lighting effect — do NOT remove it when scannerActive.
  // Removing LightingEffect when scanner toggles ON causes a layer transition
  // where deck.gl processes effect removal before the new scanner layer is ready,
  // leaving buildings transparent (no lights, alpha=0). The ScannerBuildingExtension
  // overrides color.rgb in the fragment shader regardless of lighting, so keeping
  // LightingEffect active is harmless and prevents the visual glitch.
  const lightingEffect = buildLightingEffect(nodes, ctx);
  const effects: Effect[] = lightingEffect ? [lightingEffect] : [];
  const mapboxFx = collectFromNodes<{ type: string }>(nodes, 'toMapboxEffects', ctx);
  const mapboxEffects = new Map<string, unknown>(mapboxFx.map(fx => [fx.type as string, fx]));
  const cssEffects = collectFromNodes<CssEffect>(nodes, 'toCssEffects');

  // Shadow effect — ALWAYS included in the effects array so deck.gl's
  // EffectManager never calls cleanup()/setup() (which would destroy and
  // fail to recreate the FBO). Use the internal `enabled` prop to skip
  // rendering when shadows should be inactive (scanner active, below
  // minimum sun elevation, or node disabled). The cityshadow module is
  // registered globally so its shadow data (shadowMap, VP matrix) is
  // available to shader consumers (scanner extensions, etc.).
  if (shadowEffect) {
    const shadowNode = nodes.find(
      n => n.schemaType === 'shadow-settings' && n.enabled && n.values.enabled,
    );
    const sunElevation = ctx.sunElevation ?? 90;
    const minSunElevation = shadowNode
      ? getNodeValue<number>(shadowNode, 'minSunElevation', 3)
      : 90; // no node = never enable

    const shadowsActive =
      !ctx.scannerActive && !!shadowNode && sunElevation >= minSunElevation;

    shadowEffect.setProps({
      enabled: shadowsActive,
      lightDirection: (() => {
        const rawDir = ctx.getSunDirection?.() ?? [0, 0, 1];
        return [rawDir[0], rawDir[2], rawDir[1]];
      })(),
      shadowMapSize: shadowNode
        ? parseInt(String(getNodeValue<unknown>(shadowNode, 'mapSize', '1024')), 10)
        : 1024,
      shadowColor: shadowNode
        ? [0, 0, 0, getNodeValue<number>(shadowNode, 'opacity', 0.5)]
        : [0, 0, 0, 0.5],
      shadowBias: shadowNode
        ? Math.max(getNodeValue<number>(shadowNode, 'bias', 0.005), 0.0001)
        : 0.005,
      pcfRadius: shadowNode ? getNodeValue<number>(shadowNode, 'pcfRadius', 1) : 1,
      lightSize: shadowNode ? getNodeValue<number>(shadowNode, 'lightSize', 8.0) : 8.0,
      maxBuildingHeight: shadowNode
        ? getNodeValue<number>(shadowNode, 'maxBuildingHeight', 500)
        : 500,
    });
    effects.push(shadowEffect);
  }

  return { layers, lightingEffect, effects, mapboxEffects, cssEffects };
}
