// FranDesktop API types
// These are available at runtime via window.__FRAN_API__

interface FranAPI {
  openApp: (appId: string) => void;
  closeWindow: () => void;
  showNotification: (options: {
    title: string;
    message: string;
    type?: 'info' | 'success' | 'error';
  }) => void;
  getWindows: () => Array<{ id: string; title: string; content: string }>;
}

// App entry point
const APP_ID = '{{APP_ID}}';

interface AppState {
  count: number;
  message: string;
}

function initApp(): void {
  const container = document.getElementById(`app-container-${APP_ID}`);

  if (!container) {
    console.error(`[App] Container #app-container-${APP_ID} not found`);
    return;
  }

  // TypeScript now knows container is HTMLElement due to early return
  const appContainer = container as HTMLDivElement;

  // Get API reference (type assertion for external API)
  const fran = (window as unknown as { __FRAN_API__?: FranAPI }).__FRAN_API__;

  // App state
  const state: AppState = {
    count: 0,
    message: 'Hello from {{APP_NAME}}!',
  };

  // Render function
  function render(): void {
    appContainer.innerHTML = `
      <div style="padding: 20px; font-family: system-ui, sans-serif;">
        <h1 style="margin: 0 0 16px 0;">{{APP_NAME}}</h1>
        <p style="color: #666;">${state.message}</p>
        <p style="font-size: 48px; font-weight: bold;">${state.count}</p>
        <div style="display: flex; gap: 8px; margin-top: 16px;">
          <button id="increment-btn" style="padding: 8px 16px; cursor: pointer;">Increment</button>
          <button id="decrement-btn" style="padding: 8px 16px; cursor: pointer;">Decrement</button>
        </div>
        <div style="margin-top: 16px; display: flex; gap: 8px;">
          <button id="notify-btn" style="padding: 8px 16px; cursor: pointer;">Send Notification</button>
          <button id="close-btn" style="padding: 8px 16px; cursor: pointer;">Close Window</button>
        </div>
      </div>
    `;

    // Attach event listeners
    document.getElementById('increment-btn')?.addEventListener('click', () => {
      state.count++;
      render();
    });

    document.getElementById('decrement-btn')?.addEventListener('click', () => {
      state.count--;
      render();
    });

    document.getElementById('notify-btn')?.addEventListener('click', () => {
      fran?.showNotification({
        title: '{{APP_NAME}}',
        message: `Count is now ${state.count}`,
        type: 'info',
      });
    });

    document.getElementById('close-btn')?.addEventListener('click', () => {
      fran?.closeWindow();
    });
  }

  // Initial render
  render();

  console.log('[App] {{APP_NAME}} initialized');
}

// Wait for DOM and container
document.addEventListener('DOMContentLoaded', () => {
  // Small delay to ensure framework has created the container
  setTimeout(initApp, 100);
});

// Also try to init immediately if DOM is already ready
if (document.readyState !== 'loading') {
  setTimeout(initApp, 100);
}

export {};
