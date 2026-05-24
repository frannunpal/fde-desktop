/**
 * buildingScannerMaterial — THREE.ShaderMaterial for the cyberpunk scanner effect
 *
 * Mirrors the original deck.gl ScannerBuildingExtension shader logic:
 * - Face-normal-aware dot grid (roof vs walls get different UV projections)
 * - Anti-aliased dots via smoothstep + pixel footprint
 * - Scan sweep along building height (local Z = extrude axis) with 4s up / 2s pause
 * - Lambert lighting with fixed light direction
 *
 * Coordinate convention (from convertToThreeScene):
 *   Buildings are created with ExtrudeGeometry(footprint, {depth: height})
 *   on the XY plane, then the entire group is rotated -PI/2 on X.
 *   Local Z = building height axis.
 *
 * Usage:
 *   const mat = createBuildingScannerMaterial();
 *   buildingMesh.material = mat;
 *   mat.uniforms.uTime.value = performance.now() / 1000;
 */
import * as THREE from 'three';

export interface ScannerUniforms {
  uTime: { value: number };
  uEnabled: { value: number };
  uDotColor: { value: THREE.Color };
  uDotDensity: { value: number };
  uDotOpacity: { value: number };
  uScanColor: { value: THREE.Color };
  uScanSpeed: { value: number };
  uScanRangeMax: { value: number };
  uBuildingHeight: { value: number };
}

const vertexShader = /* glsl */ `
varying vec3 vPosition;
varying vec3 vNormalLocal;

void main() {
  vNormalLocal = normal;                           // local-space normal (pre-rotation)
  vPosition = position;                             // local-space position
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform float uEnabled;
uniform vec3  uDotColor;
uniform float uDotDensity;
uniform float uDotOpacity;
uniform vec3  uScanColor;
uniform float uScanSpeed;
uniform float uScanRangeMax;
uniform float uBuildingHeight;

varying vec3 vPosition;
varying vec3 vNormalLocal;

void main() {
  // ── Base building color (dark tint of dotColor, matching original) ──────
  vec3 buildingBase = uDotColor * 0.12;

  if (uEnabled < 0.5) {
    gl_FragColor = vec4(buildingBase, 1.0);
    return;
  }

  // ── Face-normal UV selection (local space) ────────────────────────────
  // Roof/floor (normal dominant on Z → use XY = footprint)
  // Walls: E/W (normal dominant on X → use ZY = height + footprint Y)
  //        N/S (normal dominant on Y → use XZ = footprint X + height)
  vec3 absN = abs(vNormalLocal);
  vec2 surfaceUV;
  if (absN.z > absN.x && absN.z > absN.y) {
    surfaceUV = vPosition.xy;          // roof/floor
  } else if (absN.x > absN.y) {
    surfaceUV = vPosition.zy;          // E/W walls
  } else {
    surfaceUV = vPosition.xz;          // N/S walls
  }

  // ── Anti-aliased dot grid (matching original) ──────────────────────────
  // Grid pitch: 0.5 dots per meter in local units
  const float GRID_PITCH = 0.5;
  vec2  scaledUV       = surfaceUV * GRID_PITCH;
  vec2  gridUV         = fract(scaledUV) - 0.5;
  float dotRadius      = uDotDensity / 48.0;
  float pixelFootprint = max(length(dFdx(scaledUV)), length(dFdy(scaledUV)));
  float blur           = max(pixelFootprint * 0.8, 0.01);
  float dotPat         = smoothstep(dotRadius + blur, dotRadius - blur, length(gridUV));
  // Fade to average fill when pixel covers multiple cells
  dotPat = mix(dotPat, dotRadius * dotRadius * 4.0, smoothstep(0.15, 0.6, pixelFootprint));

  // ── Scanner sweep (along local Z = building height axis) ───────────────
  // Original: 4s sweep up, 2s pause at top
  float height = uScanRangeMax > 0.0 ? uScanRangeMax : 50.0;
  float cycle  = mod(uTime * uScanSpeed, 6.0);
  float scanZ  = (cycle < 4.0)
    ? (height * cycle * 0.25)       // sweep up over 4s
    : 1.0e9;                        // beyond building height = invisible
  float scanEnv = smoothstep(0.0, 0.5, cycle) * smoothstep(4.0, 3.5, cycle);
  float dScan   = abs(vPosition.z - scanZ);

  // ── Compose layers (matching original) ─────────────────────────────────
  // Dot layer
  vec3 dotLayer = uDotColor * dotPat * uDotOpacity;
  vec3 matColor = buildingBase + dotLayer;

  // Scanner glow and core
  float scanCore = smoothstep(0.15, 0.0, dScan);
  float scanGlow = smoothstep(2.0,  0.0, dScan);
  matColor += uScanColor * scanCore * 4.0 * scanEnv;
  matColor += uScanColor * scanGlow * dotPat * 2.5 * scanEnv;

  // ── Lambert lighting (matching original) ───────────────────────────────
  // Fixed light direction (same as deck.gl original: vec3(0.8, 0.6, -0.4))
  // Normal is in local space (pre-rotation). convertToThreeScene uses
  // ExtrudeGeometry on XY plane, so local Z is up.
  vec3 n = length(vNormalLocal) > 0.001 ? normalize(vNormalLocal) : vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(0.8, 0.6, -0.4));
  float diff = max(dot(n, L), 0.0);

  // color = materialColor * diff + materialColor * 0.3  (ejemplo.js line 209)
  vec3 finalColor = matColor * diff + matColor * 0.3;

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export function createBuildingScannerMaterial(): THREE.ShaderMaterial {
  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uEnabled: { value: 0 },
    uDotColor: { value: new THREE.Color(0x436e84) },
    uDotDensity: { value: 12.0 },
    uDotOpacity: { value: 0.4 },
    uScanColor: { value: new THREE.Color(0x00ccff) },
    uScanSpeed: { value: 0.7 },
    uScanRangeMax: { value: 50.0 },
    uBuildingHeight: { value: 20.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: false,
    side: THREE.DoubleSide,
  });

  return material;
}

/**
 * Update the scanner time uniform on all materials in a scene group
 */
export function updateScannerTime(
  objects: THREE.Object3D[],
  time: number,
  enabled: boolean,
): void {
  for (const obj of objects) {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.ShaderMaterial) {
      const mat = obj.material as THREE.ShaderMaterial;
      if (mat.uniforms?.uTime) {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uEnabled.value = enabled ? 1 : 0;
      }
    }
    if (obj.children?.length) {
      updateScannerTime(obj.children, time, enabled);
    }
  }
}
