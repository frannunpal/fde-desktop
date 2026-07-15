import { useEffect } from 'react';

/**
 * Preload heavy chunks in the background while the user is on the login screen.
 * This ensures the desktop experience feels instant once the user logs in.
 */
export function useChunkPreloader() {
  useEffect(() => {
    // Wait a moment for the login to render, then start preloading
    const timer = setTimeout(() => {
      // These are the heavy chunks we want to load while the user sees the login
      const chunks = [
        () => import('../components/FdeDesktop/FdeDesktopContent'),
        () => import('../components/Apps/SettingsApp/SettingsApp'),
        () => import('../components/Apps/FilesApp/FilesApp'),
        () => import('../components/Apps/NotesApp/NotesApp'),
      ];

      let i = 0;
      const loadNext = () => {
        if (i >= chunks.length) return;
        chunks[i]()
          .then(() => {
            i++;
            setTimeout(loadNext, 200);
          })
          .catch(() => {
            i++;
            setTimeout(loadNext, 200);
          });
      };

      loadNext();
    }, 1000);

    return () => clearTimeout(timer);
  }, []);
}
