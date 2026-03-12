import { useTranslation } from 'react-i18next';

const APP_ID_TO_TRANSLATION_KEY: Record<string, string> = {
  notepad: 'notepad',
  uploader: 'uploader',
  files: 'files',
  settings: 'settings',
  pdf: 'pdfViewer',
  calendar: 'calendar',
  storybook: 'storybook',
  linkedin: 'linkedin',
  github: 'github',
  'image-viewer': 'imageViewer',
  'dos-emulator': 'dosEmulator',
  doom: 'doom',
  terminal: 'terminal',
  'device-info': 'deviceInfo',
  welcome: 'welcome',
  menuedit: 'menuedit',
};

export function useAppName(appId: string | undefined): string {
  const { t } = useTranslation('apps');

  if (!appId) {
    return '';
  }

  const translationKey = APP_ID_TO_TRANSLATION_KEY[appId];

  if (!translationKey) {
    return appId;
  }

  return t(`names.${translationKey}`);
}
