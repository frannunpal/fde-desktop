import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSettingsStore } from '../stores/settingsStore';
import { GOOGLE_FONTS_HREF } from '../constants/Fonts';
import { injectFontLink } from './injectFontLink';

export interface FontDownloadProgress {
  status: 'idle' | 'downloading' | 'done' | 'error';
  loaded: number;
  total: number | null;
  percent: number | null;
  error: string | null;
}

interface FontDownloadResult {
  font: string;
  success: boolean;
}

const fetchFontCss = async (font: string): Promise<FontDownloadResult> => {
  const href = GOOGLE_FONTS_HREF[font];
  if (!href) {
    throw new Error(`Font "${font}" not found in Google Fonts`);
  }

  const response = await fetch(href);

  if (!response.ok) {
    throw new Error(`Failed to download font: HTTP ${response.status}`);
  }

  await response.text();
  injectFontLink(font);
  return { font, success: true };
};

export const useFontDownload = (font: string | null) => {
  const queryClient = useQueryClient();
  const markFontDownloaded = useSettingsStore(state => state.markFontDownloaded);
  const downloadedFonts = useSettingsStore(state => state.downloadedFonts);

  const isDownloaded = font ? downloadedFonts.includes(font) : false;
  const needsDownload = font && !isDownloaded && GOOGLE_FONTS_HREF[font];

  const query = useQuery<FontDownloadResult, Error, FontDownloadResult, [string, string]>({
    queryKey: ['font', font ?? ''],
    queryFn: async ({ queryKey }) => {
      const [, fontName] = queryKey;
      if (!fontName || !GOOGLE_FONTS_HREF[fontName]) {
        throw new Error(`Font "${fontName}" not available`);
      }
      const result = await fetchFontCss(fontName);
      if (result.success) {
        markFontDownloaded(fontName);
      }
      return result;
    },
    enabled: !!needsDownload,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  const progress: FontDownloadProgress = query.isFetching
    ? { status: 'downloading', loaded: 0, total: null, percent: null, error: null }
    : query.isError
      ? {
          status: 'error',
          loaded: 0,
          total: null,
          percent: null,
          error: query.error?.message ?? 'Unknown error',
        }
      : query.isSuccess
        ? { status: 'done', loaded: 0, total: 0, percent: 100, error: null }
        : { status: 'idle', loaded: 0, total: null, percent: null, error: null };

  const reset = () => {
    if (font) {
      queryClient.removeQueries({ queryKey: ['font', font] });
    }
  };

  return {
    ...query,
    progress,
    isDownloaded,
    reset,
  };
};
