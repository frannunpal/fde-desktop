/**
 * Fallback copy function for non-secure contexts or when clipboard API fails.
 * Uses deprecated execCommand but works in more contexts.
 */
export default function fallbackCopy(text: string): void {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  try {
    const success = document.execCommand('copy');
    console.log('[XTermTerminal] Fallback copy result:', success ? 'success' : 'failed');
  } catch (err) {
    console.error('[XTermTerminal] Fallback copy failed:', err);
  } finally {
    document.body.removeChild(textarea);
  }
}
