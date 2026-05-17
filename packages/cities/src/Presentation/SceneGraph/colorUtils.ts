/**
 * Color utility functions for deck.gl schema mapping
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
