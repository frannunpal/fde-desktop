/**
 * mergedBuildingMaterial — THREE.ShaderMaterial for merged building geometry.
 *
 * Coordinate convention — POST-BAKE (ThreeScene3D applies RotX(-PI/2) to geometry):
 *   Y = building height axis
 *   X, Z = footprint plane
 *
 * This means in ALL shader code: height = vPosition.y, not vPosition.z.
 * Roof normals point in +Y. Side normals point in X or Z.
 *
 * Vertex attributes (from buildMergedBuildingGeometry):
 *   - color (vec3)           — per-vertex regional colour
 *   - buildingId (float)     — numeric index 0..N-1
 *   - buildingHeight (float) — building height in metres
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
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uAmbientStrength: { value: number };
  uTintColor: { value: THREE.Color };
  uShininess: { value: number };
  uWindowEmissiveIntensity: { value: number };
  uWindowLitFraction: { value: number };
  uWindowReflectionIntensity: { value: number };
  uWindowGridScale: { value: number };
  uFloorHeight: { value: number };
  uWindowEmissiveColor: { value: THREE.Color };
  uCameraPosition: { value: THREE.Vector3 };
  uNormalStrength: { value: number };
  uCementRelief: { value: number };
  uAoCavityStrength: { value: number };
  uWireframeColor: { value: THREE.Color };
  uWireframeEnabled: { value: number };
  fogColor: { value: THREE.Color };
  fogNear: { value: number };
  fogFar: { value: number };
}

// ── Shaders ─────────────────────────────────────────────────────────────────

const vertexShader = /* glsl */ `
attribute float buildingId;
attribute float buildingHeight;

// Post-bake world space: Y = height, X/Z = footprint
varying vec3  vPosition;
varying vec3  vNormal;
varying vec3  vWorldNormal;
varying float vBuildingId;
varying float vBuildingHeight;
varying vec3  vColor;
varying vec3  vWorldPosition;

// Shadow map declarations
#include <shadowmap_pars_vertex>

void main() {
  vec4 worldPos     = modelMatrix * vec4(position, 1.0);
  vWorldPosition    = worldPos.xyz;
  vPosition         = position;
  vNormal           = normalize(normalMatrix * normal);
  vWorldNormal      = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
  vBuildingId       = buildingId;
  vBuildingHeight   = buildingHeight;
  vColor            = color;

  #ifdef USE_SHADOWMAP
    #if NUM_DIR_LIGHT_SHADOWS > 0
      vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * worldPos;
    #endif
  #endif

  gl_Position       = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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
uniform vec3  uTintColor;
uniform float uShininess;
uniform float uWindowEmissiveIntensity;
uniform float uWindowLitFraction;
uniform float uWindowReflectionIntensity;
uniform float uWindowGridScale;
uniform float uFloorHeight;
uniform vec3  uWindowEmissiveColor;
uniform vec3  uCameraPosition;
uniform float uNormalStrength;
uniform float uCementRelief;
uniform float uAoCavityStrength;
uniform vec3  uWireframeColor;
uniform float uWireframeEnabled;

// Fog uniforms — manual
uniform vec3  fogColor;
uniform float fogNear;
uniform float fogFar;

// <common> defines PI, PI2, RECIPROCAL_PI, and helpers (interleavedGradientNoise,
// vogelDiskSample) that <shadowmap_pars_fragment> references in three >= 0.180.
// Must precede the shadow chunk.
#include <common>

// Shadow map parsing + getShadow()
#include <shadowmap_pars_fragment>

varying vec3  vPosition;
varying vec3  vNormal;
varying vec3  vWorldNormal;
varying float vBuildingId;
varying float vBuildingHeight;
varying vec3  vColor;
varying vec3  vWorldPosition;

// ── Hash helpers ─────────────────────────────────────────────────────────────

float hash1d(float f) {
  return fract(sin(f * 127.1 + 311.7) * 43758.5453);
}

vec3 buildingHue() {
  float h = hash1d(vBuildingId * 0.1);
  float s = hash1d(vBuildingId * 7.89 + 1.0);
  float v = hash1d(vBuildingId * 37.89 + 2.0);
  return vec3(h * 0.06, s * 0.03, v * 0.04);
}

// ── Lighting ──────────────────────────────────────────────────────────────────

// Window frame normal perturbation (ported from ejemplo.glsl)
// Post-bake convention: Y = height, X/Z = footprint
vec3 perturbNormal(vec3 norm, vec3 pos) {
  vec3 result = norm;

  // Window frame relief — post-bake coordinates (Y=height, X/Z=footprint)
  if (abs(norm.y) < 0.7 && uNormalStrength > 0.0) {
    float wave = floor(sin((pos.y * uWindowGridScale * 40.0 - 0.1) * PI) * 0.505 - 0.5) + 1.0;
    float horizCoord = abs(norm.x) > abs(norm.z) ? pos.z : pos.x;
    float pits = min(1.0, abs(sin((horizCoord * 80.0) * PI)) * 4.0) - 1.0;
    vec3 perturb = vec3(0.0);
    if (abs(norm.x) > abs(norm.z)) perturb.z += pits * 0.25;
    else perturb.x += pits * 0.25;
    perturb.y -= max(-1.0, min(1.0, -wave * 0.5));
    result = normalize(result + perturb * uNormalStrength);
  }

  // Cement tile joint micro-relief
  if (uCementRelief > 0.0) {
    float tileScale = 0.5;
    vec2 tileUV;
    if (abs(norm.y) > 0.7) {
      tileUV = pos.xz * tileScale;
    } else {
      float horizCoord = abs(norm.x) > abs(norm.z) ? pos.z : pos.x;
      tileUV = vec2(horizCoord, pos.y) * tileScale;
    }
    vec2 tileFract = fract(tileUV);
    float jointWidth = 0.04;
    float jx = step(1.0 - jointWidth, tileFract.x) + step(tileFract.x, jointWidth);
    float jz = step(1.0 - jointWidth, tileFract.y) + step(tileFract.y, jointWidth);
    float joint = clamp(jx + jz, 0.0, 1.0);
    float cementFactor = joint * 0.18;
    result = normalize(result + vec3(cementFactor * uCementRelief * 2.0));
  }

  return result;
}

vec3 computeLit(vec3 baseColor, float shadowFactor) {
  vec3 n = normalize(perturbNormal(vNormal, vPosition));
  vec3 L = normalize(uSunDir);
  float diff = max(dot(n, L), 0.0);

  // Sky ambient — not shadowed
  vec3 skyCol = vec3(0.3, 0.5, 0.95);
  float skyFactor = n.y * 0.5 + 0.5;

  // Screen-space curvature AO
  float localAO = 1.0;
  if (uAoCavityStrength > 0.0) {
    vec3 dPosX = dFdx(vWorldPosition);
    vec3 dPosY = dFdy(vWorldPosition);
    vec3 faceNormal = normalize(cross(dPosX, dPosY));
    float curvature = 1.0 - abs(dot(faceNormal, n));
    localAO = mix(1.0, 1.0 - uAoCavityStrength, curvature * 3.0);
  }

  vec3 ambient = baseColor * mix(vec3(1.0), skyCol, 0.4) * uAmbientStrength * skyFactor * localAO;

  // Directional sun — shadowed
  vec3 diffuse = baseColor * uSunColor * diff * (1.0 - uAmbientStrength * 0.5) * shadowFactor;

  vec3 light = ambient + diffuse;

  if (uShininess > 0.0) {
    vec3 halfVec = normalize(L + vec3(0.0, 1.0, 0.0));
    float spec = pow(max(dot(n, halfVec), 0.0), 32.0);
    light += uSunColor * spec * uShininess * 0.4 * shadowFactor;
  }

  return light;
}

// ── Window texture ────────────────────────────────────────────────────────────
//
// Post-bake convention:
//   vPosition.y = building height (metres from ground)
//   vPosition.x, vPosition.z = footprint coords
//   Roof normals: norm.y ≈ +1
//   Side normals: norm.x or norm.z dominant
//
void computeWindowPattern(
  vec3 pos, vec3 norm,
  out float glassDarken, out vec3 windowGlow, out float windowRef
) {
  glassDarken = 0.0;
  windowGlow  = vec3(0.0);
  windowRef   = 0.0;

  // Roof / floor faces — no windows
  // Use both normal check AND height position: computeVertexNormals() can
  // soften roof normals at edges, so also skip the top 2% of building height.
  if (abs(norm.y) > 0.7) return;
  if (pos.y >= vBuildingHeight * 0.98) return;

  // Horizontal UV: pick footprint axis perpendicular to face normal
  // X-facing side  → horizontal varies along Z-footprint
  // Z-facing side  → horizontal varies along X-footprint
  float horizCoord = abs(norm.x) > abs(norm.z) ? pos.z : pos.x;
  float vertCoord  = pos.y;  // height post-bake

  float colUV   = horizCoord * uWindowGridScale;
  float floorUV = vertCoord  * (1.0 / max(uFloorHeight, 0.5));

  // ── Floor bands (horizontal spandrels between floors) ────────────────────
  // mix(0.2, 1.0): 0.2 = glass dark, 1.0 = concrete spandrel
  float floorBand = mix(0.2, 1.0, floor(fract(floorUV - 0.35) * 2.0 + 0.1));

  // ── Window columns ────────────────────────────────────────────────────────
  float winWidth = 1.0 + hash1d(vBuildingId * 4.321) * 0.6;
  float colBand  = mix(0.2, 1.0, floor(fract(colUV + 0.05) * winWidth));

  // Wall where either spandrel or column frame is present
  float wallMask = max(floorBand, colBand);
  float isGlass  = 1.0 - step(0.5, wallMask);

  windowRef   = isGlass;
  glassDarken = 0.35 * isGlass;

  // ── Stochastic lit windows — progressive fill from bottom up ────────────
  vec2 cellId      = floor(vec2(colUV, floorUV));
  float floorLevel = floor(floorUV);
  float colSeed    = fract(cellId.x * 12.9898 + cellId.y * 78.233);
  // Fill order: first by floor (bottom-up), then random within floor.
  // This creates a glass-filling effect rather than all-at-once.
  float maxFloors  = max(vBuildingHeight / uFloorHeight, 1.0) + 1.0;
  float fillOrder  = (floorLevel + colSeed * 0.99) / maxFloors;
  float isLit      = step(fillOrder, uWindowLitFraction);
  windowGlow      += uWindowEmissiveColor * uWindowEmissiveIntensity * isLit * isGlass;

  // ── Sky reflection on glass — procedural skyline (ported from ejemplo.glsl GetEnvMapSkyline) ──
  if (uWindowReflectionIntensity > 0.0 && isGlass > 0.5) {
    vec3 refDir = reflect(-normalize(uCameraPosition - vWorldPosition), vNormal);
    float radial = atan(refDir.z, refDir.x) * 4.0;
    float skyline = floor((sin(5.3456 * radial) + sin(1.234 * radial) + sin(2.177 * radial)) * 0.6);
    radial *= 4.0;
    skyline += floor((sin(5.0 * radial) + sin(1.234 * radial) + sin(2.177 * radial)) * 0.6) * 0.1;
    float heightNorm = clamp(pos.y / max(vBuildingHeight, 1.0), 0.0, 1.0);
    float mask = clamp((refDir.z * 8.0 - skyline - 2.5 + heightNorm * 10.0) * 24.0, 0.0, 1.0);

    vec3 horizonRef = uSunColor * 0.7 + vec3(0.08, 0.06, 0.03);
    vec3 skyRef = mix(horizonRef, vec3(0.35, 0.5, 0.85), pow(heightNorm, 0.5));

    windowGlow += mix(skyRef * vec3(0.1, 0.07, 0.05), skyRef, mask) * uWindowReflectionIntensity;
  }
}

// ── Cement / concrete tile texture ───────────────────────────────────────────
//
// Applies to ALL building surfaces (walls + roofs). Returns a darkening factor
// for tile joints and a small per-tile brightness variation.
// Glass areas (isGlass from computeWindowPattern) override this with glassDarken.
//
float computeCementTexture(vec3 pos, vec3 norm) {
  float tileScale = 0.5;  // ~2m tiles
  vec2 tileUV;

  if (abs(norm.y) > 0.7) {
    tileUV = pos.xz * tileScale;  // roof: footprint XZ plane
  } else {
    float horizCoord = abs(norm.x) > abs(norm.z) ? pos.z : pos.x;
    tileUV = vec2(horizCoord, pos.y) * tileScale;  // wall: same UV axis as windows
  }

  vec2  tileFract  = fract(tileUV);
  float jointWidth = 0.04;
  float jx = step(1.0 - jointWidth, tileFract.x) + step(tileFract.x, jointWidth);
  float jz = step(1.0 - jointWidth, tileFract.y) + step(tileFract.y, jointWidth);
  float joint = clamp(jx + jz, 0.0, 1.0);

  vec2  cellId  = floor(tileUV);
  float tileVar = hash1d(cellId.x * 13.7 + cellId.y * 57.3) * 0.06 - 0.03;

  // joint > 0 darkens the mortar line; tileVar adds subtle per-tile roughness
  return joint * 0.18 - tileVar;
}

// ── Main ──────────────────────────────────────────────────────────────────────

void main() {
  // ── Selection dimming (color-based, not opacity) ───────────────────────
  float opacity = uOpacity;
  vec3 selTint = vec3(1.0);
  if (uSelectedBuildingId >= 0.0) {
    float d = abs(vBuildingId - uSelectedBuildingId);
    if (d > 0.5) selTint = vec3(uUnselectedOpacity);
  }

  // ── Hover highlight ──────────────────────────────────────────────────────
  float hoverGlow = 0.0;
  if (uHoveredBuildingId >= 0.0) {
    float d = abs(vBuildingId - uHoveredBuildingId);
    if (d < 0.5) hoverGlow = 0.45;
  }

  // ── Scanner enabled — bypass material shader, render dark base + scanner only ──
  if (uEnabled > 0.5) {
    // Flat dark colour so scanner emissives pop on a near-black surface
    vec3 darkBase = vColor * selTint * 0.06;

    // ── Face-normal UV for scanner dot grid (world-space normal, view-independent) ──
    vec3 absN = abs(vWorldNormal);
    vec2 surfaceUV;
    if (absN.y > absN.x && absN.y > absN.z) {
      surfaceUV = vPosition.xz;
    } else if (absN.x > absN.z) {
      surfaceUV = vPosition.yz;
    } else {
      surfaceUV = vPosition.xy;
    }

    // ── Anti-aliased dot grid ───────────────────────────────────────────────
    vec2  scaledUV       = surfaceUV * uDotDensity;
    vec2  gridUV         = fract(scaledUV) - 0.5;
    float dotRadius      = 0.2;
    float pixelFootprint = max(length(dFdx(scaledUV)), length(dFdy(scaledUV)));
    float blur           = max(pixelFootprint * 0.8, 0.01);
    float dotPat         = smoothstep(dotRadius + blur, dotRadius - blur, length(gridUV));
    dotPat = mix(dotPat, 0.125, smoothstep(0.15, 0.6, pixelFootprint));

    // ── Scanner sweep ───────────────────────────────────────────────────────
    float height  = uScanRangeMax > 0.0 ? uScanRangeMax : max(vBuildingHeight, uBuildingHeight);
    float cycle   = mod(uTime * uScanSpeed, 6.0);
    float scanY   = (cycle < 4.0) ? (height * cycle * 0.25) : 1.0e9;
    float scanEnv = smoothstep(0.0, 0.5, cycle) * smoothstep(4.0, 3.5, cycle);
    float dScan   = abs(vPosition.y - scanY);

    vec3 dotGlow    = mix(uDotColor, vec3(1.0), 0.35);
    vec3 emissive   = dotGlow * dotPat * uDotOpacity * 3.5;
    float scanCore  = smoothstep(0.15, 0.0, dScan);
    float scanGlowV = smoothstep(2.0,  0.0, dScan);
    emissive += uScanColor * scanCore  * 4.0 * scanEnv;
    emissive += uScanColor * scanGlowV * dotPat * 2.5 * scanEnv;
    emissive += hoverGlow;

    gl_FragColor = vec4(darkBase + emissive, opacity);
    return;
  }

  // ── Wireframe mode — solid color bypasses lighting / windows / fog ──────
  if (uWireframeEnabled > 0.5) {
    gl_FragColor = vec4(uWireframeColor, opacity);
    return;
  }

  // ── Base colour: regional + subtle per-building hue + cement texture ────
  vec3 tintedColor  = vColor * uTintColor * selTint + buildingHue() * 0.05;
  float cementFactor = computeCementTexture(vPosition, vNormal);
  tintedColor = tintedColor * (1.0 - cementFactor * 0.6);

  // ── Lighting ─────────────────────────────────────────────────────────────
  float shadowFactor = 1.0;
  #ifdef USE_SHADOWMAP
    #if NUM_DIR_LIGHT_SHADOWS > 0
      shadowFactor = getShadow(
        directionalShadowMap[0],
        directionalLightShadows[0].shadowMapSize,
        directionalLightShadows[0].shadowIntensity,
        directionalLightShadows[0].shadowBias,
        directionalLightShadows[0].shadowRadius,
        vDirectionalShadowCoord[0]
      );
    #endif
  #endif
  vec3 litBase = computeLit(tintedColor, shadowFactor);

  // ── Procedural window pattern ─────────────────────────────────────────────
  float glassDarken = 0.0;
  vec3  windowGlow  = vec3(0.0);
  float windowRef   = 0.0;
  computeWindowPattern(vPosition, vWorldNormal, glassDarken, windowGlow, windowRef);

  vec3 finalColor = litBase * (1.0 - glassDarken) + windowGlow;

  // ── Sun-tinted fog ──────────────────────────────────────────────────────
  float fogDist = length(vWorldPosition - uCameraPosition);
  float fogFactor = smoothstep(fogNear, fogFar, fogDist);
  vec3 viewDir = normalize(uCameraPosition - vWorldPosition);
  float sunAlignment = max(dot(viewDir, normalize(uSunDir)), 0.0);
  vec3 tintedFog = fogColor + uSunColor * sunAlignment * 0.35;
  finalColor = mix(tintedFog, finalColor, 1.0 - fogFactor);

  gl_FragColor = vec4(finalColor + hoverGlow, 1.0);
}
`;

