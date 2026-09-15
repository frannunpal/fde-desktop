/**
 * CityLogApp — Live simulation event log for fde-desktop
 *
 * Shows SimulationEvents as a chat-like feed with:
 *   - events with simTime <= current timeOfDay visible (rewind hides future)
 *   - checkboxes filter by category (citizens / economy / metrics)
 *   - a TimelineRail on the RIGHT acts as the scrollbar (real one hidden);
 *     clicking an hour seeks the log AND the shared clock (jumpToTime)
 *   - consecutive identical events (same messageKey + context) are grouped:
 *     "514 people appeared in the city of X" with a HoverCard listing names
 *   - rows show the actor (avatar+name) and the event HOUR; the bubble only
 *     describes the action ("Spent 30 credits at X") — the avatar says who.
 *
 * Performance:
 *   - @tanstack/react-virtual virtualizes the rows (cap 2000); only visible
 *     rows mount, overscan rows render a shimmer skeleton
 *   - LogRow is memoized; entry objects cached by id so unchanged rows skip
 *     React entirely on clock ticks
 *   - auto-scroll follows new entries UNLESS the user is seeking (timeline
 *     click) — a flag pauses it so the seek isn't fought by the follow-scroll
 */

import { type FC, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Group,
  HoverCard,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Checkbox,
} from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { ChatMessage, MessageSender } from '@fde-desktop/chat';
import { useSimulationLogStore } from '../../../Infrastructure/Stores/simulationLogStore';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import type { SimulationEvent } from '../../../Domain/Events/SimulationEvent';
import { formatHour } from '../../Components/Shared/TimeControlsPanel';
import classes from './CityLogApp.module.css';
import { TimelineRail } from './TimelineRail';

/** Cap of rendered messages for performance (virtualized, so generous) */
const MAX_RENDERED = 2000;

/** Max height of the group HoverCard names list (scrolls beyond this) */
const GROUP_POPOVER_MAX_HEIGHT = 220;

/** Estimated row height for the virtualizer before measurement (avatar 28px +
 *  name 16px + hour 16px + bubble ~28px + gaps ≈ 88px). Was 64 — too tight,
 *  causing text overlap when measureElement lags behind the virtualizer's
 *  translateY positioning. */
const ROW_ESTIMATED_HEIGHT = 88;

/** How long blur-out ghost rows linger after a rewind */
const EXIT_BLUR_MS = 350;

/**
 * Event types grouped by category for the filter checkboxes
 */
const CATEGORY_TYPES: Record<string, SimulationEvent['type'][]> = {
  citizens: ['citizen.move', 'citizen.activity'],
  economy: ['economy.salary', 'economy.sale', 'economy.rent'],
  metrics: ['economy.metric'],
};

export type CityLogFilterKey = keyof typeof CATEGORY_TYPES;

/** Log entry: an individual message or a group of similar events */
export interface LogEntry {
  id: string;
  simTime: number;
  kind: 'message' | 'group';
  message: ChatMessage;
  /** For groups: display name of the first member */
  senderName?: string;
  /** For groups: names of all members (for the hover list) */
  memberNames: string[];
}

function eventToMessage(event: SimulationEvent, content: string): ChatMessage {
  return {
    id: event.id,
    content,
    sender: 'system' as MessageSender,
    senderName: event.data.citizenName
      ? String(event.data.citizenName)
      : event.data.shopId
        ? String(event.data.shopId)
        : undefined,
    timestamp: new Date(event.timestamp),
    avatarIcon: '🏙️',
    avatarColor: '#3b82f6',
  };
}

/**
 * Translate an event's messageKey with its data plus the city name (seed).
 * Exported so the i18n interpolation ({{cityName}}) is unit-testable without
 * mounting the whole app.
 */
export function translateEventContent(
  t: (key: string, options?: Record<string, unknown>) => string,
  event: SimulationEvent,
  seed: string,
): string {
  return t(event.messageKey, { ...event.data, cityName: seed, defaultValue: event.messageKey });
}

/** Grouping identity: same messageKey + same context (building/shop) */
function groupKeyOf(event: SimulationEvent): string {
  const ctx = String(event.data.buildingName ?? event.data.shopId ?? '');
  return `${event.messageKey}|${ctx}`;
}

/** Display name of an event's actor (citizen or shop) */
function actorNameOf(event: SimulationEvent): string {
  return String(event.data.citizenName ?? event.data.shopId ?? '');
}

/** Render a compact "ghost" row that blurs out after a rewind (kept out of
 *  the real rows so tests can count `chat-message` reliably). Rendered in
 *  CHAT MODE (avatar + sender + hour + bubble) — previously a plain Text
 *  line that looked like unstyled text soup. */
