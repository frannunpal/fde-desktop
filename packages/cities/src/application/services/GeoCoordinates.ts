/**
 * GeoCoordinates - Derive geographic coordinates from seed
 *
 * Uses deterministic hash to generate latitude/longitude from seed.
 * Lat range: [-60, 75] (avoiding poles)
 * Lon range: [-180, 180]
 */

/**
 * DJB2 hash function for deterministic coordinate generation
 */
function djb2Hash(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Normalize hash to range [0, 1]
 */
function normalizeHash(hash: number): number {
  // Use modulo and division to get a value in [0, 1)
  return (hash % 1000000) / 1000000;
}

/**
 * Convert seed to geographic coordinates.
 *
 * Latitude range: [-60, 75] (avoiding extreme polar regions)
 * Longitude range: [-180, 180]
 * Precision: 6 decimal places (~11m accuracy)
 *
 * @param seed - Generation seed string
 * @returns Object with lat and lon properties
 */
export function seedToCoordinates(seed: string): { lat: number; lon: number } {
  // Generate two different hashes for lat and lon
  const latHash = djb2Hash(seed + ':lat');
  const lonHash = djb2Hash(seed + ':lon');

  // Normalize to [0, 1]
  const latNorm = normalizeHash(latHash);
  const lonNorm = normalizeHash(lonHash);

  // Map to ranges
  // Lat: -60 to 75 (135 degree range, avoiding poles)
  // Lon: -180 to 180 (360 degree range, full world)
  const lat = Math.round((latNorm * 135 - 60) * 1000000) / 1000000;
  const lon = Math.round((lonNorm * 360 - 180) * 1000000) / 1000000;

  return { lat, lon };
}

/**
 * Format coordinates as DMS (degrees, minutes, seconds) string.
 *
 * @param lat - Latitude
 * @param lon - Longitude
 * @returns Formatted string like "N 40°07'30\" W 3°42'15\""
 */
export function formatCoordinatesDMS(lat: number, lon: number): string {
  const formatDMS = (decimal: number, isLat: boolean): string => {
    const abs = Math.abs(decimal);
    const degrees = Math.floor(abs);
    const minutes = Math.floor((abs - degrees) * 60);
    const seconds = Math.round(((abs - degrees) * 60 - minutes) * 60);

    const dir = isLat
      ? (decimal >= 0 ? 'N' : 'S')
      : (decimal >= 0 ? 'E' : 'W');

    return `${dir} ${degrees}°${minutes}'${seconds}"`;
  };

  return `${formatDMS(lat, true)} ${formatDMS(lon, false)}`;
}

/**
 * Format coordinates as DD (decimal degrees) string.
 *
 * @param lat - Latitude
 * @param lon - Longitude
 * @returns Formatted string like "40.123456° N, 3.654321° W"
 */
export function formatCoordinatesDD(lat: number, lon: number): string {
  const formatDD = (decimal: number, isLat: boolean): string => {
    const abs = Math.abs(decimal);
    const dir = isLat
      ? (decimal >= 0 ? 'N' : 'S')
      : (decimal >= 0 ? 'E' : 'W');
    return `${abs.toFixed(6)}° ${dir}`;
  };

  return `${formatDD(lat, true)}, ${formatDD(lon, false)}`;
}