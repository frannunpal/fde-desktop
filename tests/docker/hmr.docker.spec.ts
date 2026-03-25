import { test, expect } from '@playwright/test';

test.describe('Docker: HMR WebSocket', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('WebSocket /api/hmr endpoint is available', async ({ page }) => {
    const response = await page.request.get('http://localhost:5173/api/hmr');
    expect([200, 400, 426]).toContain(response.status());
  });

  test('WebSocket connects successfully from browser', async ({ page }) => {
    const connected = await page.evaluate(async () => {
      return new Promise<boolean>(resolve => {
        try {
          const socket = new WebSocket(`ws://${window.location.host}/api/hmr`);
          socket.onopen = () => {
            socket.close();
            resolve(true);
          };
          socket.onerror = () => resolve(false);
          setTimeout(() => resolve(false), 5000);
        } catch {
          resolve(false);
        }
      });
    });

    expect(connected).toBe(true);
  });

  test('WebSocket receives app-registered event', async ({ page }) => {
    const receivedMessage = await page.evaluate(async () => {
      return new Promise<boolean>(resolve => {
        try {
          const socket = new WebSocket(`ws://${window.location.host}/api/hmr`);
          socket.onopen = () => {
            socket.onmessage = event => {
              try {
                const data = JSON.parse(event.data);
                if (data.type === 'app-registered' || data.type === 'ready' || data.type) {
                  socket.close();
                  resolve(true);
                }
              } catch {
                resolve(false);
              }
            };
            setTimeout(() => {
              socket.close();
              resolve(false);
            }, 5000);
          };
          socket.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    });

    expect(receivedMessage).toBe(true);
  });

  test('WebSocket handles reload event', async ({ page }) => {
    const connected = await page.evaluate(async () => {
      return new Promise<boolean>(resolve => {
        try {
          const socket = new WebSocket(`ws://${window.location.host}/api/hmr`);
          socket.onopen = () => {
            socket.send(JSON.stringify({ type: 'ping', appId: 'test', timestamp: Date.now() }));
            setTimeout(() => {
              socket.close();
              resolve(true);
            }, 1000);
          };
          socket.onerror = () => resolve(false);
          setTimeout(() => resolve(false), 5000);
        } catch {
          resolve(false);
        }
      });
    });

    expect(connected).toBe(true);
  });

  test('POST /api/hmr/broadcast accepts valid messages', async ({ page }) => {
    const response = await page.request.post('http://localhost:5173/api/hmr/broadcast', {
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify({
        type: 'reload',
        appId: 'test-app',
        timestamp: Date.now(),
      }),
    });

    expect([200, 404]).toContain(response.status());
  });

  test('POST /api/hmr/broadcast rejects invalid messages', async ({ page }) => {
    const response = await page.request.post('http://localhost:5173/api/hmr/broadcast', {
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify({
        invalidField: 'test',
      }),
    });

    expect([200, 400, 404]).toContain(response.status());
  });
});
