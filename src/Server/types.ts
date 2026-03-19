import type { Subprocess } from 'bun';

export interface PTYData {
  process: Subprocess<'pipe', 'pipe', 'pipe'> | null;
}
