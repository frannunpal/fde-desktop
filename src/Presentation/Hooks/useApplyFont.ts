import { useEffect } from 'react';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { FONT_STACKS, GOOGLE_FONTS_HREF, AVAILABLE_FONTS } from '@/Shared/Constants/Fonts';

export { FONT_STACKS, GOOGLE_FONTS_HREF };

/**
 * Builds a Google Fonts URL for a custom font name.
 */
const buildGoogleFontsUrl = (fontName: string): string => {
  const familyParam = fontName.replace(/\s+/g, '+');
  return `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
};

/**
 * Injects a Google Fonts <link> tag into the document head for the given font.
 * Safe to call multiple times — deduplicates by data-font attribute.
 */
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

/**
 * Applies the currently selected font stack to the document root.
 * Also re-injects <link> tags for all previously downloaded fonts on mount.
 */
export const useApplyFont = (): void => {
  const font = useSettingsStore(state => state.font);
  const fontSize = useSettingsStore(state => state.fontSize);
  const downloadedFonts = useSettingsStore(state => state.downloadedFonts);

  useEffect(() => {
    downloadedFonts.forEach(fontName => {
      // For custom fonts not in GOOGLE_FONTS_HREF, build the URL dynamically
      if (!GOOGLE_FONTS_HREF[fontName]) {
        (GOOGLE_FONTS_HREF as Record<string, string>)[fontName] = buildGoogleFontsUrl(fontName);
      }
      injectFontLink(fontName);
    });
  }, [downloadedFonts]);

  useEffect(() => {
    const presetFonts = AVAILABLE_FONTS.map(f => f.value);
    const isPresetFont = presetFonts.includes(font);

    // Inject font link for custom downloaded fonts when selected
    if (!isPresetFont && downloadedFonts.includes(font)) {
      // Ensure URL exists for custom fonts
      if (!GOOGLE_FONTS_HREF[font]) {
        (GOOGLE_FONTS_HREF as Record<string, string>)[font] = buildGoogleFontsUrl(font);
      }
      injectFontLink(font);
    }

    let stack: string;
    if (isPresetFont) {
      stack = FONT_STACKS[font] ?? FONT_STACKS['system-ui'];
    } else if (downloadedFonts.includes(font)) {
      // Custom downloaded font - use it directly
      stack = `"${font}", sans-serif`;
    } else {
      stack = FONT_STACKS['system-ui'];
    }

    document.documentElement.style.setProperty('font-family', stack);
    document.documentElement.style.setProperty('--mantine-font-family', stack);
    document.documentElement.style.setProperty('font-size', `${fontSize}px`);
  }, [font, fontSize, downloadedFonts]);
};
