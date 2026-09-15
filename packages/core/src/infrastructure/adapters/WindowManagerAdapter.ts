import { createWindow } from '../../domain';
import type { WindowInput, WindowState } from '../../types';
import type { SnapGeometry } from '../../domain/windowSnapping';
import type { WindowEntity, IWindowManager } from '../../interfaces';

const ALWAYS_ON_TOP_OFFSET = 10_000;

export class WindowManagerAdapter implements IWindowManager {
  private windows: Map<string, WindowEntity> = new Map();
  private nextZIndex = 1;

  private assignZIndex(alwaysOnTop: boolean): number {
    const raw = this.nextZIndex++;
    return alwaysOnTop ? ALWAYS_ON_TOP_OFFSET + raw : raw;
  }

  reset(): void {
    this.windows.clear();
    this.nextZIndex = 1;
  }

  loadWindows(windows: WindowEntity[]): void {
    this.windows.clear();
    let maxZIndex = 0;
    for (const w of windows) {
      this.windows.set(w.id, w);
      const raw = (w.alwaysOnTop ?? false) ? w.zIndex - ALWAYS_ON_TOP_OFFSET : w.zIndex;
      if (raw > maxZIndex) maxZIndex = raw;
    }
    this.nextZIndex = maxZIndex + 1;
  }

  getAll(): WindowEntity[] {
    return Array.from(this.windows.values());
  }

  getById(id: string): WindowEntity | undefined {
    return this.windows.get(id);
  }

  open(input: WindowInput): WindowEntity {
    const window = createWindow(input);
    window.zIndex = this.assignZIndex(window.alwaysOnTop ?? false);
    this.windows.set(window.id, window);
    return window;
  }

  close(id: string): void {
    this.windows.delete(id);
  }

  minimize(id: string): void {
    this.updateWindow(id, { state: 'minimized' });
  }

  maximize(id: string): void {
    this.updateWindow(id, { state: 'maximized' });
  }

  restore(id: string): void {
    this.updateWindow(id, { state: 'normal' });
  }

  focus(id: string): void {
    const window = this.windows.get(id);
    if (!window) return;
    const newZIndex = this.assignZIndex(window.alwaysOnTop ?? false);
    this.updateWindow(id, { zIndex: newZIndex });
  }

  move(id: string, x: number, y: number): void {
    this.updateWindow(id, { x, y });
  }

  resize(id: string, width: number, height: number): void {
    this.updateWindow(id, { width, height });
  }

  applyGeometry(id: string, geometry: SnapGeometry, state: WindowState): void {
    this.updateWindow(id, { ...geometry, state });
  }

  private updateWindow(id: string, patch: Partial<WindowEntity>): void {
    const window = this.windows.get(id);
    if (!window) return;
    this.windows.set(id, { ...window, ...patch });
  }
}
