import type { AppEntry } from '../interfaces/IAppEntry';

export const DEFAULT_WINDOW_DIMENSIONS = {
  defaultWidth: 800,
  defaultHeight: 600,
  minWidth: 640,
  minHeight: 480,
} as const;

export const FilesApp: AppEntry = {
  id: 'files',
  name: 'FilesApp',
  icon: '📁',
  fcIcon: 'FcOpenedFolder',
  hasContextMenu: true,
  ...DEFAULT_WINDOW_DIMENSIONS,
};

export const SettingsApp: AppEntry = {
  id: 'settings',
  name: 'Settings',
  icon: '⚙️',
  fcIcon: 'FcSettings',
  singleWindow: true,
  ...DEFAULT_WINDOW_DIMENSIONS,
};

export const NotepadApp: AppEntry = {
  id: 'notepad',
  name: 'Notepad',
  icon: '📝',
  fcIcon: 'FcEditImage',
  ...DEFAULT_WINDOW_DIMENSIONS,
};

export const ImageViewerApp: AppEntry = {
  id: 'image-viewer',
  name: 'Image Viewer',
  icon: '🖼️',
  fcIcon: 'FcPicture',
  defaultWidth: 700,
  defaultHeight: 520,
  minWidth: 640,
  minHeight: 480,
};

export const PdfApp: AppEntry = {
  id: 'pdf',
  name: 'PDF Viewer',
  icon: '📄',
  fcIcon: 'FcDocument',
  defaultWidth: 780,
  defaultHeight: 580,
  minWidth: 640,
  minHeight: 480,
};

export const UploaderApp: AppEntry = {
  id: 'uploader',
  name: 'Uploader',
  icon: '📤',
  fcIcon: 'FcUpload',
  ...DEFAULT_WINDOW_DIMENSIONS,
};

export const MenuEditApp: AppEntry = {
  id: 'menuedit',
  name: 'MenuEdit',
  icon: '📁',
  fcIcon: 'FcFolder',
  singleWindow: true,
  ...DEFAULT_WINDOW_DIMENSIONS,
};

export const DeviceInfoApp: AppEntry = {
  id: 'device-info',
  name: 'Device Info',
  icon: '📊',
  fcIcon: 'FcBarChart',
  defaultWidth: 300,
  defaultHeight: 400,
  minWidth: 280,
  minHeight: 350,
  canMaximize: false,
  alwaysOnTop: true,
  singleWindow: true,
};

export const CalendarApp: AppEntry = {
  id: 'calendar',
  name: 'Calendar',
  icon: '📅',
  fcIcon: 'FcCalendar',
  defaultWidth: 320,
  defaultHeight: 370,
  minWidth: false,
  minHeight: false,
  canMaximize: false,
  singleWindow: true,
};

export const WikiApp: AppEntry = {
  id: 'wiki',
  name: 'Wiki',
  icon: '📚',
  fcIcon: 'FcWikipedia',
  defaultWidth: 1200,
  defaultHeight: 800,
  minWidth: 800,
  minHeight: 600,
};

export const CalculatorApp: AppEntry = {
  id: 'calculator',
  name: 'Calculator',
  icon: '🔢',
  fcIcon: 'FcCalculator',
  singleWindow: true,
  defaultWidth: 300,
  defaultHeight: 420,
  minWidth: 260,
  minHeight: 380,
  canMaximize: false,
};

export const CORE_APPS: AppEntry[] = [
  FilesApp,
  SettingsApp,
  NotepadApp,
  ImageViewerApp,
  PdfApp,
  UploaderApp,
  MenuEditApp,
  DeviceInfoApp,
  CalendarApp,
  WikiApp,
  CalculatorApp,
];

export const CORE_APP_IDS = CORE_APPS.map(app => app.id);
