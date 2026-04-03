function djb2Hash(buffer: Uint8Array): string {
  let hash = 5381;
  for (let i = 0; i < buffer.length; i++) {
    hash = ((hash << 5) + hash) ^ buffer[i];
    hash = hash >>> 0;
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

  console.warn('[hashBlob] crypto.subtle unavailable (non-secure context), using fallback hash');
  return djb2Hash(bytes);
}
