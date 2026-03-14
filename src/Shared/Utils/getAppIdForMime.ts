import type { FileNode } from '@/Shared/Interfaces/FileNode';

export interface AppFileHandler {
  appId: string;
  mimeTypes: string[] | ((mimeType: string) => boolean);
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
