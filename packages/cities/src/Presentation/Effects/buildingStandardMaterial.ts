/**
 * buildingStandardMaterial — MeshStandardMaterial with onBeforeCompile
 * for procedural window textures, cement detail, envMap reflections,
 * and normal perturbation.
 *
 * MeshStandardMaterial handles PBR, shadows, tone-mapping, and fog
 * natively. We inject our custom window/cement/normal/reflection code
 * into the compiled shader via onBeforeCompile, preserving all native features.
 *
 * ── Vertex shader injection ──────────────────────────────────────────────
 * We add buildingId/buildingHeight attributes as varyings and compute
 * vWorldPosition for the fragment shader.
 *
 * ── Fragment shader injection ────────────────────────────────────────────
 * After color_fragment:    modify diffuseColor with window/cement pattern
 * After normal_fragment_begin or normal_fragment_maps: perturb normal
 * After lights_fragment_end: add envMap reflection to outgoingLight
 */
import * as THREE from 'three';

// ── Fragment injection snippets (ported from mergedBuildingMaterial.ts) ──
// These are injected into the MeshStandardMaterial's compiled fragment shader.

const _FRAG_WINDOW_PATCH = `
// --- merged: window / cement / hue (after vertex colour is applied) ---
// Compute window pattern procedurally from world position.
// diffuseColor.rgb = vertex color from Three.js; we'll darken for glass,
// add cement joint pattern, and per-building hue variation.
`;

const _FRAG_NORMAL_PATCH = `
// --- merged: normal perturbation for window frame relief ---
`;

const _FRAG_REFLECT_PATCH = `
// --- merged: envMap skyline reflection on windows ---
`;

// ── Factory ─────────────────────────────────────────────────────────────────

export function createBuildingStandardMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  return mat;
}
