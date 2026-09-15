/**
 * TimelineRail — timecode strip that acts as the city-log scrollbar
 *
 * Sits on the RIGHT side of the log (per Fran). Shows the 24h simulation day
 * with hour labels, a marker at the current simTime, and a "thumb" reflecting
 * the visible scroll position (the real scrollbar is hidden). Clicking a
 * position seeks the log + shared clock; wheel over the rail scrolls.
 */

import { type FC, useCallback } from 'react';

export interface TimelineRailProps {
  /** Current sim time 0–24 */
  timeOfDay: number;
  /** Hour currently visible in the log viewport (scroll position), if any */
  viewportHour?: number | null;
  /** Called with the target hour (0–24) when the user clicks the rail */
  onSeek: (hour: number) => void;
  /** Called with the wheel delta — the rail acts as the scroll control */
  onScrollBy?: (deltaY: number) => void;
}

const HOUR_LABELS = [0, 6, 12, 18, 24];

const clampHour = (hour: number): number => Math.max(0, Math.min(23.99, hour));

const formatMarkerTime = (hour: number): string => {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const TimelineRail: FC<TimelineRailProps> = ({
  timeOfDay,
  viewportHour,
  onSeek,
  onScrollBy,
}) => {
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.height <= 0) return; // jsdom / not laid out yet
      const hour = ((e.clientY - rect.top) / rect.height) * 24;
      onSeek(clampHour(hour));
    },
    [onSeek],
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!onScrollBy) return;
      e.preventDefault();
      onScrollBy(e.deltaY);
    },
    [onScrollBy],
  );

  const markerTop = `${(clampHour(timeOfDay) / 24) * 100}%`;
  const thumbTop = viewportHour != null ? `${(clampHour(viewportHour) / 24) * 100}%` : undefined;

  return (
    <div
      data-testid="city-log-timeline"
      onClick={handleClick}
      onWheel={handleWheel}
      style={{
        position: 'relative',
        width: 34,
        flexShrink: 0,
        borderLeft: '1px solid var(--mantine-color-default-border, rgba(0, 0, 0, 0.1))',
        cursor: 'pointer',
        userSelect: 'none',
      }}
      title="Jump to hour"
    >
      {/* thin track line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 4,
          width: 2,
          background: 'var(--mantine-color-default-border, rgba(0, 0, 0, 0.08))',
          borderRadius: 1,
        }}
      />
      {HOUR_LABELS.map(hour => (
        <div
          key={hour}
          data-testid={`timeline-hour-${hour}`}
          style={{
            position: 'absolute',
            top: `${(hour / 24) * 100}%`,
            transform: 'translateY(-50%)',
            right: 6,
            fontSize: 9,
            lineHeight: 1,
            color: 'var(--mantine-color-dimmed, #868e96)',
            pointerEvents: 'none',
          }}
        >
          {hour}h
        </div>
      ))}
      {/* thumb — reflects the visible scroll position (acts as the scrollbar) */}
      {thumbTop && (
        <div
          data-testid="timeline-thumb"
          style={{
            position: 'absolute',
            top: thumbTop,
            right: 0,
            left: 0,
            height: 14,
            transform: 'translateY(-50%)',
            background: 'var(--mantine-color-blue-6, #1971c2)',
            opacity: 0.18,
            borderRadius: 2,
            pointerEvents: 'none',
          }}
        />
      )}
      {/* current-time marker (clickable: re-seek to now) */}
      <div
        data-testid="timeline-marker"
        onClick={e => {
          e.stopPropagation();
          onSeek(timeOfDay);
        }}
        style={{
          position: 'absolute',
          top: markerTop,
          right: 0,
          left: 0,
          transform: 'translateY(-50%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingRight: 2,
        }}
      >
        <span
          style={{
            background: 'var(--mantine-color-blue-6, #1971c2)',
            color: '#fff',
            borderRadius: 3,
            fontSize: 9,
            padding: '1px 4px',
            lineHeight: 1.3,
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
          }}
        >
          {formatMarkerTime(timeOfDay)}
        </span>
      </div>
    </div>
  );
};
