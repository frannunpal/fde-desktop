/**
 * buildThreeJsScene — Converts scene graph nodes into three.js Object3D[]
 *
 * Parallel to buildSceneGraphPipeline but produces three.js objects instead
 * of deck.gl layers. Same SceneNode[] input, different output target.
 *
 * Pure function (not a React hook) — wrap in useMemo() when used in components.
 */
import * as THREE from 'three';
import { SCENE_ELEMENT_SCHEMAS } from './sceneElementSchemas';
import type { SceneNode, SceneContext } from './types';

/**
 * Result of the three.js scene pipeline
 */
export interface ThreeScenePipeline {
  objects: THREE.Object3D[];
}

/**
 * Convert an array of SceneNodes into three.js Object3D[]
 *
 * Iterates enabled nodes, calls toThreeJsObjects() on each matching schema,
 * and collects the results. Returns an empty array if no nodes produce output.
 */
export function buildThreeJsScene(
  nodes: SceneNode[],
  ctx: SceneContext,
): ThreeScenePipeline {
  const objects: THREE.Object3D[] = [];

  for (const node of nodes) {
    if (!node.enabled) continue;

    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toThreeJsObjects) continue;

    try {
      const result = schema.toThreeJsObjects(node, ctx);
      if (result && result.length > 0) {
        objects.push(...result);
      }
    } catch (err) {
      console.warn(`[buildThreeJsScene] Error processing node "${node.id}" (${node.schemaType}):`, err);
    }
  }

  return { objects };
}
