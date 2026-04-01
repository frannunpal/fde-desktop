import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

declare const __APP_ID__: string;
const APP_ID = __APP_ID__;
const CONTAINER_ID = `app-container-${APP_ID}`;

function waitForContainer(): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const timeout = 10000;

    const check = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (container) {
        resolve(container);
        return;
      }
      if (Date.now() - startTime >= timeout) {
        reject(new Error(`[${APP_ID}] Container #${CONTAINER_ID} not found`));
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}

async function init() {
  try {
    const container = await waitForContainer();

    const fran = (window as unknown as { __FRAN_API__?: {
      registerAppInstance?: (appId: string, instance: unknown) => void
    }}).__FRAN_API__;

    const root = ReactDOM.createRoot(container);
    root.render(<App />);

    fran?.registerAppInstance?.(APP_ID, root);
    console.log(`[${APP_ID}] React app initialized`);
  } catch (err) {
    console.error(`[${APP_ID}] Failed to initialize:`, err);
  }
}

init();
