/**
 * SceneDebuggerScanner — Scans Three.js scene tree from inside R3F Canvas
 *
 * Runs inside Canvas, walks scene.children recursively, extracts serializable
 * data (including material), and writes to sceneDebugStore.
 * Also applies visibility mutations and collects render stats.
 * Reads showWireframe from citiesStore (Theatre Debug group).
 */

import { type FC, useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { Color, type Object3D, type Mesh, type MeshStandardMaterial } from 'three';
import {
  useSceneDebugStore,
  type SceneTreeNode,
  type SceneTreeMap,
  type MaterialData,
} from './sceneDebugStore';
import { useCitiesStore } from '../../../../Infrastructure/Stores/citiesStore';

const SCAN_INTERVAL = 500;

function extractMaterial(obj: Object3D): MaterialData | null {
  const mesh = obj as Mesh;
  if (!mesh.isMesh || !mesh.material) return null;
  const mat = mesh.material as MeshStandardMaterial;
  const color = new Color();
  if (mat.color) color.copy(mat.color);
  return {
    color: `#${color.getHexString()}`,
    roughness: mat.roughness ?? 0.5,
    metalness: mat.metalness ?? 0,
    opacity: mat.opacity ?? 1,
    wireframe: mat.wireframe ?? false,
  };
}

function extractNodeData(obj: Object3D): SceneTreeNode {
  return {
    id: obj.uuid,
    name: obj.name || obj.type,
    type: obj.type,
    position: {
      x: Number(obj.position.x.toFixed(3)),
      y: Number(obj.position.y.toFixed(3)),
      z: Number(obj.position.z.toFixed(3)),
    },
    rotation: {
      x: Number(obj.rotation.x.toFixed(3)),
      y: Number(obj.rotation.y.toFixed(3)),
      z: Number(obj.rotation.z.toFixed(3)),
    },
    scale: {
      x: Number(obj.scale.x.toFixed(3)),
      y: Number(obj.scale.y.toFixed(3)),
      z: Number(obj.scale.z.toFixed(3)),
    },
    visible: obj.visible,
    childIds: obj.children.map(c => c.uuid),
    material: extractMaterial(obj),
  };
}

function walkScene(obj: Object3D, tree: SceneTreeMap, visited: Set<string>): void {
  if (visited.has(obj.uuid)) return;
  visited.add(obj.uuid);
  tree[obj.uuid] = extractNodeData(obj);
  for (const child of obj.children) walkScene(child, tree, visited);
}

export const SceneDebuggerScanner: FC = () => {
  const { scene, gl } = useThree();

  useEffect(() => {
    (window as any).__debugScene = scene;
    return () => {
      delete (window as any).__debugScene;
    };
  }, [scene]);

  const setSceneTree = useSceneDebugStore(s => s.setSceneTree);
  const setStats = useSceneDebugStore(s => s.setStats);
  const showWireframe = useCitiesStore(s => s.showWireframe);
  const lastScanRef = useRef<SceneTreeMap | null>(null);
  const fpsRef = useRef<{ last: number; frames: number }>({ last: performance.now(), frames: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
      const tree: SceneTreeMap = {};
      const visited = new Set<string>();
      for (const child of scene.children) walkScene(child, tree, visited);

      const json = JSON.stringify(tree);
      const lastJson = lastScanRef.current ? JSON.stringify(lastScanRef.current) : null;
      if (json !== lastJson) {
        lastScanRef.current = tree;
        setSceneTree(
          tree,
          scene.children.map(c => c.uuid),
        );
      }
    }, SCAN_INTERVAL);

    return () => clearInterval(interval);
  }, [scene, setSceneTree]);

  useFrame(() => {
    const now = performance.now();
    fpsRef.current.frames++;
    const elapsed = now - fpsRef.current.last;
    if (elapsed >= 500) {
      const fps = Math.round((fpsRef.current.frames * 1000) / elapsed);
      const info = gl.info.render;
      setStats({ fps, triangles: info.triangles, calls: info.calls });
      fpsRef.current = { last: now, frames: 0 };
    }
  });

  useEffect(() => {
    scene.traverse(obj => {
      const mesh = obj as Mesh;
      if (mesh.isMesh && mesh.material) {
        const mat = mesh.material as MeshStandardMaterial;
        if ('wireframe' in mat) mat.wireframe = showWireframe >= 0.5;
      }
    });
  }, [scene, showWireframe]);

  return null;
};
