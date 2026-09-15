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
 *  - PCSS: blocker search → penumbra estimation → variable-radius filtering.
 *  - Single shadow light (no max_lights=2 complexity).
 *  - Configurable bias via uniform.
 *  - lightSize uniform for PCSS penumbra estimation.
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

// ── PCSS Step 1: Blocker search ──────────────────────────────────────────────
// Samples the shadow map at Poisson disk positions around the fragment.
// Returns average depth of occluders (fragments closer to the light than the
// receiver), or 0.0 if no blockers are found.
float cityshadow_findBlockerAvg(vec2 uv, float receiverDepth, float searchRadius) {
  vec2 texel = 1.0 / cityshadow.shadowMapSize;
  float totalBlockerDepth = 0.0;
  float blockerCount = 0.0;

  for (int i = 0; i < 16; i++) {
    vec2 sampleUV = uv + cityshadow_poissonDisk[i] * searchRadius * texel;
    if (any(lessThan(sampleUV, vec2(0.0))) || any(greaterThan(sampleUV, vec2(1.0))))
      continue;

    vec4 rgba = texture(cityshadow_uShadowMap, sampleUV);
    float occluderDepth = dot(rgba, cityshadow_bitUnpackShift);

    if (occluderDepth < receiverDepth - cityshadow.shadowBias) {
      totalBlockerDepth += occluderDepth;
      blockerCount += 1.0;
    }
  }

  return blockerCount > 0.0 ? totalBlockerDepth / blockerCount : 0.0;
}

// ── PCSS Step 2: Penumbra estimation ─────────────────────────────────────────
// Standard PCSS formula (Fernando 2005, Gumbau 2010):
//   penumbraSize = (z_receiver - z_blocker) / z_blocker * lightSize
// Clamped to [0, pcfRadius] to avoid excessive blurring.
float cityshadow_estimatePenumbra(float receiverDepth, float avgBlockerDepth) {
  float penumbra = (receiverDepth - avgBlockerDepth) / avgBlockerDepth * cityshadow.lightSize;
  return clamp(penumbra, 0.0, float(cityshadow.pcfRadius));
}

// ── Poisson-disk PCF with variable radius ────────────────────────────────────
// radius: filter radius in texels (pcfRadius for fixed, penumbraSize from PCSS).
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

// ── Main filter entry point ──────────────────────────────────────────────────
// PCSS flow:
//   1. Early-out if fragment is outside the light frustum (no shadow).
//   2. Search for blockers in the shadow map.
//   3a. Blocker found → estimate penumbra size → variable-radius PCF.
//   3b. No blocker  → fixed-radius PCF (base softness).
vec4 cityshadow_filterColor(vec4 color) {
  if (cityshadow.drawShadowMap) {
    // Pack receiver depth as RGBA for the shadow map texture.
    vec4 rgba = fract(gl_FragCoord.z * cityshadow_bitPackShift);
    rgba -= rgba.gbaa * cityshadow_bitMask;
    return rgba;
  }
  if (cityshadow.useShadowMap) {
    vec3 pos = cityshadow_vPosition;

    // Early out: fragment outside light frustum → fully lit (no clamp-to-edge artefact).
    if (any(lessThan(pos.xy, vec2(0.0))) || any(greaterThan(pos.xy, vec2(1.0)))) {
      return color;
    }

    // PCSS Step 1: Find average blocker depth
    float avgBlocker = cityshadow_findBlockerAvg(pos.xy, pos.z, 8.0);

    float shadowWeight;
    if (avgBlocker > 0.0) {
      // PCSS Step 2+3: Penumbra estimate + variable-radius PCF
      float penumbraSize = cityshadow_estimatePenumbra(pos.z, avgBlocker);
      shadowWeight = cityshadow_pcf(pos, penumbraSize);
    } else {
      // No blocker found — fragment is in full light. Use fixed-radius PCF for base softness.
      shadowWeight = cityshadow_pcf(pos, cityshadow.pcfRadius);
    }

    // Blend shadow color into fragment color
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
   *  Used by PCSS penumbra estimation. Default 2.0. */
  lightSize?: number;
  viewProjectionMatrix?: number[];
  projectCenter?: number[];
  shadowColor?: [number, number, number, number];
};

// ── Module ───────────────────────────────────────────────────────────────────

/** Default shadow tint and opacity: black at 50% opacity. */
export const DEFAULT_SHADOW_COLOR: [number, number, number, number] = [0, 0, 0, 0.5];

/**
 * Mutable shared uniform state — set by ShadowMapEffect.setProps() or
 * setCityshadowUniforms(). getUniforms() reads from this as the base
 * (before applying opts overrides from preRender's shaderModuleProps).
 *
 * This works around deck.gl not calling getShaderModuleProps on custom
 * effects for the cityshadow module in some configurations.
 */
const _sharedState: CityShadowModuleProps = {
  useShadowMap: false,
  shadowMap: null,
  shadowMapSize: [2048, 2048] as [number, number],
  shadowBias: -0.007,
  pcfRadius: 3,
  lightSize: 8.0,
  shadowColor: DEFAULT_SHADOW_COLOR,
};

/** Update the shared state that getUniforms reads from. */
export function setCityshadowUniforms(props: Partial<CityShadowModuleProps>): void {
  Object.assign(_sharedState, props);
}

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
    // Base: shared state (updated by ShadowMapEffect.setProps / setCityshadowUniforms)
    // Then apply opts overrides (from preRender's shaderModuleProps)
    const base = _sharedState;
    const merged = opts ? { ...base, ...opts } : base;

    const {
      drawToShadowMap = false,
      useShadowMap,
      shadowMap,
      shadowMapSize,
      shadowBias,
      pcfRadius,
      lightSize,
      viewProjectionMatrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      projectCenter = [0, 0, 0, 0],
      shadowColor,
    } = merged;

    // Omit cityshadow_uShadowMap when shadowMap is falsy: returning null/undefined
    // here would overwrite a valid previous binding with null, causing luma.gl to
    // warn "Binding not found". Omitting the key leaves the previous binding intact.
    const samplerBinding = shadowMap ? { cityshadow_uShadowMap: shadowMap } : {};

    if (drawToShadowMap) {
      return {
        drawShadowMap: true,
        useShadowMap: false,
        color: DEFAULT_SHADOW_COLOR,
        shadowMapSize: [2048, 2048],
        shadowBias: -0.007,
        pcfRadius: 3,
        lightSize: 8.0,
        viewProjectionMatrix,
        projectCenter,
        ...samplerBinding,
      };
    }
    return {
      drawShadowMap: false,
      useShadowMap: useShadowMap ?? false,
      color: shadowColor ?? DEFAULT_SHADOW_COLOR,
      shadowMapSize: shadowMapSize ?? [2048, 2048],
      shadowBias: shadowBias ?? -0.007,
      pcfRadius: pcfRadius ?? 3,
      lightSize: lightSize ?? 8.0,
      viewProjectionMatrix,
      projectCenter,
      ...samplerBinding,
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
