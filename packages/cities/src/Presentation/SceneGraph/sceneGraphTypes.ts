/**
 * SceneGraphNode — A lightweight serialization of a THREE.Object3D
 * for the Needle-style scene graph inspector.
 *
 * Only carries identity, visibility, and hierarchy — no geometry or
 * material data. The full Object3D reference is kept in sceneObjectMap
 * for live property editing.
 */
import * as THREE from 'three';

export interface SceneGraphNode {
  /** THREE.Object3D.uuid (matches key in sceneObjectMap) */
  uuid: string;
  /** object.name — set by convertToThreeScene (e.g. "Buildings", "Ground") */
  name: string;
  /** object.type — "Scene" | "Mesh" | "Group" | "DirectionalLight" | ... */
  type: string;
  /** object.visible */
  visible: boolean;
  /** Snapshot of object.position at serialization time (x, y, z) */
  position: { x: number; y: number; z: number };
  /** Snapshot of object.rotation at serialization time (x, y, z in radians) */
  rotation: { x: number; y: number; z: number };
  /** Snapshot of object.scale at serialization time */
  scale: { x: number; y: number; z: number };
  /** Recursive children */
  children: SceneGraphNode[];
}

/**
 * SceneGraphState — the store slice for the live scene graph
 */
export interface SceneGraphState {
  /** Root of the serialized scene graph (null until first snapshot) */
  sceneGraphTree: SceneGraphNode | null;
  /** Map of uuid → THREE.Object3D for live property mutation */
  sceneObjectMap: Record<string, THREE.Object3D>;
  /** Currently selected object uuid in the scene graph tree */
  selectedObjectUuid: string | null;

  /** Set the full scene graph from a snapshot */
  setSceneGraphTree: (
    tree: SceneGraphNode,
    map: Record<string, THREE.Object3D>,
  ) => void;
  /** Select an object by uuid (null = deselect) */
  setSelectedObjectUuid: (uuid: string | null) => void;
}
