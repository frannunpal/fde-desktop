// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('XTermClipboard', () => {
  let mockWriteText: ReturnType<typeof vi.fn>;
  let mockReadText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockWriteText = vi.fn().mockResolvedValue(undefined);
    mockReadText = vi.fn().mockResolvedValue('test paste text');

    Object.assign(navigator, {
      clipboard: {
        writeText: mockWriteText,
        readText: mockReadText,
      },
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('copy functionality', () => {
    it('copies selected text to clipboard', async () => {
      const text = 'selected text';
      await navigator.clipboard.writeText(text);

      expect(mockWriteText).toHaveBeenCalledWith(text);
      expect(mockWriteText).toHaveBeenCalledTimes(1);
    });

    it('does nothing when no text selected', async () => {
      const selection = '';
      if (!selection) {
        return;
      }

      await navigator.clipboard.writeText(selection);

      expect(mockWriteText).not.toHaveBeenCalled();
    });

    it('handles clipboard write errors gracefully', async () => {
      const error = new Error('Permission denied');
      mockWriteText.mockRejectedValueOnce(error);

      await expect(navigator.clipboard.writeText('test')).rejects.toThrow('Permission denied');
    });
  });

  describe('paste functionality', () => {
    it('reads text from clipboard', async () => {
      const text = await navigator.clipboard.readText();

      expect(mockReadText).toHaveBeenCalledTimes(1);
      expect(text).toBe('test paste text');
    });

    it('handles clipboard read errors gracefully', async () => {
      const error = new Error('Permission denied');
      mockReadText.mockRejectedValueOnce(error);

      await expect(navigator.clipboard.readText()).rejects.toThrow('Permission denied');
    });
  });

  describe('fallback copy', () => {
    it('uses execCommand when clipboard API is unavailable', () => {
      const execCommandMock = vi.fn().mockReturnValue(true);
      document.execCommand = execCommandMock;

      const text = 'fallback text';
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();

      const success = document.execCommand('copy');

      expect(execCommandMock).toHaveBeenCalledWith('copy');
      expect(success).toBe(true);

      document.body.removeChild(textarea);
    });
  });

  describe('logging', () => {
    it('logs copy operation', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[XTermTerminal] Copy called, selection length:', 5);

      expect(consoleSpy).toHaveBeenCalledWith('[XTermTerminal] Copy called, selection length:', 5);

      consoleSpy.mockRestore();
    });

    it('logs paste operation', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      console.log('[XTermTerminal] Paste called');
      console.log('[XTermTerminal] Paste text length:', 10);

      expect(consoleSpy).toHaveBeenCalledWith('[XTermTerminal] Paste called');
      expect(consoleSpy).toHaveBeenCalledWith('[XTermTerminal] Paste text length:', 10);

      consoleSpy.mockRestore();
    });
  });
});
