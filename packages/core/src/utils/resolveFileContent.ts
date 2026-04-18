import type { FileNode } from '../interfaces/FileNode';
import type { IFileSystem } from '../interfaces/IFileSystem';

export async function resolveFileContent(node: FileNode, fs: IFileSystem): Promise<string> {
  if (node.content) return node.content;
  if (node.url) {
    const urlParams = new URLSearchParams(node.url.split('?')[1] ?? '');
    const path = urlParams.get('path');
    if (path) {
      try {
        return await fs.readFile(path);
      } catch {
        return '';
      }
    }
  }
  return '';
}
