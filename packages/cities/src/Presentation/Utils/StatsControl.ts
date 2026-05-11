// ============================================================================
// StatsControl — FPS/frame-time as a native Mapbox IControl
// Sits in the same control panel as Navigation, Scale, Geolocate.
// Styled via mapboxControls.css — inherits theme colors automatically.
// Click the button to toggle the stats panel.
// ============================================================================

export class StatsControl {
  private container!: HTMLDivElement;
  private panel!: HTMLDivElement;
  private button!: HTMLButtonElement;
  private frameCount = 0;
  private lastTime = performance.now();
  private rafId = 0;
  private expanded = false;

  onAdd(): HTMLElement {
    this.container = document.createElement('div');
    this.container.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';

    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.title = 'Toggle stats';
    // Layout only — colors come from mapboxControls.css via .mapboxgl-ctrl-group button
    this.button.style.cssText =
      'width:29px;height:29px;font-size:9px;font-weight:700;font-family:monospace;' +
      'display:flex;align-items:center;justify-content:center;cursor:pointer;';
    this.button.textContent = 'FPS';
    this.button.addEventListener('click', () => this.toggle());

    this.panel = document.createElement('div');
    // Layout + spacing only — colors inherited from parent .mapboxgl-ctrl-group
    this.panel.style.cssText =
      'display:none;padding:4px 8px;font-size:10px;font-family:monospace;' +
      'white-space:pre;line-height:1.6;border-top:1px solid var(--mantine-color-default-border);';

    this.container.appendChild(this.button);
    this.container.appendChild(this.panel);
    this.rafId = requestAnimationFrame(this.loop);
    return this.container;
  }

  onRemove(): void {
    cancelAnimationFrame(this.rafId);
    this.container.remove();
  }

  private toggle(): void {
    this.expanded = !this.expanded;
    this.panel.style.display = this.expanded ? 'block' : 'none';
  }

  private readonly loop = (): void => {
    this.frameCount++;
    const now = performance.now();
    const elapsed = now - this.lastTime;
    if (elapsed >= 500) {
      const fps = Math.round((this.frameCount * 1000) / elapsed);
      const ms = (elapsed / this.frameCount).toFixed(1);
      this.button.textContent = `${fps}`;
      if (this.expanded) this.panel.textContent = `FPS  ${fps}\nms   ${ms}`;
      this.frameCount = 0;
      this.lastTime = now;
    }
    this.rafId = requestAnimationFrame(this.loop);
  };
}
