export interface AppEntry {
  id: string;
  name: string;
  icon: string;
  fcIcon?: string;
  iconUrl?: string;
  iconColor?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  minWidth?: number | false;
  minHeight?: number | false;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
  autoLoad?: { url: string; name?: string };
  hasContextMenu?: boolean;
  multipleWindow?: boolean;
}
