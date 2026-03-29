/**
 * Simple non-cryptographic djb2 hash fallback for non-secure contexts.
 * Incorporates both content hash and byte length for reasonable deduplication.
 */
function djb2Hash(buffer: Uint8Array): string {
  let hash = 5381;
  for (let i = 0; i < buffer.length; i++) {
    hash = ((hash << 5) + hash) ^ buffer[i];
    hash = hash >>> 0; // keep as unsigned 32-bit
  }
  return hash.toString(16).padStart(8, '0') + buffer.length.toString(16).padStart(8, '0');
}

export async function hashBlob(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (crypto?.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Fallback for non-secure contexts (HTTP): use simple hash
  console.warn('[hashBlob] crypto.subtle unavailable (non-secure context), using fallback hash');
  return djb2Hash(bytes);
}
