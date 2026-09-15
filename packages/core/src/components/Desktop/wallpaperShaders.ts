/**
 * GLSL sources for the live ('webgl') wallpaper module.
 *
 * One shared vertex shader draws a single oversized triangle covering the whole
 * canvas; each preset contributes its own fragment shader. All fragment shaders
 * share the same uniforms: `u_resolution`, `u_time` (seconds) and `u_intensity`.
 *
 * Written in GLSL ES 1.00 (WebGL1) so the wallpaper runs on the widest possible
 * range of machines without extra shader compilation guards.
 */
import type { WallpaperShaderPreset } from '../../interfaces/ISettingsState';

export const WALLPAPER_VERTEX_SHADER = `
attribute vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const PLASMA_FRAGMENT_SHADER = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
  vec2 p = uv * 2.0 - 1.0;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);

  float t = u_time * 0.6;
  float v = sin(p.x * 2.2 + t) * 0.5
          + sin(p.y * 2.6 - t * 0.8) * 0.5
          + sin((p.x + p.y) * 1.7 + t * 0.5) * 0.5
          + sin(length(p) * 3.5 - t * 1.3) * 0.5;
  float a = clamp(v * 0.25 + 0.5, 0.0, 1.0);

  vec3 deep = vec3(0.05, 0.07, 0.20);
  vec3 mid = vec3(0.35, 0.26, 0.68);
  vec3 warm = vec3(0.72, 0.44, 0.85);

  vec3 col = mix(deep, mid, smoothstep(0.0, 0.55, a));
  col = mix(col, warm, smoothstep(0.6, 1.0, a));
  col *= u_intensity;

  float vignette = 1.0 - 0.30 * dot(p * 0.45, p * 0.45);
  gl_FragColor = vec4(clamp(col * vignette, 0.0, 1.0), 1.0);
}
`;

const AURORA_FRAGMENT_SHADER = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
  vec2 p = uv * 2.0 - 1.0;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);

  float t = u_time * 0.35;
  vec3 col = mix(vec3(0.02, 0.03, 0.09), vec3(0.05, 0.09, 0.20), uv.y);

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.30 + fi * 0.24 + 0.10 * sin(p.x * 1.3 + t * (1.0 + fi * 0.35) + fi * 2.1);
    float d = (p.y - y) * 3.2;
    float band = exp(-d * d);
    vec3 tint = fi < 0.5
      ? vec3(0.20, 0.85, 0.60)
      : (fi < 1.5 ? vec3(0.30, 0.55, 0.95) : vec3(0.65, 0.35, 0.90));
    col += tint * band * 0.55;
  }

  col *= u_intensity;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const WAVES_FRAGMENT_SHADER = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
  vec2 p = uv * 2.0 - 1.0;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);

  float t = u_time * 0.5;
  float v = sin(p.x * 1.6 + t) * 0.30;
  v += sin(p.x * 2.7 - t * 1.3) * sin(p.y * 1.9 + t * 0.7) * 0.18;
  v += sin(p.y * 2.2 + t * 0.9) * 0.22;
  v += sin((p.x - p.y) * 1.1 + t * 0.6) * 0.20;

  float a = clamp(v + 0.5, 0.0, 1.0);
  vec3 deep = vec3(0.03, 0.06, 0.16);
  vec3 shallow = vec3(0.10, 0.45, 0.62);
  vec3 crest = vec3(0.55, 0.82, 0.92);

  vec3 col = mix(deep, shallow, smoothstep(0.10, 0.60, a));
  col = mix(col, crest, smoothstep(0.65, 1.0, a) * 0.85);
  col *= u_intensity;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const WALLPAPER_FRAGMENT_SHADERS: Record<WallpaperShaderPreset, string> = {
  plasma: PLASMA_FRAGMENT_SHADER,
  aurora: AURORA_FRAGMENT_SHADER,
  waves: WAVES_FRAGMENT_SHADER,
};
