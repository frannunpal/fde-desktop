/**
 * SceneGraphSnapshot — R3F component that serializes the live Three.js scene
 * graph to the Zustand store for the Needle-style Scene Graph Inspector.
 *
 * Must be rendered INSIDE <Canvas> (uses useThree hook).
 * Runs once on mount and whenever sceneObjects change, using a version counter
 * passed from ThreeScene3D/ThreeRenderer.
 *
 * Data flow:
 *   R3F scene.children → serializeScene() → tree (SceneGraphNode)
 *                                      → objectMap (uuid → Object3D ref)
 *                                      → store.setSceneGraphTree(tree, map)
 *
 * The store is then consumed by:
 *   - SceneGraphTree (outliner in CitiesTheatre)
 *   - SceneElementProperties (object properties panel)
 */
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import type { SceneGraphNode } from '../../SceneGraph/sceneGraphTypes';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// ── Helpers (use `any` casts to bypass three.js type mismatch between
//    @react-three/fiber and the package's three version) ───────────────────

function serializeObject(obj: any): SceneGraphNode {
  return {
    uuid: obj.uuid,
    name: obj.name || obj.type,
    type: obj.type,
    visible: obj.visible,
    position: obj.position
      ? { x: obj.position.x, y: obj.position.y, z: obj.position.z }
      : { x: 0, y: 0, z: 0 },
    rotation: obj.rotation
      ? { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z }
      : { x: 0, y: 0, z: 0 },
    scale: obj.scale ? { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z } : { x: 1, y: 1, z: 1 },
    children: (obj.children ?? []).map(serializeObject),
  };
}

function buildObjectMap(obj: any, map: Record<string, any> = {}): Record<string, any> {
  map[obj.uuid] = obj;
  for (const child of obj.children ?? []) {
    buildObjectMap(child, map);
  }
  return map;
}

export interface SceneGraphSnapshotProps {
  /**
   * Version counter — increment this when scene objects change to trigger
   * a re-snapshot. Passed from ThreeScene3D via ThreeRenderer.
   */
  snapshotVersion?: number;
}

/**
 * SceneGraphSnapshot — serialize the R3F scene graph to the store.
 *
 * Usage: <SceneGraphSnapshot snapshotVersion={version} />
 * Insert inside <Canvas> in ThreeRenderer.
 */
export function SceneGraphSnapshot({ snapshotVersion = 0 }: SceneGraphSnapshotProps) {
  const scene = useThree(s => s.scene);
  const setSceneGraphTree = useCitiesStore(s => s.setSceneGraphTree);

  useEffect(() => {
    const tree = serializeObject(scene);
    const objectMap = buildObjectMap(scene);
    setSceneGraphTree(tree as unknown as SceneGraphNode, objectMap);
  }, [scene, snapshotVersion, setSceneGraphTree]);

  // Periodic refresh to keep the tree in sync with live changes
  // (sun movement, light position, visibility toggles via eye toggle, etc.)
  // NOTE: Disabled because serializing the full scene graph recursively at 3s
  // intervals blocks the main thread and causes the ~2s freeze. The structural
  // effect above (snapshotVersion) already re-snapshots when scene objects
  // change structurally. Live param updates (light colors, visibility) are
  // visible through the property panel's store subscriptions instead.
  // useEffect(() => {
  //   const id = setInterval(() => {
  //     const tree = serializeObject(scene);
  //     const objectMap = buildObjectMap(scene);
  //     setSceneGraphTree(tree as unknown as SceneGraphNode, objectMap);
  //   }, REFRESH_INTERVAL_MS);
  //   return () => clearInterval(id);
  // }, [scene, setSceneGraphTree]);

  // This component renders nothing — it's a data-only bridge
  return null;
}
