import type { WindowInput, WindowState } from '../types';
import type { SnapGeometry } from '../domain/windowSnapping';
import type { WindowEntity } from './WindowEntity';

export interface IWindowManager {
  getAll(): WindowEntity[];
  getById(id: string): WindowEntity | undefined;
  open(input: WindowInput): WindowEntity;
  close(id: string): void;
  minimize(id: string): void;
  maximize(id: string): void;
  restore(id: string): void;
  focus(id: string): void;
  move(id: string, x: number, y: number): void;
  resize(id: string, width: number, height: number): void;
  /** Applies position, size and state in one update (window snapping). */
  applyGeometry(id: string, geometry: SnapGeometry, state: WindowState): void;
  loadWindows(windows: WindowEntity[]): void;
}
