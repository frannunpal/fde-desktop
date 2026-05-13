/**
 * PickSelectorOverlay — Visual feedback for element selection
 *
 * Renders when the Pick Selector mode is active. Highlights elements
 * under the cursor with a blue browser-inspector-style border
 * and captures clicks to generate CSS selectors.
 */
import { type FC, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePickSelectorStore, type PickSelectorResult } from '../../stores/pickSelectorStore';

function generateSelector(el: Element): string {
  // 1. Direct stable attributes on the element itself
  if (el instanceof HTMLElement) {
    const testId = el.getAttribute('data-testid');
    if (testId) return `[data-testid="${testId}"]`;

    const tourId = el.getAttribute('data-onboarding-tour-id');
    if (tourId) return `[data-onboarding-tour-id="${tourId}"]`;

    if (el.id) return `#${CSS.escape(el.id)}`;

    // Unique class (only 1 element in entire document with this class)
    for (const cls of Array.from(el.classList)) {
      if (document.querySelectorAll(`.${CSS.escape(cls)}`).length === 1) {
        return `.${CSS.escape(cls)}`;
      }
    }
  }

  // 2. Walk up to find a stable ancestor, build relative path from it
  const segments: string[] = [];
  let current: Element | null = el;
  let depth = 0;
  const MAX_DEPTH = 10;

  while (current && current !== document.body && depth < MAX_DEPTH) {
    let segment = current.tagName.toLowerCase();

    if (current instanceof HTMLElement) {
      const testId = current.getAttribute('data-testid');
      if (testId) {
        segment = `[data-testid="${testId}"]`;
        segments.unshift(segment);
        break; // Stable anchor found
      }

      const windowId = current.getAttribute('data-windowid');
      if (windowId) {
        segment = `[data-windowid="${windowId}"]`;
        segments.unshift(segment);
        break;
      }

      if (current.id) {
        segment = `#${CSS.escape(current.id)}`;
        segments.unshift(segment);
        break;
      }

      // Unique class as anchor
      for (const cls of Array.from(current.classList)) {
        if (cls && document.querySelectorAll(`.${CSS.escape(cls)}`).length === 1) {
          segment = `.${CSS.escape(cls)}`;
          segments.unshift(segment);
          break;
        }
      }
      if (segments.length > 0 && segments[0].startsWith('.')) break;
    }

    // Add sibling index for disambiguation
    const parent = current.parentElement;
    if (parent) {
      const sameTagSiblings = Array.from(parent.children).filter(
        s => s.tagName === current!.tagName,
      );
      if (sameTagSiblings.length > 1) {
        const idx = sameTagSiblings.indexOf(current as HTMLElement) + 1;
        segment += `:nth-child(${idx})`;
      }
    }

    segments.unshift(segment);
    current = current.parentElement;
    depth++;
  }

  return segments.join(' > ');
}

