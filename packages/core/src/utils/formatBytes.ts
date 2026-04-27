/**
 * Formats bytes into a human-readable string with appropriate units.
 *
 * Converts a byte count into the most suitable unit (B, KB, MB, GB, TB)
 * with one decimal place precision.
 *
 * @param bytes - The number of bytes to format
 * @returns A formatted string like "1.5 KB" or "2.3 GB"
 *
 * @example
 * ```ts
 * formatBytes(0)        // "0 B"
 * formatBytes(1024)    // "1 KB"
 * formatBytes(1536)    // "1.5 KB"
 * formatBytes(1048576) // "1 MB"
 * ```
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const index = Math.min(i, sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, index)).toFixed(1))} ${sizes[index]}`;
}
