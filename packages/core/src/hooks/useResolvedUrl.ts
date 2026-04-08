import { useState, useEffect, useRef, useMemo } from 'react';
import { fileSystem } from '../stores/desktopStore';
import { isDocker } from '../utils/getRuntime';
import { getBaseUrl } from '../utils/getBaseUrl';
import { isCSSGradient } from '../utils/gradient';

export function useResolvedUrl(url: string | undefined): string | undefined {
  const needsBlobResolution = useMemo(
    () => (url?.startsWith('idb://') || (isDocker() && url?.startsWith('/api/fs'))) ?? false,
    [url],
  );

  const isApiFsUrl = useMemo(() => url?.startsWith('/api/fs') ?? false, [url]);

  const [blobUrl, setBlobUrl] = useState<string | undefined>(undefined);
  const revokeRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!url || !needsBlobResolution) return;

    let cancelled = false;

    fileSystem.toBlobUrl(url).then((result: string | null) => {
      if (cancelled) {
        if (result) URL.revokeObjectURL(result);
        return;
      }
      revokeRef.current = result ?? undefined;
      setBlobUrl(result ?? undefined);
    });

    return () => {
      cancelled = true;
      if (revokeRef.current) {
        URL.revokeObjectURL(revokeRef.current);
        revokeRef.current = undefined;
      }
      setBlobUrl(undefined);
    };
  }, [url, needsBlobResolution]);

  if (!url) return undefined;

  if (isCSSGradient(url)) return url;

  if (isApiFsUrl && needsBlobResolution) {
    return blobUrl;
  }

  if (!needsBlobResolution) {
    if (url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    const base = getBaseUrl();
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${normalizedBase}${url}`;
  }

  return blobUrl;
}
