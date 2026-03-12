import { useState, useEffect, useRef, useMemo } from 'react';
import { fileSystem } from '@presentation/Store/desktopStore';

export function useResolvedUrl(url: string | undefined): string | undefined {
  const isIdb = useMemo(() => url?.startsWith('idb://') ?? false, [url]);
  const [blobUrl, setBlobUrl] = useState<string | undefined>(undefined);
  const revokeRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!url || !isIdb) return;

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
  }, [url, isIdb]);

  if (!url) return undefined;

  if (!isIdb) {
    if (url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    const base = import.meta.env.BASE_URL as string;
    return `${base}${url}`;
  }

  return blobUrl;
}
