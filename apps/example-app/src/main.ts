import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

const APP_ID = 'example-app';
const CONTAINER_ID = `app-container-${APP_ID}`;
const READY_TIMEOUT = 10000;

function waitForContainer(): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const check = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (container) {
        resolve(container);
        return;
      }

      if (Date.now() - startTime >= READY_TIMEOUT) {
        reject(
          new Error(`[${APP_ID}] Container #${CONTAINER_ID} not found after ${READY_TIMEOUT}ms`),
        );
        return;
      }

      setTimeout(check, 100);
    };

    check();
  });
}

const logger = {
  log: (...args: unknown[]) => console.log(`[${APP_ID}]`, ...args),
  warn: (...args: unknown[]) => console.warn(`[${APP_ID}]`, ...args),
  error: (...args: unknown[]) => console.error(`[${APP_ID}]`, ...args),
};

function init() {
  waitForContainer()
    .then(container => {
      const fran = (
        window as unknown as {
          __FRAN_API__?: {
            registerAppInstance?: (appId: string, instance: unknown) => void;
          };
        }
      ).__FRAN_API__;

      if (!fran?.registerAppInstance) {
        logger.warn('__FRAN_API__ not available, app ready will be triggered by timeout');
      }

      const instance = createApp(App);
      instance.mount(container);

      // Notify framework that app is ready
      if (fran?.registerAppInstance) {
        fran.registerAppInstance(APP_ID, instance);
        logger.log('Vue app initialized and registered');
      } else {
        logger.log('Vue app initialized (no API available)');
      }
    })
    .catch(err => {
      logger.error('Failed to initialize:', err);
    });
}

init();
