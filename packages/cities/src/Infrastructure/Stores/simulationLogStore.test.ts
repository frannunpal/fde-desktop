import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { act } from '@testing-library/react';
import {
  useSimulationLogStore,
  MAX_LOG_EVENTS,
  LOG_PERSIST_DEBOUNCE_MS,
} from './simulationLogStore';
import { createEvent, type SimulationEvent } from '../../Domain/Events/SimulationEvent';

function makeEvent(overrides: Partial<SimulationEvent> = {}): SimulationEvent {
  return {
    ...createEvent(
      'citizen.move',
      12,
      'citizen.spawn',
      { citizenName: 'Ana' },
      { citizenId: 'c1' },
    ),
    ...overrides,
  };
}

beforeEach(() => {
  useSimulationLogStore.getState().clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('simulationLogStore', () => {
  it('emits and appends events', () => {
    const evt = makeEvent();
    useSimulationLogStore.getState().emitEvent(evt);
    expect(useSimulationLogStore.getState().events).toHaveLength(1);
    expect(useSimulationLogStore.getState().events[0].id).toBe(evt.id);
  });

  it('emitBatch appends many events in one update', () => {
    useSimulationLogStore
      .getState()
      .emitBatch([makeEvent({ id: 'b1' }), makeEvent({ id: 'b2' }), makeEvent({ id: 'b3' })]);
    const events = useSimulationLogStore.getState().events;
    expect(events).toHaveLength(3);
    expect(events.map(e => e.id)).toEqual(['b1', 'b2', 'b3']);
  });

  it('emitBatch ignores empty arrays', () => {
    useSimulationLogStore.getState().emitEvent(makeEvent({ id: 'e1' }));
    useSimulationLogStore.getState().emitBatch([]);
    expect(useSimulationLogStore.getState().events).toHaveLength(1);
  });

  it('emitBatch notifies subscribers for each event', () => {
    const seen: SimulationEvent[] = [];
    const unsub = useSimulationLogStore.getState().subscribe(e => seen.push(e));
    useSimulationLogStore.getState().emitBatch([makeEvent({ id: 'b1' }), makeEvent({ id: 'b2' })]);
    expect(seen).toHaveLength(2);
    unsub();
  });

  it('emitBatch respects the circular buffer limit', () => {
    const batch = Array.from({ length: 10 }, (_, i) => makeEvent({ id: `b${i}` }));
    useSimulationLogStore
      .getState()
      .setEvents(Array.from({ length: MAX_LOG_EVENTS - 5 }, () => makeEvent()));
    useSimulationLogStore.getState().emitBatch(batch);
    expect(useSimulationLogStore.getState().events).toHaveLength(MAX_LOG_EVENTS);
    // Newest events survive the trim
    expect(useSimulationLogStore.getState().events.at(-1)?.id).toBe('b9');
  });

  it('notifies subscribers on emit', () => {
    const seen: SimulationEvent[] = [];
    const unsub = useSimulationLogStore.getState().subscribe(e => seen.push(e));
    const evt = makeEvent();
    useSimulationLogStore.getState().emitEvent(evt);
    expect(seen).toHaveLength(1);
    expect(seen[0].id).toBe(evt.id);
    unsub();
    useSimulationLogStore.getState().emitEvent(makeEvent());
    expect(seen).toHaveLength(1);
  });

  it('keeps only the newest MAX_LOG_EVENTS (circular buffer)', () => {
    // Fill the buffer in one write (setEvents), then emit a few more —
    // each emitEvent persists to localStorage, so 10k+ emits would time out.
    useSimulationLogStore
      .getState()
      .setEvents(Array.from({ length: MAX_LOG_EVENTS }, () => makeEvent()));
    expect(useSimulationLogStore.getState().events).toHaveLength(MAX_LOG_EVENTS);
    for (let i = 0; i < 100; i++) {
      useSimulationLogStore.getState().emitEvent(makeEvent());
    }
    const events = useSimulationLogStore.getState().events;
    expect(events.length).toBe(MAX_LOG_EVENTS);
  });

  it('clears the log', () => {
    useSimulationLogStore.getState().emitEvent(makeEvent());
    useSimulationLogStore.getState().clear();
    expect(useSimulationLogStore.getState().events).toEqual([]);
  });

  it('filters by type via eventsOfType', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(createEvent('citizen.move', 12, 'citizen.spawn', {}, { citizenId: 'c1' }));
    useSimulationLogStore
      .getState()
      .emitEvent(createEvent('economy.salary', 18, 'economy.salaryPaid', {}, { citizenId: 'c1' }));
    const moves = useSimulationLogStore.getState().eventsOfType('citizen.move');
    expect(moves).toHaveLength(1);
    expect(moves[0].type).toBe('citizen.move');
  });

  it('setEvents replaces the buffer and trims to MAX_LOG_EVENTS', () => {
    const events = Array.from({ length: MAX_LOG_EVENTS + 5 }, () => makeEvent());
    useSimulationLogStore.getState().setEvents(events);
    expect(useSimulationLogStore.getState().events.length).toBe(MAX_LOG_EVENTS);
  });

  it('debounces persistence: buffer updates instantly, storage write waits', () => {
    vi.useFakeTimers();
    const spy = vi.spyOn(localStorage, 'setItem');

    useSimulationLogStore.getState().emitBatch([makeEvent({ id: 'deb-1' })]);
    // In-memory state is available immediately…
    expect(useSimulationLogStore.getState().events).toHaveLength(1);
    // …but the debounced storage write has NOT happened yet.
    const immediateWrites = spy.mock.calls.filter(call =>
      String(call[0]).includes('simulationLog'),
    );
    expect(immediateWrites).toHaveLength(0);

    // Multiple rapid emits coalesce into ONE write after the debounce window.
    useSimulationLogStore.getState().emitBatch([makeEvent({ id: 'deb-2' })]);
    useSimulationLogStore.getState().emitBatch([makeEvent({ id: 'deb-3' })]);
    act(() => {
      vi.advanceTimersByTime(LOG_PERSIST_DEBOUNCE_MS + 50);
    });
    const writes = spy.mock.calls.filter(call => String(call[0]).includes('simulationLog'));
    expect(writes).toHaveLength(1);
    const stored = JSON.parse(String(writes[0][1]));
    expect(stored.state.events.map(e => e.id)).toEqual(['deb-1', 'deb-2', 'deb-3']);
    spy.mockRestore();
  });

  it('flushPersist forces an immediate write (clear/restore are synchronous)', () => {
    vi.useFakeTimers();
    const spy = vi.spyOn(localStorage, 'setItem');

    useSimulationLogStore.getState().emitBatch([makeEvent({ id: 'flush-1' })]);
    useSimulationLogStore.getState().flushPersist();
    const writes = spy.mock.calls.filter(call => String(call[0]).includes('simulationLog'));
    expect(writes.length).toBeGreaterThanOrEqual(1);
    spy.mockRestore();
  });
});
