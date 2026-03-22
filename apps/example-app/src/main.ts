import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

const APP_ID = 'example-app';
const CONTAINER_ID = `app-container-${APP_ID}`;

function init() {
  const container = document.getElementById(CONTAINER_ID);

  if (!container) {
    console.error(`[${APP_ID}] Container #${CONTAINER_ID} not found`);
    return;
  }

  createApp(App).mount(container);
  console.log(`[${APP_ID}] Vue app initialized`);
}

// Wait for DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 50));
} else {
  setTimeout(init, 50);
}
