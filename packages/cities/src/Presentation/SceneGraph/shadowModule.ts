/**
 * shadowModule — deck.gl shader module for custom shadow mapping.
 *
 * Uses the `project` module from deck.gl so coordinates are projected
 * correctly in all projection modes (WEB_MERCATOR, WEB_MERCATOR_AUTO_OFFSET).
 *
 * Improvements over the deck.gl builtin 'shadow' module:
 *  - Out-of-frustum guard: fragments whose UV falls outside [0,1] receive no
 *    shadow instead of clamping to the border depth (which caused a black
 *    triangle/wedge artefact when rotating the camera).
 *  - Poisson disk PCF (16 samples) with rotated kernel per fragment.
 *  - Single shadow light (no max_lights=2 complexity).
 *  - Configurable bias via uniform.
 *  - lightSize uniform for PCSS penumbra estimation (FASE 2).
 *
 * Registered globally via deck._addDefaultShaderModule() by ShadowMapEffect.
 *
 * Shader hooks:
 *   vs:DECKGL_FILTER_GL_POSITION — project vertex to light clip-space
 *   fs:DECKGL_FILTER_COLOR       — blend shadow weight into fragment color
 */

import type { Texture } from '@luma.gl/core';
import { project } from '@deck.gl/core';

// ── Uniform block ────────────────────────────────────────────────────────────

const uniformBlock = /* glsl */ `\
layout(std140) uniform cityshadowUniforms {
  bool  drawShadowMap;
  bool  useShadowMap;
  vec4  color;
  vec2  shadowMapSize;
  float shadowBias;
  float pcfRadius;
  float lightSize;
  mat4  viewProjectionMatrix;
  vec4  projectCenter;
} cityshadow;
`;

// ── Vertex shader ────────────────────────────────────────────────────────────

const vertex = /* glsl */ `\
out vec3 cityshadow_vPosition;

void cityshadow_setPosition(vec4 position_commonspace) {
  if (cityshadow.drawShadowMap) {
    // Shadow pass: multiply directly by light VP (already in centered common space).
    // No projectCenter offset — that belongs to the camera projection, not the light.
    gl_Position = cityshadow.viewProjectionMatrix * position_commonspace;
    return;
  }
  if (cityshadow.useShadowMap) {
    // Main pass: same direct multiply → light NDC → [0,1] for shadow map lookup.
    vec4 lightClip = cityshadow.viewProjectionMatrix * position_commonspace;
    cityshadow_vPosition = (lightClip.xyz / lightClip.w + 1.0) * 0.5;
  }
}
`;

const vs = `${uniformBlock}${vertex}`;

// ── Fragment shader ──────────────────────────────────────────────────────────

