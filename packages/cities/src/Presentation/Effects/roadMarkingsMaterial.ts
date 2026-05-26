/**
 * roadMarkingsMaterial — THREE.ShaderMaterial for procedurally-drawn road
 * markings (lane lines, crosswalks, edge lines) using UV coordinates.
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

void main() {
  vUv        = uv;
  vec4 wp   = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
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

  gl_FragColor = vec4(col, 1.0);
}
`;

export function createRoadMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRoadColor:   { value: new THREE.Color(0x444444) },
      uCenterColor: { value: new THREE.Color(0xffcc00) },
      uLaneColor:   { value: new THREE.Color(0xcccccc) },
      uDashLen:     { value: 3.0 },
      uGapLen:      { value: 5.0 },
      uLaneWidth:   { value: 0.35 },
    },
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
  });
}
