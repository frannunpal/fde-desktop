/**
 * mergedBuildingMaterial — THREE.ShaderMaterial for merged building geometry.
 *
 * Unifies PBR-lite + scanner + selection dimming + hover highlight into a
 * single ShaderMaterial driven by vertex attributes and uniforms.
 *
 * Vertex attributes (from buildMergedBuildingGeometry):
 *   - color (vec3)      — per-vertex building color (from getBuildingColorByHeight)
 *   - buildingId (float) — numeric index 0..N-1
 *   - buildingHeight (float) — extrude depth
 *
 * Uniforms:
 *   - uTime, uEnabled, uDotColor/Density/Opacity, uScanColor/Speed/RangeMax
 *     → scanner (same as buildingScannerMaterial)
 *   - uOpacity (float) → global opacity
 *   - uSelectedBuildingId (float) → -1 = none; when set, non-selected buildings
 *     get uUnselectedOpacity
 *   - uHoveredBuildingId (float) → -1 = none; matched building gets emissive glow
 *   - uUnselectedOpacity (float) → opacity for non-selected buildings (0.15)
 *
 * Coordinate convention (same as buildingScannerMaterial):
 *   Post-bake: local +Y = building height axis, XZ = footprint plane.
 */
import * as THREE from 'three';

// ── Uniform interface ───────────────────────────────────────────────────────

export interface MergedBuildingUniforms {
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
  uSelectedBuildingId: { value: number };
  uHoveredBuildingId: { value: number };
  uUnselectedOpacity: { value: number };
  /** Sun direction in world space — updated every frame from the directional light position */
  uSunDir: { value: THREE.Vector3 };
  /** Sun color */
  uSunColor: { value: THREE.Color };
  /** Ambient light intensity multiplier */
  uAmbientStrength: { value: number };
}

// ── Shaders ─────────────────────────────────────────────────────────────────

const vertexShader = /* glsl */ `
// Custom vertex attributes from buildMergedBuildingGeometry
attribute float buildingId;
attribute float buildingHeight;

varying vec3  vPosition;
varying vec3  vNormal;
varying float vBuildingId;
varying float vBuildingHeight;
varying vec3  vColor;

void main() {
  vPosition       = position;
  // Transform normal to world space so lighting is consistent regardless of mesh transform
  vNormal         = normalize(normalMatrix * normal);
  vBuildingId     = buildingId;
  vBuildingHeight = buildingHeight;
  vColor          = color;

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
uniform float uSelectedBuildingId;
uniform float uHoveredBuildingId;
uniform float uUnselectedOpacity;
uniform vec3  uSunDir;
uniform vec3  uSunColor;
uniform float uAmbientStrength;

varying vec3  vPosition;
varying vec3  vNormal;
varying float vBuildingId;
varying float vBuildingHeight;
varying vec3  vColor;

vec3 computeLit(vec3 baseColor) {
  vec3 n = length(vNormal) > 0.001 ? normalize(vNormal) : vec3(0.0, 1.0, 0.0);
  vec3 L = length(uSunDir) > 0.001 ? normalize(uSunDir) : normalize(vec3(0.8, 1.0, 0.4));
  float diff = max(dot(n, L), 0.0);
  vec3 ambient = baseColor * uAmbientStrength;
  vec3 diffuse = baseColor * uSunColor * diff;
  return ambient + diffuse;
}

void main() {
  // ── Selection dimming ───────────────────────────────────────────────────
  float opacity = uOpacity;
  if (uSelectedBuildingId >= 0.0) {
    float d = abs(vBuildingId - uSelectedBuildingId);
    if (d > 0.5) opacity *= uUnselectedOpacity;
  }

  // ── Hover highlight ─────────────────────────────────────────────────────
  float hoverGlow = 0.0;
  if (uHoveredBuildingId >= 0.0) {
    float d = abs(vBuildingId - uHoveredBuildingId);
    if (d < 0.5) hoverGlow = 0.45;
  }

  // ── Scanner disabled ────────────────────────────────────────────────────
  if (uEnabled < 0.5) {
    vec3 litBase = computeLit(vColor);
    gl_FragColor = vec4(litBase + hoverGlow, opacity);
    return;
  }

  // ── Face-normal UV for dot grid ─────────────────────────────────────────
  vec3 absN = abs(vNormal);
  vec2 surfaceUV;
  if (absN.y > absN.x && absN.y > absN.z) {
    surfaceUV = vPosition.xz;
  } else if (absN.x > absN.z) {
    surfaceUV = vPosition.yz;
  } else {
    surfaceUV = vPosition.xy;
  }

  // ── Anti-aliased dot grid ──────────────────────────────────────────────
  vec2  scaledUV       = surfaceUV * uDotDensity;
  vec2  gridUV         = fract(scaledUV) - 0.5;
  float dotRadius      = 0.2;
  float pixelFootprint = max(length(dFdx(scaledUV)), length(dFdy(scaledUV)));
  float blur           = max(pixelFootprint * 0.8, 0.01);
  float dotPat         = smoothstep(dotRadius + blur, dotRadius - blur, length(gridUV));
  dotPat = mix(dotPat, 0.125, smoothstep(0.15, 0.6, pixelFootprint));

  // ── Scanner sweep ──────────────────────────────────────────────────────
  float height = uScanRangeMax > 0.0 ? uScanRangeMax : max(vBuildingHeight, uBuildingHeight);
  float cycle  = mod(uTime * uScanSpeed, 6.0);
  float scanY  = (cycle < 4.0) ? (height * cycle * 0.25) : 1.0e9;
  float scanEnv = smoothstep(0.0, 0.5, cycle) * smoothstep(4.0, 3.5, cycle);
  float dScan   = abs(vPosition.y - scanY);

  // ── Lit base ───────────────────────────────────────────────────────────
  vec3 litBase = computeLit(vColor);

  // ── Emissive overlays ──────────────────────────────────────────────────
  vec3 dotGlow  = mix(uDotColor, vec3(1.0), 0.35);
  vec3 emissive = dotGlow * dotPat * uDotOpacity * 3.5;
  float scanCore = smoothstep(0.15, 0.0, dScan);
  float scanGlow = smoothstep(2.0,  0.0, dScan);
  emissive += uScanColor * scanCore * 4.0 * scanEnv;
  emissive += uScanColor * scanGlow * dotPat * 2.5 * scanEnv;
  emissive += hoverGlow;

  gl_FragColor = vec4(litBase + emissive, opacity);
}
`;

