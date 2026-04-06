export const APP_IDS = {
  WELCOME: 'welcome',
  NOTEPAD: 'notepad',
  UPLOADER: 'uploader',
  FILES: 'files',
  SETTINGS: 'settings',
  PDF: 'pdf',
  CALENDAR: 'calendar',
  STORYBOOK: 'storybook',
  LINKEDIN: 'linkedin',
  GITHUB: 'github',
  IMAGE_VIEWER: 'image-viewer',
  DOS_EMULATOR: 'dos-emulator',
  DOOM: 'doom',
  TERMINAL: 'terminal',
  CODE_SERVER: 'code-server',
  DEVICE_INFO: 'device-info',
  MENUEDIT: 'menuedit',
} as const;

export const APP_ID_TO_TRANSLATION_KEY: Record<string, string> = {
  [APP_IDS.FILES]: 'filesApp',
  [APP_IDS.PDF]: 'pdfViewer',
  [APP_IDS.IMAGE_VIEWER]: 'imageViewer',
  [APP_IDS.DOS_EMULATOR]: 'dosEmulator',
  [APP_IDS.CODE_SERVER]: 'codeServer',
  [APP_IDS.DEVICE_INFO]: 'deviceInfo',
};

export type AppId = (typeof APP_IDS)[keyof typeof APP_IDS];

export const DESKTOP_APPS: AppId[] = [
  APP_IDS.WELCOME,
  APP_IDS.UPLOADER,
  APP_IDS.TERMINAL,
  APP_IDS.CODE_SERVER,
  APP_IDS.STORYBOOK,
  APP_IDS.SETTINGS,
  APP_IDS.NOTEPAD,
  APP_IDS.LINKEDIN,
  APP_IDS.GITHUB,
  APP_IDS.FILES,
  APP_IDS.DOOM,
];
