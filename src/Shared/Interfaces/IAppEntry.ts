export interface AppEntry {
  id: string;
  name: string;
  icon: string;
  fcIcon?: string;
  iconColor?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  minWidth?: number | false;
  minHeight?: number | false;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
}
