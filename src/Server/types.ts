import type { Subprocess } from 'bun';

export interface PTYData {
  process: Subprocess<'pipe', 'pipe', 'pipe'> | null;
}

export interface HMRData {
  id: string;
}

export type WebSocketData = PTYData | HMRData;
