import { test, expect } from '@playwright/test';

test.describe('ChatWindow Visual Tests', () => {
  test('default chat window renders correctly', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--default');
    const chatWindow = page.locator('[data-testid="chat-window"]');
    await expect(chatWindow).toHaveScreenshot('chat-window-default.png');
  });

  test('chat window with messages', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--with-avatars');
    const chatWindow = page.locator('[data-testid="chat-window"]');
    await expect(chatWindow).toHaveScreenshot('chat-window-with-messages.png');
  });

  test('empty state', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--empty');
    const chatWindow = page.locator('[data-testid="chat-window"]');
    await expect(chatWindow).toHaveScreenshot('chat-window-empty.png');
  });

  test('typing indicator', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--with-typing-indicator');
    const typingIndicator = page.locator('[data-testid="typing-indicator"]');
    await expect(typingIndicator).toHaveScreenshot('typing-indicator.png');
  });

  test('message with attachments', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--with-attachments');
    const attachment = page.locator('[data-testid="attachment-att-1"]');
    await expect(attachment).toHaveScreenshot('attachment-preview.png');
  });

  test('loading state', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--loading');
    const chatWindow = page.locator('[data-testid="chat-window"]');
    await expect(chatWindow).toHaveScreenshot('chat-window-loading.png');
  });

  test('dark mode', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--default');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-mantine-color-scheme', 'dark');
    });
    const chatWindow = page.locator('[data-testid="chat-window"]');
    await expect(chatWindow).toHaveScreenshot('chat-window-dark.png');
  });

  test('focus states for accessibility', async ({ page }) => {
    await page.goto('/iframe.html?id=chat-chatwindow--default');

    const textarea = page.locator('textarea');
    await textarea.focus();
    await expect(textarea).toHaveScreenshot('chat-input-focused.png');

    const sendButton = page.locator('[data-testid="send-button"]');
    await sendButton.focus();
    await expect(sendButton).toHaveScreenshot('send-button-focused.png');
  });
});
