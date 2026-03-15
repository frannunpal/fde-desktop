const BUILD_TIME_BASE_URL = (import.meta.env.BASE_URL as string) || '/';

let cachedBaseUrl: string | null = null;
let testBaseUrl: string | null = null;

export function setTestBaseUrl(url: string | null): void {
  testBaseUrl = url;
  cachedBaseUrl = null;
}

export function getBaseUrl(): string {
  if (cachedBaseUrl !== null) {
    return cachedBaseUrl;
  }

  if (testBaseUrl !== null) {
    cachedBaseUrl = testBaseUrl;
    return cachedBaseUrl;
  }

  const baseElement = document.querySelector('base[href]');
  if (baseElement) {
    const href = baseElement.getAttribute('href');
    if (href) {
      cachedBaseUrl = href;
      return href;
    }
  }

  cachedBaseUrl = BUILD_TIME_BASE_URL;
  return cachedBaseUrl;
}

export function resetBaseUrlCache(): void {
  cachedBaseUrl = null;
}

export function resolveUrl(relativeUrl: string): string {
  if (!relativeUrl) {
    return relativeUrl;
  }

  if (
    relativeUrl.startsWith('http://') ||
    relativeUrl.startsWith('https://') ||
    relativeUrl.startsWith('idb://') ||
    relativeUrl.startsWith('blob:')
  ) {
    return relativeUrl;
  }

  if (relativeUrl.startsWith('/')) {
    return relativeUrl;
  }

  const base = getBaseUrl();
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;

  return normalizedBase + relativeUrl;
}
