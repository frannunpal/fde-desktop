/**
 * Color utility functions
 *
 * hexToRgb, hexToRgba shared across the cities package.
 */

/**
 * Convert a hex color string (#RRGGBB) to an RGB number array [r, g, b]
 * where each channel is in the 0-255 range (deck.gl light format).
 */
export function hexToRgb(hex: string): [number, number, number] {
  const match = hex.replace('#', '').match(/^([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/);
  if (!match) {
    return [255, 255, 255]; // fallback to white on invalid input
  }
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

/**
 * Convert a hex color string (#RRGGBB) to an RGBA number array [r, g, b, a]
 * where each channel is in the 0-255 range (deck.gl fill color format).
 */
export function hexToRgba(hex: string, alpha: number): [number, number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  return [r, g, b, Math.round(alpha * 255)];
}

/**
 * Convert RGB channels (0-255) to hex string #RRGGBB.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const _clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${_clamp(r).toString(16).padStart(2, '0')}${_clamp(g).toString(16).padStart(2, '0')}${_clamp(b).toString(16).padStart(2, '0')}`;
}

/**
 * Interpolate between two hex colors.
 */
export function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(
    Math.round(ar + (br - ar) * t),
    Math.round(ag + (bg - ag) * t),
    Math.round(ab + (bb - ab) * t),
  );
}