const ExitGhost: FC<{ entry: LogEntry }> = ({ entry }) => {
  const displayName = entry.senderName ?? entry.message.senderName;
  return (
    <motion.div
      data-testid="exiting-message"
      exit={{ opacity: 0, filter: 'blur(8px)' }}
      transition={{ duration: 0.3 }}
      style={{ opacity: 0.45 }}
    >
      <Group gap="xs" wrap="nowrap" align="flex-start" className={classes.message}>
        <Avatar
          size="sm"
          radius="xl"
          className={classes.avatar}
          style={{ backgroundColor: '#3b82f6' }}
        >
          {(displayName ?? '?')[0]?.toUpperCase()}
        </Avatar>
        <div className={classes.content}>
          <Group className={classes.senderLine} gap={4}>
            <Text size="xs" c="dimmed">
              {displayName}
            </Text>
            <Text size="xs" c="dimmed">
              {formatHour(entry.simTime)}
            </Text>
          </Group>
          <Paper shadow="xs" radius="lg" p="xs" className={classes.bubble}>
            <Text size="sm" data-testid="msg-content" className={classes.text}>
              {entry.message.content}
            </Text>
          </Paper>
        </div>
      </Group>
    </motion.div>
  );
};

/**
 * Group row: "N people appeared in the city of X" with a HoverCard listing the
 * member names. HoverCard (not Tooltip) is used because it supports arbitrary
 * content — including the copy action button.
 */
export const GroupRow: FC<{ entry: LogEntry; copyLabel: string }> = ({ entry, copyLabel }) => {
  const handleCopy = useCallback(() => {
    const text = entry.memberNames.join('\n');
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // clipboard unavailable (non-secure context / jsdom) — ignore
    }
  }, [entry.memberNames]);

  return (
    <Group gap="xs" wrap="nowrap" align="flex-start">
      <Avatar size="sm" radius="xl" style={{ backgroundColor: '#3b82f6' }}>
        🏙️
      </Avatar>
      <div style={{ minWidth: 0, flex: 1 }}>
        <Group justify="space-between" gap={4}>
          <Text size="xs" c="dimmed">
            {entry.senderName}
          </Text>
          <Text size="xs" c="dimmed" data-testid="log-hour">
            {formatHour(entry.simTime)}
          </Text>
        </Group>
        <Paper shadow="xs" radius="lg" p="xs" style={{ width: 'fit-content' }}>
          <HoverCard width={320} shadow="md" withinPortal openDelay={250}>
            <HoverCard.Target>
              <Text size="sm" data-testid="msg-content" style={{ cursor: 'help' }}>
                {entry.message.content}
              </Text>
            </HoverCard.Target>
            <HoverCard.Dropdown>
              <Text size="xs" fw={600} mb={4}>
                {entry.message.content}
              </Text>
              <ScrollArea.Autosize mah={GROUP_POPOVER_MAX_HEIGHT} style={{ width: '100%' }}>
                <Stack gap={2}>
                  {entry.memberNames.map(name => (
                    <Text key={name} size="xs" c="dimmed">
                      {name}
                    </Text>
                  ))}
                </Stack>
              </ScrollArea.Autosize>
              <Group justify="flex-end" mt={6}>
                <Button size="compact-xs" variant="subtle" onClick={handleCopy}>
                  {copyLabel}
                </Button>
              </Group>
            </HoverCard.Dropdown>
          </HoverCard>
        </Paper>
      </div>
    </Group>
  );
};

/**
 * Memoized custom row: avatar (actor initial) + senderName + event HOUR +
 * bubble with the ACTION only (the avatar says who). No MessageItem — the
 * hour is part of the row (captura 3 de Fran).
 */
