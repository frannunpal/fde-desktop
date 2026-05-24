/**
 * buildingScannerMaterial — THREE.ShaderMaterial for the cyberpunk scanner effect
 *
 * Mirrors ejemplo.js (the cyberpunk-city raymarching reference):
 * - Face-normal-aware dot grid (roof vs walls get different UV projections)
 * - Anti-aliased dots via smoothstep + pixel footprint, fading to 0.125 density
 *   when undersampled
 * - Scan sweep along the building's vertical axis with 4s up / 2s pause
 * - Lambert lighting on the dark base; dots + scanner are added AFTER lighting
 *   so they read as emissive (visible on shadowed walls)
 *
 * Coordinate convention (post-bake):
 *   Buildings are created with ExtrudeGeometry(footprint, {depth: height}) on the
 *   XY plane (local +Z = height). ThreeScene3D then bakes Rx(-PI/2) into vertex
 *   positions and normals, so in this shader local +Y = building height axis,
 *   and the XZ plane carries the footprint.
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
  uOpacity: { value: number };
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
uniform float uOpacity;

varying vec3 vPosition;
varying vec3 vNormalLocal;

void main() {
  // ── Base building color (dark tint of dotColor, matching original) ──────
  vec3 buildingBase = uDotColor * 0.12;

  if (uEnabled < 0.5) {
    gl_FragColor = vec4(buildingBase, uOpacity);
    return;
  }

  // ── Face-normal UV selection (local space, post-bake) ─────────────────
  // ThreeScene3D bakes Rx(-PI/2) into vertex positions/normals, so the
  // building height axis is local +Y (originally +Z). Roof normals → +Y,
  // E/W walls → +X, N/S walls → +Z.
  vec3 absN = abs(vNormalLocal);
  vec2 surfaceUV;
  if (absN.y > absN.x && absN.y > absN.z) {
    surfaceUV = vPosition.xz;          // roof/floor (XZ footprint plane)
  } else if (absN.x > absN.z) {
    surfaceUV = vPosition.yz;          // E/W walls (height + Z)
  } else {
    surfaceUV = vPosition.xy;          // N/S walls (X + height)
  }

  // ── Anti-aliased dot grid (matching ejemplo.js) ────────────────────────
  // Density is dots-per-unit; multiply UV directly (ejemplo.js: surfaceUV * dotDensity).
  vec2  scaledUV       = surfaceUV * uDotDensity;
  vec2  gridUV         = fract(scaledUV) - 0.5;
  float dotRadius      = 0.2;                        // ejemplo.js line 177
  float pixelFootprint = max(length(dFdx(scaledUV)), length(dFdy(scaledUV)));
  float blur           = max(pixelFootprint * 0.8, 0.01);
  float dotPat         = smoothstep(dotRadius + blur, dotRadius - blur, length(gridUV));
  // Fade to average density when pixel covers multiple cells (ejemplo.js line 187)
  dotPat = mix(dotPat, 0.125, smoothstep(0.15, 0.6, pixelFootprint));

  // ── Scanner sweep (along local Y = building height axis, post-bake) ────
  // ThreeScene3D bakes Rx(-PI/2) so the original +Z extrude axis becomes +Y.
  // Original: 4s sweep up, 2s pause at top
  float height = uScanRangeMax > 0.0 ? uScanRangeMax : 50.0;
  float cycle  = mod(uTime * uScanSpeed, 6.0);
  float scanY  = (cycle < 4.0)
    ? (height * cycle * 0.25)       // sweep up over 4s
    : 1.0e9;                        // beyond building height = invisible
  float scanEnv = smoothstep(0.0, 0.5, cycle) * smoothstep(4.0, 3.5, cycle);
  float dScan   = abs(vPosition.y - scanY);

  // ── Lambert lighting on the dark base only ─────────────────────────────
  // Dots and scanner are added AFTER lighting → they read as emissive
  // (not attenuated by the diffuse term), making them clearly visible
  // even on shadowed walls.
  vec3 n = length(vNormalLocal) > 0.001 ? normalize(vNormalLocal) : vec3(0.0, 1.0, 0.0);
  vec3 L = normalize(vec3(0.8, 0.6, -0.4));
  float diff = max(dot(n, L), 0.0);
  vec3 litBase = buildingBase * diff + buildingBase * 0.3;

  // ── Emissive overlays (dots + scanner core + scanner glow) ─────────────
  // Dots are pure emissive: dotColor lifted toward white at the dot center
  // and multiplied 3.5× so they read clearly on any building color.
  vec3 dotGlow = mix(uDotColor, vec3(1.0), 0.35);
  vec3 emissive = dotGlow * dotPat * uDotOpacity * 3.5;

  float scanCore = smoothstep(0.15, 0.0, dScan);
  float scanGlow = smoothstep(2.0,  0.0, dScan);
  emissive += uScanColor * scanCore * 4.0 * scanEnv;
  emissive += uScanColor * scanGlow * dotPat * 2.5 * scanEnv;

  gl_FragColor = vec4(litBase + emissive, uOpacity);
}
`;

export function createBuildingScannerMaterial(): THREE.ShaderMaterial {
  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uEnabled: { value: 0 },
    uDotColor: { value: new THREE.Color(0x436e84) },
    uDotDensity: { value: 0.25 },
    uDotOpacity: { value: 0.4 },
    uScanColor: { value: new THREE.Color(0x00ccff) },
    uScanSpeed: { value: 0.7 },
    uScanRangeMax: { value: 50.0 },
    uBuildingHeight: { value: 20.0 },
    uOpacity: { value: 1.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
  });

  return material;
}

/**
 * Update the scanner time uniform on all materials in a scene group
 */
export function updateScannerTime(objects: THREE.Object3D[], time: number, enabled: boolean): void {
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