const fragment = /* glsl */ `\
uniform sampler2D cityshadow_uShadowMap;

in vec3 cityshadow_vPosition;

const vec4 cityshadow_bitPackShift   = vec4(1.0, 255.0, 65025.0, 16581375.0);
const vec4 cityshadow_bitUnpackShift = 1.0 / cityshadow_bitPackShift;
const vec4 cityshadow_bitMask        = vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);

// Poisson-disk kernel (16 samples) — non-regular distribution within unit circle.
// Reduces banding compared to grid-based PCF.
const vec2 cityshadow_poissonDisk[16] = vec2[16](
  vec2(0.8660, 0.5000), vec2(-0.8660, -0.5000),
  vec2(0.2588, 0.9659), vec2(-0.2588, -0.9659),
  vec2(0.5000, -0.8660), vec2(-0.5000, 0.8660),
  vec2(0.9659, -0.2588), vec2(-0.9659, 0.2588),
  vec2(0.7071, 0.7071), vec2(-0.7071, -0.7071),
  vec2(0.7071, -0.7071), vec2(-0.7071, 0.7071),
  vec2(0.3827, 0.9239), vec2(-0.3827, -0.9239),
  vec2(0.9239, 0.3827), vec2(-0.9239, -0.3827)
);

// Returns shadow weight in [0,1]: 0 = fully lit, 1 = fully in shadow.
// Returns 0 for fragments outside the light frustum (no clamp-to-edge artefact).
float cityshadow_sampleWeight(vec2 uv, float receiverDepth, float bias) {
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) {
    return 0.0;
  }
  vec4 rgba = texture(cityshadow_uShadowMap, uv);
  float occluderDepth = dot(rgba, cityshadow_bitUnpackShift);
  return step(occluderDepth + bias, receiverDepth);
}

// Poisson-disk PCF with variable radius and per-fragment kernel rotation.
// radius: filter radius in texels (e.g., pcfRadius from uniform, or penumbraSize from PCSS).
// Kernel is rotated by the fragment's depth gradient to break up regular patterns
// that cause banding.
float cityshadow_pcf(vec3 position, float radius) {
  vec2 texel = 1.0 / cityshadow.shadowMapSize;

  // Slope-scaled bias: steeper incidence angle → larger bias to avoid shadow acne.
  float dzdx = dFdx(position.z);
  float dzdy = dFdy(position.z);
  float slopeBias = cityshadow.shadowBias * sqrt(dzdx * dzdx + dzdy * dzdy) * 32.0;
  float bias = cityshadow.shadowBias + clamp(slopeBias, 0.0, cityshadow.shadowBias * 8.0);

  // Rotate kernel per-fragment using screen-space depth gradient direction.
  float angle = atan(dzdx, dzdy);
  float c = cos(angle);
  float s = sin(angle);

  float weight = 0.0;
  for (int i = 0; i < 16; i++) {
    vec2 k = cityshadow_poissonDisk[i];
    vec2 rk = vec2(k.x * c - k.y * s, k.x * s + k.y * c);
    weight += cityshadow_sampleWeight(
      position.xy + rk * radius * texel,
      position.z,
      bias
    );
  }
  return weight * (1.0 / 16.0);
}

vec4 cityshadow_filterColor(vec4 color) {
  if (cityshadow.drawShadowMap) {
    // Pack receiver depth as RGBA for the shadow map texture.
    vec4 rgba = fract(gl_FragCoord.z * cityshadow_bitPackShift);
    rgba -= rgba.gbaa * cityshadow_bitMask;
    return rgba;
  }
  if (cityshadow.useShadowMap) {
    float shadowWeight = cityshadow_pcf(cityshadow_vPosition, cityshadow.pcfRadius);
    // shadowWeight: 0 = lit, 1 = shadowed
    // cityshadow.color.a = max shadow intensity (e.g. 0.5 = 50% darkening)
    float darkening = shadowWeight * cityshadow.color.a;
    return vec4(mix(color.rgb, cityshadow.color.rgb, darkening), color.a);
  }
  return color;
}
`;

const fs = `${uniformBlock}${fragment}`;

// ── Types ────────────────────────────────────────────────────────────────────

export type CityShadowModuleProps = {
  /** Pass from LightingEffect/getShaderModuleProps so deck.gl resolves the projection */
  project?: unknown;
  drawToShadowMap?: boolean;
  useShadowMap?: boolean;
  shadowMap?: Texture | null;
  shadowMapSize?: [number, number];
  shadowBias?: number;
  pcfRadius?: number;
  /** Apparent size of the light source — controls global shadow softness.
   *  Used by PCSS penumbra estimation (FASE 2). Default 2.0. */
  lightSize?: number;
  viewProjectionMatrix?: number[];
  projectCenter?: number[];
  shadowColor?: [number, number, number, number];
};

// ── Module ───────────────────────────────────────────────────────────────────

const cityshadowModule = {
  name: 'cityshadow',
  dependencies: [project],
  vs,
  fs,
  inject: {
    'vs:DECKGL_FILTER_GL_POSITION': /* glsl */ `\
    cityshadow_setPosition(geometry.position);
    `,
    'fs:DECKGL_FILTER_COLOR': /* glsl */ `\
    color = cityshadow_filterColor(color);
    `,
  },
  getUniforms(opts?: Partial<CityShadowModuleProps>) {
    const {
      drawToShadowMap = false,
      useShadowMap = false,
      shadowMap,
      shadowMapSize = [2048, 2048] as [number, number],
      shadowBias = 0.005,
      pcfRadius = 1,
      lightSize = 2.0,
      viewProjectionMatrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      projectCenter = [0, 0, 0, 0],
      shadowColor = [0, 0, 0, 0.5] as [number, number, number, number],
    } = opts ?? {};

    return {
      drawShadowMap: drawToShadowMap,
      useShadowMap,
      color: shadowColor,
      shadowMapSize,
      shadowBias,
      pcfRadius,
      lightSize,
      viewProjectionMatrix,
      projectCenter,
      cityshadow_uShadowMap: shadowMap ?? null,
    };
  },
  uniformTypes: {
    drawShadowMap: 'f32',
    useShadowMap: 'f32',
    color: 'vec4<f32>',
    shadowMapSize: 'vec2<f32>',
    shadowBias: 'f32',
    pcfRadius: 'f32',
    lightSize: 'f32',
    viewProjectionMatrix: 'mat4x4<f32>',
    projectCenter: 'vec4<f32>',
  },
} as const;

export default cityshadowModule;
