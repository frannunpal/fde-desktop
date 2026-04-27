import type { FileNode } from '../interfaces';

/**
 * Configuration for mapping MIME types to applications.
 *
 * Used by the file handler registry to determine which app should open
 * a given file type and how to transform the file into content data.
 */
export interface AppFileHandler {
  /** The application ID that handles this MIME type */
  appId: string;
  /** MIME types this handler accepts (array for exact matches, function for predicates) */
  mimeTypes: string[] | ((mimeType: string) => boolean);
  /** Transforms a file node into content data for the app */
  transformContentData: (node: FileNode) => Record<string, unknown>;
}

const APP_FILE_HANDLERS: AppFileHandler[] = [];

export const registerAppFileHandler = (handler: AppFileHandler): void => {
  APP_FILE_HANDLERS.push(handler);
};

export const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/svg+xml',
  'image/webp',
  'image/bmp',
]);

export const TEXT_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/x-markdown',
  'application/json',
]);

registerAppFileHandler({
  appId: 'pdf',
  mimeTypes: ['application/pdf'],
  transformContentData: node => ({ src: node.url ?? node.name }),
});

registerAppFileHandler({
  appId: 'image-viewer',
  mimeTypes: (mimeType: string) => IMAGE_MIME_TYPES.has(mimeType) || mimeType.startsWith('image/'),
  transformContentData: node => ({ src: node.url ?? node.name }),
});

registerAppFileHandler({
  appId: 'notepad',
  mimeTypes: (mimeType: string) => TEXT_MIME_TYPES.has(mimeType) || mimeType.startsWith('text/'),
  transformContentData: node => ({
    url: node.url,
    initialName: node.name,
    fileId: node.id,
  }),
});

registerAppFileHandler({
  appId: 'dos-emulator',
  mimeTypes: ['application/jsdos', 'application/zip', 'application/x-zip-compressed'],
  transformContentData: node => ({
    autoLoad: { url: node.url ?? node.name, name: node.name },
  }),
});

function findHandler(mimeType: string | undefined): AppFileHandler | null {
  if (!mimeType) return null;

  for (const handler of APP_FILE_HANDLERS) {
    const matches =
      typeof handler.mimeTypes === 'function'
        ? handler.mimeTypes(mimeType)
        : handler.mimeTypes.includes(mimeType);

    if (matches) return handler;
  }

  return null;
}

/**
 * Finds the app ID for a given MIME type or file node.
 *
 * This function provides two overloads:
 * 1. String overload: Returns the app ID for a MIME type string
 * 2. Node overload: Returns the app ID with content data for a file node
 *
 * @param mimeType - MIME type string to look up
 * @returns The app ID (e.g., "pdf", "image-viewer", "files" for unknown)
 *
 * @param node - File node with mimeType property
 * @returns Object with appId and contentData, or null if no handler found
 *
 * @example
 * ```ts
 * // String overload
 * getAppIdForMime('application/pdf')  // "pdf"
 * getAppIdForMime('image/png')        // "image-viewer"
 * getAppIdForMime('text/plain')       // "notepad"
 *
 * // Node overload
 * getAppIdForMime({ mimeType: 'application/pdf', url: '/doc.pdf', name: 'doc.pdf' })
 * // { appId: 'pdf', contentData: { src: '/doc.pdf' } }
 * ```
 */
export function getAppIdForMime(mimeType: string | undefined): string;
export function getAppIdForMime(
  node: FileNode,
): { appId: string; contentData: Record<string, unknown> } | null;
export function getAppIdForMime(
  input: string | undefined | FileNode,
): string | { appId: string; contentData: Record<string, unknown> } | null {
  if (typeof input === 'string' || input === undefined) {
    const handler = findHandler(input);
    return handler?.appId ?? 'files';
  }

  const handler = findHandler(input.mimeType);
  if (!handler) return null;

  return {
    appId: handler.appId,
    contentData: handler.transformContentData(input),
  };
}