const LogRow = memo(function LogRow({ entry, copyLabel }: { entry: LogEntry; copyLabel: string }) {
  const isGroup = entry.kind === 'group' && entry.memberNames.length > 1;
  // Single messages carry the actor on the ChatMessage; groups on the entry.
  const displayName = entry.senderName ?? entry.message.senderName;
  return (
    <motion.div
      data-message-id={entry.id}
      exit={{ opacity: 0, filter: 'blur(8px)' }}
      transition={{ duration: 0.3 }}
    >
      <div data-testid="chat-message">
        {isGroup ? (
          <GroupRow entry={entry} copyLabel={copyLabel} />
        ) : (
          <Group gap="xs" wrap="nowrap" align="flex-start" className={classes.message}>
            <Avatar
              size="sm"
              radius="xl"
              className={classes.avatar}
              style={{ backgroundColor: '#3b82f6' }}
            >
              {(displayName ?? '?')[0]?.toUpperCase()}
            </Avatar>
            <div className={classes.content}>
              <Group className={classes.senderLine} gap={4}>
                <Text size="xs" c="dimmed" data-testid="msg-sender">
                  {displayName}
                </Text>
                <Text size="xs" c="dimmed" data-testid="log-hour">
                  {formatHour(entry.simTime)}
                </Text>
              </Group>
              <Paper shadow="xs" radius="lg" p="xs" className={classes.bubble}>
                <Text size="sm" data-testid="msg-content" className={classes.text}>
                  {entry.message.content}
                </Text>
              </Paper>
            </div>
          </Group>
        )}
      </div>
    </motion.div>
  );
});
LogRow.displayName = 'LogRow';

/**
 * Skeleton shimmer for rows outside the visible range (overscan): classic
 * avatar + bubble placeholder with a left-to-right fill animation.
 */
const SkeletonRow = memo(function SkeletonRow() {
  const sweep = {
    background:
      'linear-gradient(90deg, transparent 0%, var(--mantine-color-blue-6, #1971c2) 50%, transparent 100%)',
    height: '100%',
    width: '100%',
  } as const;
  return (
    <Group gap="xs" wrap="nowrap" align="flex-start" p={6} data-testid="log-skeleton">
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: '50%',
          overflow: 'hidden',
          flexShrink: 0,
          background: 'var(--mantine-color-dark-4, #2e2e2e)',
        }}
      >
        <motion.div
          animate={{ x: ['-100%', '100%'] }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          style={sweep}
        />
      </div>
      <div
        style={{
          flex: 1,
          maxWidth: 220,
          height: 26,
          borderRadius: 13,
          overflow: 'hidden',
          background: 'var(--mantine-color-dark-4, #2e2e2e)',
        }}
      >
        <motion.div
          animate={{ x: ['-100%', '100%'] }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          style={sweep}
        />
      </div>
    </Group>
  );
});
SkeletonRow.displayName = 'SkeletonRow';