export const PickSelectorOverlay: FC<{ appId: string; pickMessage?: string }> = ({
  appId,
  pickMessage,
}) => {
  const hoveredRef = useRef<Element | null>(null);
  const lastPickRef = useRef<string | null>(null);
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});
  const rafRef = useRef<number>(0);
  const badgeRef = useRef<HTMLDivElement>(null);

  // Stable refs for store actions (updated with new API: setPick, donePick, cancelPick)
  const storeRef = useRef({
    setPick: usePickSelectorStore.getState().setPick,
    donePick: usePickSelectorStore.getState().donePick,
    cancelPick: usePickSelectorStore.getState().cancelPick,
  });
  // Keep refs in sync each render so clicks always use latest functions
  storeRef.current.setPick = usePickSelectorStore.getState().setPick;
  storeRef.current.donePick = usePickSelectorStore.getState().donePick;
  storeRef.current.cancelPick = usePickSelectorStore.getState().cancelPick;

  useEffect(() => {
    if (!appId) return;

    const onMouseMove = (e: MouseEvent) => {
      // Skip if mouse is over our badge
      if (badgeRef.current && badgeRef.current.contains(e.target as Node)) return;

      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        // Use elementsFromPoint and filter out our portal elements
        const els = document.elementsFromPoint(e.clientX, e.clientY);
        const realEl = els.find(
          el => !el.hasAttribute('data-pick-overlay') &&
                el !== badgeRef.current,
        );

        if (realEl && realEl !== hoveredRef.current) {
          hoveredRef.current = realEl;
          setHoveredEl(realEl);

          const rect = realEl.getBoundingClientRect();
          setTooltipStyle({
            position: 'fixed',
            top: Math.max(0, rect.top - 28),
            left: Math.max(4, rect.left),
            zIndex: 10001,
            background: '#228be6',
            color: '#fff',
            fontSize: 11,
            fontFamily: 'monospace',
            padding: '2px 8px',
            borderRadius: 3,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          });
        }
      });
    };

    const onClick = (e: MouseEvent) => {
      // Skip clicks on our badge
      if (badgeRef.current && badgeRef.current.contains(e.target as Node)) return;

      e.preventDefault();
      e.stopPropagation();

      const els = document.elementsFromPoint(e.clientX, e.clientY);
      const realEl = els.find(
        el => !el.hasAttribute('data-pick-overlay') &&
              el !== badgeRef.current,
      );
      if (!realEl) return;

      const selector = generateSelector(realEl);
      const result: PickSelectorResult = {
        selector,
        html: realEl instanceof HTMLElement ? realEl.outerHTML : realEl.tagName,
        tagName: realEl.tagName.toLowerCase(),
      };

      // Update store without closing picker mode
      storeRef.current.setPick(result);

      // Flash feedback on selected element
      if (realEl instanceof HTMLElement) {
        const prevOutline = realEl.style.outline;
        const prevOffset = realEl.style.outlineOffset;
        realEl.style.outline = '3px solid #12b886';
        realEl.style.outlineOffset = '1px';
        setTimeout(() => {
          realEl.style.outline = prevOutline;
          realEl.style.outlineOffset = prevOffset;
        }, 600);
      }
    };

    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.body.style.cursor = 'crosshair';

    return () => {
      document.removeEventListener('mousemove', onMouseMove, true);
      document.removeEventListener('click', onClick, true);
      document.body.style.cursor = '';
      cancelAnimationFrame(rafRef.current);
      hoveredRef.current = null;
      setHoveredEl(null);
    };
  }, [appId]);

  // Compute highlight style synchronously
  let highlightStyle: React.CSSProperties | undefined;
  let tagInfo: string | undefined;

  if (hoveredEl) {
    const rect = hoveredEl.getBoundingClientRect();
    const tagName = hoveredEl instanceof HTMLElement
      ? hoveredEl.tagName.toLowerCase() + (hoveredEl.id ? `#${hoveredEl.id}` : '')
      : hoveredEl.tagName.toLowerCase();
    let tagLabel = tagName;
    if (hoveredEl instanceof HTMLElement) {
      const cls = Array.from(hoveredEl.classList).filter(c => c.length > 0).join('.');
      if (cls) tagLabel += `.${cls}`;
    }
    tagInfo = tagLabel;

    highlightStyle = {
      position: 'fixed',
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      zIndex: 9999,
      pointerEvents: 'none',
      outline: '2px solid #228be6',
      outlineOffset: '-2px',
      backgroundColor: 'rgba(34,139,230,0.08)',
    };
  }

  return createPortal(
    <>
      {/* Blue outline around hovered element */}
      {hoveredEl && <div style={highlightStyle} data-pick-overlay="true" />}

      {/* Tag name tooltip above element */}
      {tagInfo && (
        <div style={tooltipStyle} data-pick-overlay="true">
          {tagInfo}
        </div>
      )}

      {/* Floating badge */}
      <div
        ref={badgeRef}
        data-pick-overlay="true"
        style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10000,
          background: 'var(--mantine-color-body, #1a1b1e)',
          border: '1px solid var(--mantine-color-default-border, #373a40)',
          borderRadius: 8,
          padding: '8px 16px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontFamily: 'var(--mantine-font-family, sans-serif)',
          color: 'var(--mantine-color-text, #c1c2c5)',
          fontSize: 14,
          pointerEvents: 'auto',
        }}
      >
        <span>{pickMessage || '🎯 Click elements to select them'}</span>
        <button
          onClick={() => {
            storeRef.current.donePick();
            hoveredRef.current = null;
            setHoveredEl(null);
          }}
          style={{
            background: 'var(--mantine-color-blue-filled, #228be6)',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            color: '#fff',
            fontSize: 12,
            padding: '4px 12px',
          }}
        >
          Done
        </button>
        <button
          onClick={() => {
            storeRef.current.cancelPick();
            hoveredRef.current = null;
            setHoveredEl(null);
          }}
          style={{
            background: 'var(--mantine-color-red-filled, #e03131)',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            color: '#fff',
            fontSize: 12,
            padding: '4px 12px',
          }}
        >
          Cancel
        </button>
      </div>
    </>,
    document.body,
  );
};
