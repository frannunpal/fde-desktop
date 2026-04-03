import { isDocker } from '@fde-desktop/fde-core';

/**
 * Resets the server-side workspace by calling POST /api/fs/reset.
 * Only runs in Docker mode — no-op in browser or Electron.
 */
export async function resetDockerWorkspace(): Promise<void> {
  if (!isDocker()) return;
  await fetch('/api/fs/reset', { method: 'POST' });
  await fetch('/api/fs/seed', { method: 'POST' });
}
