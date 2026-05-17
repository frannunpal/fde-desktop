/**
 * TheatreToggleWidget — deck.gl Widget that opens the CitiesTheatre panel
 *
 * Renders a 🎭 button in the deck.gl widget area. When clicked, calls
 * the provided onToggle callback to open the theatre window.
 *
 * Uses onAdd() to return the DOM element directly instead of relying
 * on onRenderHTML, which may not be called by all deck.gl hosts
 * (MapboxOverlay in particular).
 */

import { Widget } from '@deck.gl/core';
import type { WidgetProps, WidgetPlacement } from '@deck.gl/core';

interface TheatreToggleWidgetProps extends WidgetProps {
  placement?: WidgetPlacement;
  onToggle?: () => void;
}

export class TheatreToggleWidget extends Widget<TheatreToggleWidgetProps> {
  static defaultProps: Required<TheatreToggleWidgetProps> = {
    id: 'theatre-toggle',
    placement: 'top-left',
    style: {},
    className: '',
    _container: null,
    onToggle: () => {},
  };

  override placement: WidgetPlacement = 'top-left';
  override className: string = 'deck-widget-theatre-toggle';

  constructor(props: TheatreToggleWidgetProps = {}) {
    super({ ...TheatreToggleWidget.defaultProps, ...props });
    this.placement = this.props.placement ?? 'top-left';
  }

  override onAdd(): HTMLDivElement {
    const root = this.onCreateRootElement();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = 'Open Theatre';
    btn.textContent = '🎭';
    btn.style.cssText =
      'width:var(--button-size,28px);height:var(--button-size,28px);' +
      'font-size:14px;cursor:pointer;border:none;border-radius:var(--button-corner-radius,4px);' +
      'background:var(--button-background,rgba(0,0,0,0.5));' +
      'color:var(--button-text,#fff);display:flex;align-items:center;justify-content:center;';

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.props.onToggle?.();
    });

    root.appendChild(btn);
    return root;
  }

  override onRenderHTML(_rootElement: HTMLElement): void {
    // Handled by onAdd
  }
}
