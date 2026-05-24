/**
 * exportSceneToGLTF — Serialize a THREE.Group to GLTF binary ArrayBuffer
 *
 * Uses THREE.GLTFExporter from three.js addons.
 * The resulting ArrayBuffer can be stored in IndexedDB and loaded
 * later with GLTFLoader.
 */
import * as THREE from 'three';

/**
 * Export a THREE.Group to a GLTF binary (glb) ArrayBuffer.
 */
export function exportSceneToGLTF(scene: THREE.Group): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    // Dynamic import to avoid bundling GLTFExporter when not needed
    import('three/examples/jsm/exporters/GLTFExporter.js')
      .then(({ GLTFExporter }) => {
        const exporter = new GLTFExporter();
        exporter.parse(
          scene,
          (result: ArrayBuffer | { [key: string]: unknown }) => {
            if (result instanceof ArrayBuffer) {
              resolve(result);
            } else {
              // JSON output (shouldn't happen with binary:true, but handle gracefully)
              try {
                const json = JSON.stringify(result);
                resolve(new TextEncoder().encode(json).buffer as ArrayBuffer);
              } catch (e) {
                reject(new Error('Failed to serialize GLTF result'));
              }
            }
          },
          (error: unknown) => {
            reject(error instanceof Error ? error : new Error(String(error)));
          },
          {
            binary: true,
            includeCustomExtensions: false,
            truncateDrawRange: true,
          },
        );
      })
      .catch(reject);
  });
}

/**
 * Parse a GLTF binary ArrayBuffer into THREE.Group.
 * Reuses a single GLTFLoader instance for the session.
 */
const _loaderRef: { current: import('three/examples/jsm/loaders/GLTFLoader.js').GLTFLoader | null } = { current: null };

async function getLoader(): Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTFLoader> {
  if (!_loaderRef.current) {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    _loaderRef.current = new GLTFLoader();
  }
  return _loaderRef.current;
}

export async function loadGLTFFromBuffer(buffer: ArrayBuffer): Promise<THREE.Group> {
  const loader = await getLoader();
  return new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => {
        resolve(gltf.scene);
      },
      reject,
    );
  });
}