// ── Factory ─────────────────────────────────────────────────────────────────

/**
 * Create a ShaderMaterial for merged building geometry.
 *
 * The material reads vertex attributes (color, buildingId, buildingHeight)
 * and supports scanner, selection dimming, and hover highlight via uniforms.
 *
 * NOTE: vertexColors must be true so three.js declares `attribute vec3 color`
 * in the vertex shader.
 */
export function createMergedBuildingMaterial(): THREE.ShaderMaterial {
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
    uSelectedBuildingId: { value: -1 },
    uHoveredBuildingId: { value: -1 },
    uUnselectedOpacity: { value: 0.15 },
    uSunDir: { value: new THREE.Vector3(0.8, 1.0, 0.4) },
    uSunColor: { value: new THREE.Color(1, 1, 1) },
    uAmbientStrength: { value: 0.3 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
  });

  return material;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Update the merged material uniforms for selection and hover.
 * Call this from ThreeRenderer when selectedBuildingId/hoveredBuildingId change.
 */
export function updateMergedSelection(
  material: THREE.ShaderMaterial,
  selectedId: string | null,
  hoveredId: string | null,
  idMap: string[],
  unselectedOpacity: number,
): void {
  const u = material.uniforms as unknown as MergedBuildingUniforms;
  u.uSelectedBuildingId.value = selectedId != null ? findBuildingIndex(selectedId, idMap) : -1;
  u.uHoveredBuildingId.value = hoveredId != null ? findBuildingIndex(hoveredId, idMap) : -1;
  u.uUnselectedOpacity.value = unselectedOpacity;
}

function findBuildingIndex(buildingId: string, idMap: string[]): number {
  for (let i = 0; i < idMap.length; i++) {
    if (idMap[i] === buildingId) return i;
  }
  return -1;
}

/**
 * Update the scanner time uniform on a merged building material.
 */
export function updateMergedScannerTime(
  material: THREE.ShaderMaterial,
  time: number,
  enabled: boolean,
): void {
  const u = material.uniforms as unknown as MergedBuildingUniforms;
  u.uTime.value = time;
  u.uEnabled.value = enabled ? 1 : 0;
}

/**
 * Update scanner params on a merged building material.
 */
export function setMergedScannerParams(
  material: THREE.ShaderMaterial,
  params: {
    scanColor?: string;
    scanSpeed?: number;
    dotColor?: string;
    dotDensity?: number;
    dotOpacity?: number;
    cityMaxHeight?: number;
  },
): void {
  const u = material.uniforms as unknown as MergedBuildingUniforms;
  if (params.scanColor) u.uScanColor.value = new THREE.Color(params.scanColor);
  if (params.scanSpeed != null) u.uScanSpeed.value = params.scanSpeed;
  if (params.dotColor) u.uDotColor.value = new THREE.Color(params.dotColor);
  if (params.dotDensity != null) u.uDotDensity.value = params.dotDensity;
  if (params.dotOpacity != null) u.uDotOpacity.value = params.dotOpacity;
  if (params.cityMaxHeight != null) u.uScanRangeMax.value = params.cityMaxHeight;
}
