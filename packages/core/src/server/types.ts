import type { IPty } from 'bun-pty';

export interface PTYData {
  process: IPty | null;
}

export interface HMRData {
  id: string;
}

export type WebSocketData = PTYData | HMRData;