export const CityLogApp: FC = () => {
  const { t } = useTranslation('cityLog');
  const events = useSimulationLogStore(s => s.events);
  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  const seed = useCitiesStore(s => s.seed);

  // Filter state — all categories enabled by default
  const [enabledFilters, setEnabledFilters] = useState<Record<CityLogFilterKey, boolean>>({
    citizens: true,
    economy: true,
    metrics: true,
  });

  const toggleFilter = (key: CityLogFilterKey) => {
    setEnabledFilters(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Bloque 2 — IndexedDB activity fallback: after a reload the in-memory
  // buffer starts empty but the city's activity is persisted in IndexedDB
  // (v2). Page the ±1h window around the current sim time so the log renders
  // history immediately. Guarded to `events.length === 0` so a live stream
  // never fights the database (the in-memory buffer wins while running).
  const loadedActivityRef = useRef<string | null>(null);
  useEffect(() => {
    if (events.length > 0) {
      // Live stream present — the in-memory buffer is authoritative.
      loadedActivityRef.current = null;
      return;
    }
    if (!seed) return;
    const key = `${seed}@${Math.floor(timeOfDay * 10) / 10}`;
    if (loadedActivityRef.current === key) return;
    loadedActivityRef.current = key;
    void useSimulationLogStore
      .getState()
      .queryActivity(seed, timeOfDay, 1)
      .then(fromDb => {
        if (fromDb.length === 0) return;
        const existingIds = new Set(useSimulationLogStore.getState().events.map(e => e.id));
        const fresh = fromDb.filter(e => !existingIds.has(e.id));
        if (fresh.length > 0) {
          useSimulationLogStore
            .getState()
            .setEvents([...useSimulationLogStore.getState().events, ...fresh]);
        }
      });
  }, [events.length, seed, timeOfDay]);

  // Filter groups — show events inside a ±1h window centred on the current
  // sim time so the timeline view is always filled (not just "up to now"),
  // then apply the category filters.
  const visibleEvents = useMemo(() => {
    const allowedTypes = new Set<SimulationEvent['type']>();
    for (const [key, types] of Object.entries(CATEGORY_TYPES)) {
      if (enabledFilters[key as CityLogFilterKey]) {
        for (const type of types) allowedTypes.add(type);
      }
    }
    const filtered = events.filter(e => allowedTypes.has(e.type));
    const WINDOW_HOURS = 1;
    const lo = timeOfDay - WINDOW_HOURS;
    const hi = timeOfDay + WINDOW_HOURS;
    // Events inside the window…
    const inWindow = filtered.filter(e => e.simTime >= lo && e.simTime <= hi);
    // …plus the most recent previous events as fill so short windows still
    // render content immediately after a seek.
    const before = filtered.filter(e => e.simTime < lo);
    const fill = before.slice(-(MAX_RENDERED - inWindow.length));
    return [...fill, ...inWindow].slice(-MAX_RENDERED);
  }, [events, timeOfDay, enabledFilters]);

  // Cache entries by id so rows stay referentially stable across ticks.
  // useState lazy-init = stable mutable cache that is legal to read during render.
  const [entryCache] = useState(() => new Map<string, LogEntry>());

  const entries = useMemo(() => {
    // 1) Group CONSECUTIVE events with the same messageKey + context.
    //    Generic rule — ANY event type groups (activity/economy/spawn/arrived).
    interface EventGroup {
      events: SimulationEvent[];
      groupKey: string;
    }
    const groups: EventGroup[] = [];
    for (const e of visibleEvents) {
      const gk = groupKeyOf(e);
      const last = groups[groups.length - 1];
      if (last && last.groupKey === gk) {
        last.events.push(e);
      } else {
        groups.push({ events: [e], groupKey: gk });
      }
    }

    // 2) Convert each group to a LogEntry (cached by id).
    const cache = entryCache;
    const out: LogEntry[] = [];
    for (const g of groups) {
      const first = g.events[0];
      const content = translateEventContent(t, first, seed);
      if (g.events.length === 1) {
        const id = first.id;
        let entry = cache.get(id);
        if (!entry || entry.message.content !== content) {
          entry = {
            id,
            simTime: first.simTime,
            kind: 'message',
            message: eventToMessage(first, content),
            memberNames: [],
          };
          cache.set(id, entry);
        }
        out.push(entry);
      } else {
        // Try `${messageKey}Group`; fall back to the individual content.
        const groupKey = `${first.messageKey}Group`;
        const groupContent = t(groupKey, {
          count: g.events.length,
          cityName: seed,
          buildingName: first.data.buildingName,
          shopId: first.data.shopId,
          defaultValue: content,
        });
        const id = `group-${first.id}`;
        let entry = cache.get(id);
        if (!entry || entry.message.content !== groupContent) {
          entry = {
            id,
            simTime: first.simTime,
            kind: 'group',
            message: eventToMessage(first, groupContent),
            senderName: actorNameOf(first),
            memberNames: g.events.map(actorNameOf),
          };
          cache.set(id, entry);
        }
        out.push(entry);
      }
    }

    // Bound the cache — events age out of the circular store buffer.
    if (cache.size > MAX_RENDERED + 100) {
      const keep = new Set(out.map(e => e.id));
      for (const id of Array.from(cache.keys())) {
        if (!keep.has(id)) cache.delete(id);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- entryCache is a stable useState Map; never recreated
  }, [visibleEvents, t, seed]);

  // ------------------------------------------------------------------
  // Virtualization — the real scrollbar is hidden; TimelineRail is the
  // scroll control. Virtualizer drives which rows mount.
  // ------------------------------------------------------------------
  const viewportRef = useRef<HTMLDivElement>(null);

  // @tanstack/react-virtual is not recognized by react-hooks/incompatible-library
  // (false positive) — the hook is real and used per the library's docs.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => ROW_ESTIMATED_HEIGHT,
    overscan: 8,
  });

  // Follow new entries to the bottom UNLESS the user is seeking.
  const userSeekingRef = useRef(false);
  const seekCountRef = useRef(0);
  const lastCountRef = useRef(0);

  useEffect(() => {
    if (entries.length === 0) {
      lastCountRef.current = 0;
      return;
    }
    const grew = entries.length > lastCountRef.current;
    lastCountRef.current = entries.length;
    if (!grew) return; // rewind → keep the user's position
    if (userSeekingRef.current) {
      // Paused during a manual seek; resume once we're past the seek point.
      if (entries.length > seekCountRef.current) {
        userSeekingRef.current = false;
        virtualizer.scrollToIndex(entries.length - 1, { align: 'end' });
      }
      return;
    }
    virtualizer.scrollToIndex(entries.length - 1, { align: 'end' });
  }, [entries.length, virtualizer]);

  // Rewind ghost rows: when the visible set shrinks (user seeks back), keep a
  // compact ghost of the dropped rows that blurs out (blur only in visible
  // range, per Fran).
  const prevEntriesRef = useRef<LogEntry[]>([]);
  const [exitingEntries, setExitingEntries] = useState<LogEntry[]>([]);

  useEffect(() => {
    const prev = prevEntriesRef.current;
    const visibleIds = new Set(entries.map(e => e.id));
    const removed = prev.filter(e => !visibleIds.has(e.id));
    prevEntriesRef.current = entries;
    if (removed.length > 0) {
      setExitingEntries(removed);
      const timer = setTimeout(() => setExitingEntries([]), EXIT_BLUR_MS + 100);
      return () => clearTimeout(timer);
    }
  }, [entries]);

  // Track the hour currently visible in the viewport → rail thumb.
  const [viewportHour, setViewportHour] = useState<number | null>(null);
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handler = () => {
      if (el.scrollHeight > el.clientHeight) {
        const p = el.scrollTop / (el.scrollHeight - el.clientHeight);
        setViewportHour(Math.min(24, p * 24));
      } else {
        setViewportHour(null);
      }
    };
    el.addEventListener('scroll', handler);
    return () => el.removeEventListener('scroll', handler);
  }, []);

  // Seek the log to the FIRST entry at/after the given hour AND move the
  // SHARED simulation clock (seekToTime resets the store baseline + realtime
  // off so every app — map, city-log, future apps — stays in sync).
  const seekToTime = useCitiesStore(s => s.seekToTime);
  const seekToHour = useCallback(
    (hour: number) => {
      seekToTime(hour);
      userSeekingRef.current = true;
      seekCountRef.current = entries.length;
      const idx = entries.findIndex(en => en.simTime >= hour);
      if (idx >= 0) {
        virtualizer.scrollToIndex(idx, { align: 'start' });
      }
    },
    [entries, virtualizer, seekToTime],
  );

  const handleRailScroll = useCallback(
    (deltaY: number) => {
      virtualizer.scrollBy(deltaY);
    },
    [virtualizer],
  );

  const copyLabel = t('copy');

  const virtualItems = virtualizer.getVirtualItems();
  const range = virtualizer.range;

  return (
    <Box
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--mantine-color-body)',
      }}
    >
      <Group p="xs" gap="xs">
        <Text size="xs" c="dimmed">
          {t('title')}
        </Text>
        <Text size="xs" c="dimmed" data-testid="sim-time-header">
          · {t('simTime', { time: formatHour(timeOfDay) })}
        </Text>
      </Group>

      <Box display="flex" style={{ flex: 1, minHeight: 0 }}>
        <ScrollArea
          style={{ flex: 1 }}
          viewportRef={viewportRef}
          scrollbars={false}
          data-testid="city-log-scroll"
        >
          <Box style={{ position: 'relative', height: virtualizer.getTotalSize(), width: '100%' }}>
            {virtualItems.map(virtualItem => {
              const entry = entries[virtualItem.index];
              if (!entry) return null;
              const inRange = range
                ? virtualItem.index >= range.startIndex && virtualItem.index <= range.endIndex
                : true;
              return (
                <div
                  key={entry.id}
                  data-index={virtualItem.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  {inRange ? <LogRow entry={entry} copyLabel={copyLabel} /> : <SkeletonRow />}
                </div>
              );
            })}
          </Box>
          {/* ExitGhosts: positioned at the BOTTOM of the viewport (not inside the
              virtualized container) so they don't float mid-log overlapping real rows.
              The viewport is the ScrollArea's inner div — we use a fixed-height
              overlay at the bottom. */}
          {exitingEntries.length > 0 && (
            <div
              style={{
                position: 'sticky',
                bottom: 0,
                left: 0,
                right: 0,
                pointerEvents: 'none',
                zIndex: 1,
              }}
            >
              <AnimatePresence>
                {exitingEntries.map(e => (
                  <ExitGhost key={e.id} entry={e} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
        <TimelineRail
          timeOfDay={timeOfDay}
          viewportHour={viewportHour}
          onSeek={seekToHour}
          onScrollBy={handleRailScroll}
        />
      </Box>

      <Group p="xs" gap="md">
        <Checkbox
          size="xs"
          label={t('filter.citizens')}
          checked={enabledFilters.citizens}
          onChange={() => toggleFilter('citizens')}
        />
        <Checkbox
          size="xs"
          label={t('filter.economy')}
          checked={enabledFilters.economy}
          onChange={() => toggleFilter('economy')}
        />
        <Checkbox
          size="xs"
          label={t('filter.metrics')}
          checked={enabledFilters.metrics}
          onChange={() => toggleFilter('metrics')}
        />
      </Group>
    </Box>
  );
};
