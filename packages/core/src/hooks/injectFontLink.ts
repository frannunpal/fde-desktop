import { GOOGLE_FONTS_HREF } from '../constants/Fonts';

export const injectFontLink = (font: string): void => {
  const href = GOOGLE_FONTS_HREF[font];
  if (!href) return;
  const existing = document.head.querySelector<HTMLLinkElement>(`link[data-font="${font}"]`);
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute('data-font', font);
  document.head.appendChild(link);
};
