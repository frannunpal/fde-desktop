/**
 * shadowModule — Custom GLSL shadow shader module for deck.gl
 *
 * Provides RGBA depth packing/unpacking, PCF 3×3 soft shadows,
 * and bias correction. Mirrors deck.gl's internal shadow module
 * pattern but simplified.
 *
 * Injected globally via _addDefaultShaderModule() by ShadowMapEffect.
 *
 * Shader hooks used:
 *   vs:DECKGL_FILTER_GL_POSITION — compute shadow position in light clip-space
 *   fs:DECKGL_FILTER_COLOR      — apply shadow weight to fragment color
 *
 * @see https://solar-vortex.github.io/blog/post/customshaders/
 */

import type { Texture } from '@luma.gl/core';
import { project } from '@deck.gl/core';

// ─── GLSL ──────────────────────────────────────────────────────────────────

const uniformBlock = /* glsl */ `\
layout(std140) uniform cityshadowUniforms {
  bool drawShadowMap;
  bool useShadowMap;
  vec4 color;
  vec2 shadowMapSize;
  mat4 viewProjectionMatrix;
  vec4 projectCenter;
} cityshadow;
`;

const vertex = /* glsl */ `\
out vec3 shadow_vPosition;

vec4 shadow_setVertexPosition(vec4 position_commonspace) {
  if (cityshadow.drawShadowMap) {
    // Shadow pass: render geometry from light's POV so depth buffer
    // stores light-space depth for correct shadow comparison later
    return project_common_position_to_clipspace(
      position_commonspace,
      cityshadow.viewProjectionMatrix,
      cityshadow.projectCenter
    );
  }
  if (cityshadow.useShadowMap) {
    // Main pass: compute shadow_vPosition in light clip-space
    vec4 shadowMap_position = project_common_position_to_clipspace(
      position_commonspace,
      cityshadow.viewProjectionMatrix,
      cityshadow.projectCenter
    );
    shadow_vPosition = (shadowMap_position.xyz / shadowMap_position.w + 1.0) / 2.0;
  }
  return gl_Position;
}
`;

const vs = `\
${uniformBlock}
${vertex}
`;

const fragment = /* glsl */ `\
uniform sampler2D shadow_uShadowMap;

in vec3 shadow_vPosition;

const vec4 bitPackShift = vec4(1.0, 255.0, 65025.0, 16581375.0);
const vec4 bitUnpackShift = 1.0 / bitPackShift;
const vec4 bitMask = vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);

float shadow_getShadowWeight(vec3 position, sampler2D shadowMap) {
  // Early-out if outside shadow map bounds
  if (any(lessThan(position.xy, vec2(0.0))) || any(greaterThan(position.xy, vec2(1.0)))) {
    return 1.0;
  }
  vec4 rgbaDepth = texture(shadowMap, position.xy);
  float z = dot(rgbaDepth, bitUnpackShift);
  return smoothstep(0.001, 0.01, position.z - z);
}

float shadow_getPCFWeight(vec3 position, sampler2D shadowMap, vec2 texelSize) {
  float shadow = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 offset = vec2(float(x), float(y)) * texelSize;
      shadow += shadow_getShadowWeight(vec3(position.xy + offset, position.z), shadowMap);
    }
  }
  return shadow / 9.0;
}

vec4 shadow_filterShadowColor(vec4 color) {
  if (cityshadow.drawShadowMap) {
    // Pack depth as RGBA for the shadow map
    vec4 rgbaDepth = fract(gl_FragCoord.z * bitPackShift);
    rgbaDepth -= rgbaDepth.gbaa * bitMask;
    return rgbaDepth;
  }
  if (cityshadow.useShadowMap) {
    vec2 texelSize = 1.0 / cityshadow.shadowMapSize;
    float shadowWeight = shadow_getPCFWeight(shadow_vPosition, shadow_uShadowMap, texelSize);

    // shadowWeight: 1.0 = fully lit, 0.0 = fully in shadow
    // cityshadow.color.a = shadow intensity (0.6 = 60% dark at max)
    float shadowAlpha = 1.0 - (1.0 - shadowWeight) * (1.0 - cityshadow.color.a);
    float blendedAlpha = shadowAlpha + color.a * (1.0 - shadowAlpha);

    return vec4(
      mix(color.rgb, cityshadow.color.rgb, shadowAlpha / max(blendedAlpha, 0.001)),
      blendedAlpha
    );
  }
  return color;
}
`;

const fs = `\
${uniformBlock}
${fragment}
`;

// ─── Types ──────────────────────────────────────────────────────────────────

export type ShadowModuleProps = {
  project?: any;
  drawToShadowMap?: boolean;
  useShadowMap?: boolean;
  shadowMap?: Texture;
  shadowMapSize?: [number, number];
  viewProjectionMatrix?: number[];
  projectCenter?: number[];
  shadowColor?: [number, number, number, number];
};

// ─── Module ─────────────────────────────────────────────────────────────────

const shadowModule = {
  name: 'cityshadow',
  dependencies: [project],
  vs,
  fs,
  inject: {
    'vs:DECKGL_FILTER_GL_POSITION': /* glsl */ `\
    position = shadow_setVertexPosition(geometry.position);
    `,
    'fs:DECKGL_FILTER_COLOR': /* glsl */ `\
    color = shadow_filterShadowColor(color);
    `,
  },
  getUniforms: (opts?: Partial<ShadowModuleProps>) => {
    const {
      drawToShadowMap = false,
      useShadowMap = false,
      shadowMap,
      shadowMapSize = [2048, 2048] as [number, number],
      viewProjectionMatrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      projectCenter = [0, 0, 0, 0],
      shadowColor = [0, 0, 0, 0.6],
    } = opts ?? {};

    return {
      drawShadowMap: drawToShadowMap,
      useShadowMap,
      color: shadowColor,
      shadowMapSize,
      viewProjectionMatrix,
      projectCenter,
      shadow_uShadowMap: shadowMap ?? null,
    };
  },
  uniformTypes: {
    drawShadowMap: 'f32',
    useShadowMap: 'f32',
    color: 'vec4<f32>',
    shadowMapSize: 'vec2<f32>',
    viewProjectionMatrix: 'mat4x4<f32>',
    projectCenter: 'vec4<f32>',
  },
} as const;

export default shadowModule;