// ── Factory ─────────────────────────────────────────────────────────────────

export function createMergedBuildingMaterial(): THREE.ShaderMaterial {
  // Custom uniforms specific to this material
  const customUniforms: Record<string, THREE.IUniform> = {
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
    uAmbientStrength: { value: 0.35 },
    uTintColor: { value: new THREE.Color(0xffffff) },
    uShininess: { value: 0 },
    uWindowEmissiveIntensity: { value: 0 },
    uWindowLitFraction: { value: 0.5 },
    uWindowReflectionIntensity: { value: 0 },
    uWindowGridScale: { value: 0.5 },
    uFloorHeight: { value: 3.5 },
    uWindowEmissiveColor: { value: new THREE.Color('#ffcc88') },
    uCameraPosition: { value: new THREE.Vector3(0, 10, 10) },
    uNormalStrength: { value: 0.2 },
    uCementRelief: { value: 0.15 },
    uAoCavityStrength: { value: 0.2 },

    // Wireframe colour override
    uWireframeColor: { value: new THREE.Color('#4a4a55') },
    uWireframeEnabled: { value: 0 },

    // Fog — manual (material.fog=false keeps Three.js out)
    fogColor: { value: new THREE.Color(0xf0ece0) },
    fogNear: { value: 100.0 },
    fogFar: { value: 1500.0 },
  };

  // Merge with THREE's lights uniforms so directionalShadowMap[],
  // directionalLightShadows[], directionalShadowMatrix[] are auto-populated
  // by the renderer. Required for getShadow() to work in the fragment shader.
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, customUniforms]);

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
    lights: true,
    fog: false,
  });

  return material;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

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

export function updateMergedScannerTime(
  material: THREE.ShaderMaterial,
  time: number,
  enabled: boolean,
): void {
  const u = material.uniforms as unknown as MergedBuildingUniforms;
  u.uTime.value = time;
  u.uEnabled.value = enabled ? 1 : 0;
}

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

/**
 * Set the global building opacity on a merged building material.
 * 1.0 = fully opaque, 0.0 = fully transparent.
 * This is multiplied per-fragment with the building's base colour in the shader.
 */
export function setMergedOpacity(material: THREE.ShaderMaterial, opacity: number): void {
  const u = material.uniforms as unknown as MergedBuildingUniforms;
  u.uOpacity.value = opacity;
}
