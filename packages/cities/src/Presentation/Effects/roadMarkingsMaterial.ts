/**
 * roadMarkingsMaterial — THREE.ShaderMaterial for procedurally-drawn road
 * markings (lane lines, crosswalks, edge lines) using UV coordinates.
 *
 * Supports shadow receiving so buildings cast shadows onto roads.
 *
 * UV convention:
 *   U = cumulative distance along the road (metres)
 *   V = across the road width: -1 (left edge), 0 (center), +1 (right edge)
 *
 * Note: roads are narrow (1.5-3 world units), so all marking widths are
 * scaled generously relative to V range so they're visible.
 */
import * as THREE from 'three';

const vertexShader = /* glsl */ `
varying vec2  vUv;
varying vec3  vWorldPos;

// Shadow map declarations
#include <shadowmap_pars_vertex>

void main() {
  vUv        = uv;
  vec4 wp   = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;

  #ifdef USE_SHADOWMAP
    #if NUM_DIR_LIGHT_SHADOWS > 0
      vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * wp;
    #endif
  #endif

  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform vec3  uRoadColor;
uniform vec3  uCenterColor;   // double yellow
uniform vec3  uLaneColor;     // white dashes
uniform float uDashLen;
uniform float uGapLen;
uniform float uLaneWidth;     // fraction of half-road per lane

varying vec2  vUv;

// <common> defines PI, PI2, RECIPROCAL_PI, and helpers (interleavedGradientNoise,
// vogelDiskSample) that <shadowmap_pars_fragment> references in three >= 0.180.
// Must precede the shadow chunk.
#include <common>

// Shadow map parsing + getShadow()
#include <shadowmap_pars_fragment>

void main() {
  float along = vUv.x;       // metres along road
  float cross = vUv.y;       // -1 .. +1 across road

  vec3 col = uRoadColor;

  // ── Double yellow center line ──────────────────────────────────────────
  // Roads are 1.5-3 units wide, so use generous V-range thresholds
  float centerMark = 1.0 - smoothstep(0.0, 0.28, abs(cross));
  col = mix(col, uCenterColor, centerMark);

  // ── White dashed lane lines at ±laneWidth ─────────────────────────────
  float lanePos = uLaneWidth;
  float laneDist = abs(abs(cross) - lanePos);
  float dashPat = step(0.5, fract(along / (uDashLen + uGapLen)));
  float laneMark = (1.0 - smoothstep(0.0, 0.12, laneDist)) * dashPat;
  col = mix(col, uLaneColor, laneMark);

  // ── Solid white edge lines at V=±1 ────────────────────────────────────
  float edgeDist = 1.0 - abs(cross);
  float edgeMark = 1.0 - smoothstep(0.0, 0.12, edgeDist);
  col = mix(col, uLaneColor, edgeMark * 0.7);

  // ── Crosswalks at regular intervals along the road ────────────────────
  float block = mod(along, 50.0);
  float crosswalk = 1.0 - smoothstep(0.0, 4.0, abs(block - 25.0));
  float barPat = step(0.5, fract(cross * 6.0));
  col = mix(col, vec3(0.25), crosswalk * barPat * 0.5);

  // ── Shadow modulation — buildings cast shadows onto road surface ─────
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
  // Darken road colour in shadow — subtler than buildings (asphalt scatters less)
  col = mix(col, col * 0.5, 1.0 - shadowFactor);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function createRoadMaterial(): THREE.ShaderMaterial {
  const customUniforms: Record<string, THREE.IUniform> = {
    uRoadColor: { value: new THREE.Color(0x444444) },
    uCenterColor: { value: new THREE.Color(0xffcc00) },
    uLaneColor: { value: new THREE.Color(0xcccccc) },
    uDashLen: { value: 3.0 },
    uGapLen: { value: 5.0 },
    uLaneWidth: { value: 0.35 },
  };

  // Merge with THREE's lights uniforms so directionalShadowMap[],
  // directionalLightShadows[], directionalShadowMatrix[] are auto-populated
  // by the renderer. Required for getShadow() to work in the fragment shader.
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, customUniforms]);

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    lights: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
