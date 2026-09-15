import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { CityLogApp } from './CityLogApp';
import { useSimulationLogStore } from '../../../Infrastructure/Stores/simulationLogStore';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { createEvent, type SimulationEvent } from '../../../Domain/Events/SimulationEvent';

// Mock the chat MessageItem so the test focuses on the app logic.
vi.mock('@fde-desktop/chat', () => ({
  MessageItem: ({ message }: { message: { content: string; senderName?: string } }) => (
    <div data-testid="chat-message">
      <span data-testid="msg-content">{message.content}</span>
      {message.senderName && <span data-testid="msg-sender">{message.senderName}</span>}
    </div>
  ),
  MessageList: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// framer-motion runs real exit animations in jsdom — mock the motion wrapper to
// render children synchronously so we can assert visible/filtered content.
vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  motion: {
    div: ({ children, ...rest }: { children: React.ReactNode }) => (
      <div data-testid="motion-div" {...rest}>
        {children}
      </div>
    ),
  },
}));

// jsdom viewports have zero height → the real virtualizer mounts nothing.
// Mock it to render the FULL range for small lists (app logic) and a limited
// visible slice for long lists (simulating a real viewport) so tests verify
// virtualization without mounting 2000 DOM rows. The real virtualizer
// behavior is covered by the library's own tests.
const scrollToIndexMock = vi.fn();
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => {
    // Simulate a viewport that shows ~30 rows + overscan for long lists.
    const visibleCount = count <= 100 ? count : 30;
    return {
      count,
      getVirtualItems: () =>
        Array.from({ length: visibleCount }, (_, i) => ({
          index: i,
          start: i * 64,
          size: 64,
          key: String(i),
          lane: 0,
        })),
      getTotalSize: () => count * 64,
      range: { startIndex: 0, endIndex: Math.max(0, visibleCount - 1) },
      measureElement: () => {},
      scrollToIndex: scrollToIndexMock,
      scrollBy: vi.fn(),
      getScrollElement: () => null,
    };
  },
}));

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

function makeEvent(overrides: Partial<SimulationEvent> = {}): SimulationEvent {
  return {
    ...createEvent(
      'citizen.move',
      10,
      'citizen.spawn',
      { citizenName: 'Ana' },
      { citizenId: 'c1' },
    ),
    ...overrides,
  };
}

beforeEach(() => {
  useSimulationLogStore.getState().clear();
  useCitiesStore.getState().reset();
});

describe('CityLogApp', () => {
  it('renders the title and sim time', () => {
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getByText(/title/)).toBeDefined();
  });

  it('shows events that already happened (simTime <= timeOfDay)', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e1', simTime: 8, messageKey: 'citizen.spawn' }));
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e2', simTime: 20, messageKey: 'citizen.spawn' }));
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // e1 (8 <= 12) visible; e2 (20 > 12) hidden
    const contents = screen.getAllByTestId('msg-content').map(el => el.textContent);
    expect(contents).toContain('citizen.spawn');
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
  });

  it('hides events outside the ±1h window when rewinding', () => {
    useSimulationLogStore.getState().emitEvent(makeEvent({ id: 'e1', simTime: 8 }));
    // Inside the [11,13] window at t=12
    useSimulationLogStore.getState().emitEvent(
      makeEvent({
        id: 'e2',
        simTime: 12.5,
        data: { citizenName: 'Ana', buildingName: 'COM-0002' },
      }),
    );
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // e1 fills from before (8 < 11), e2 is inside [11,13]
    expect(screen.getAllByTestId('chat-message')).toHaveLength(2);
    // Rewind to 9 → window is [8,10]: e1 (8) visible, e2 (12.5) hidden
    act(() => {
      useCitiesStore.setState({ timeOfDay: 9 });
    });
    const contents = screen.getAllByTestId('msg-content').map(el => el.textContent);
    expect(contents).toContain('citizen.spawn');
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
  });

  it('renders the sim time header as HH:MM (not raw float)', () => {
    useCitiesStore.setState({ timeOfDay: 11.99 });
    renderWithProviders(<CityLogApp />);
    // The i18n mock returns the key verbatim WITHOUT interpolation, so the
    // raw float must NOT leak into the header — that is the regression guard.
    const header = screen.getByTestId('sim-time-header').textContent ?? '';
    expect(header).not.toContain('11.99');
    expect(header).toContain('cityLog:simTime');
  });

  it('renders exit ghosts in chat mode (avatar + bubble, not plain text)', async () => {
    useSimulationLogStore.getState().emitEvent(makeEvent({ id: 'e1', simTime: 8 }));
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // Trigger a rewind so the entry becomes a ghost…
    act(() => {
      useCitiesStore.setState({ timeOfDay: 2 });
    });
    // …and the ghost should render in chat mode (has avatar + bubble).
    const ghost = await screen.findByTestId('exiting-message');
    expect(ghost.querySelector('[data-testid="msg-content"]')).not.toBeNull();
    expect(ghost.textContent).not.toContain(': ');
  });

  it('shows senderName from event data (citizenName)', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e1', simTime: 8, data: { citizenName: 'Ana García' } }));
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getByText('Ana García')).toBeDefined();
  });

  it('shows the event hour (HH:MM) on each row', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e1', simTime: 13.5, messageKey: 'citizen.spawn' }));
    useCitiesStore.setState({ timeOfDay: 14 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getByText('13:30')).toBeDefined();
  });

  it('uses the default messageKey when i18n translation is absent', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e1', simTime: 8, messageKey: 'cityLog:citizen.spawn' }));
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // The setup mock returns key with defaultNs prefix or defaultValue fallback
    expect(screen.getAllByTestId('msg-content').length).toBeGreaterThan(0);
  });

  it('renders the filter checkboxes', () => {
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getByText(/filter.citizens/)).toBeDefined();
    expect(screen.getByText(/filter.economy/)).toBeDefined();
  });

  it('interpolates the city name (seed) into spawn messages', async () => {
    // Unit-test the translator directly — the global i18n mock can't render
    // the real template, so verify the interpolation contract here.
    const { translateEventContent } =
      await vi.importActual<typeof import('./CityLogApp')>('./CityLogApp');
    const evt = makeEvent({ id: 'e1', simTime: 8, messageKey: 'citizen.spawn' });
    // cityName is passed through to the translator options
    const translator = (key: string, opts?: Record<string, unknown>) => {
      expect(key).toBe('citizen.spawn');
      expect(opts?.cityName).toBe('Valencia-Demo');
      return 'ok';
    };
    expect(translateEventContent(translator, evt, 'Valencia-Demo')).toBe('ok');
  });

  it('virtualizes long logs — does not mount every entry', () => {
    // Alternate messageKeys so consecutive events don't group into one entry
    const batch = [];
    for (let i = 0; i < 2500; i++) {
      const key = i % 2 === 0 ? 'citizen.spawn' : 'economy.salaryPaid';
      batch.push(
        makeEvent({
          id: `e${i}`,
          simTime: 5,
          messageKey: key,
          type: i % 2 === 0 ? 'citizen.move' : 'economy.salary',
        }),
      );
    }
    useSimulationLogStore.getState().emitBatch(batch);
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // 2500 events → the virtualizer only mounts the visible slice (~30),
    // NOT all 2500 (or even the 2000 cap)
    const mounted = screen.getAllByTestId('chat-message').length;
    expect(mounted).toBeGreaterThan(0);
    expect(mounted).toBeLessThan(100);
  });

  it('groups consecutive identical events into a single entry', () => {
    for (let i = 0; i < 3; i++) {
      useSimulationLogStore
        .getState()
        .emitEvent(makeEvent({ id: `s${i}`, simTime: 8, messageKey: 'citizen.spawn' }));
    }
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // 3 spawns → 1 grouped chat message
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
  });

  it('groups consecutive activity events (generic rule)', () => {
    for (let i = 0; i < 3; i++) {
      useSimulationLogStore.getState().emitEvent(
        makeEvent({
          id: `a${i}`,
          simTime: 9,
          type: 'citizen.activity',
          messageKey: 'activity.commuting',
        }),
      );
    }
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
  });

  it('groups consecutive economy events (generic rule)', () => {
    for (let i = 0; i < 2; i++) {
      useSimulationLogStore.getState().emitEvent(
        makeEvent({
          id: `s${i}`,
          simTime: 9,
          type: 'economy.sale',
          messageKey: 'economy.saleMade',
          data: { citizenName: 'Ana', shopId: 'SHOP-1', amount: 10 },
        }),
      );
    }
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
  });

  it('does not group events with different context', () => {
    useSimulationLogStore.getState().emitEvent(
      makeEvent({
        id: 'e1',
        simTime: 8,
        type: 'citizen.move',
        messageKey: 'citizen.arrived',
        data: { citizenName: 'Ana', buildingName: 'COM-0001' },
      }),
    );
    useSimulationLogStore.getState().emitEvent(
      makeEvent({
        id: 'e2',
        simTime: 8,
        type: 'citizen.move',
        messageKey: 'citizen.arrived',
        data: { citizenName: 'Bob', buildingName: 'COM-0002' },
      }),
    );
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getAllByTestId('chat-message')).toHaveLength(2);
  });

  it('seeks the shared clock when clicking the timeline', () => {
    for (let i = 0; i < 12; i++) {
      useSimulationLogStore
        .getState()
        .emitEvent(makeEvent({ id: `e${i}`, simTime: i, messageKey: 'citizen.spawn' }));
    }
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    const rail = screen.getByTestId('city-log-timeline');
    const rect = { top: 0, height: 240, bottom: 240, left: 0, right: 34, width: 34, x: 0, y: 0 };
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
    fireEvent.click(rail, { clientY: 120 }); // middle → 12h
    // The SHARED clock jumped (sync across apps)
    expect(useCitiesStore.getState().timeOfDay).toBeCloseTo(12, 0.5);
  });

  it('does not auto-scroll to bottom after a manual seek (no scroll fight)', () => {
    // The "fight": after clicking the timeline, a change of timeOfDay used to
    // trigger the follow-scroll (scrollToIndex end) — reverting the seek.
    // NOTE: alternate keys so events don't group (5 spawns consecutivos →
    // 1 entrada con simTime 0, y findIndex >= 2 daría -1).
    for (let i = 0; i < 5; i++) {
      const key = i % 2 === 0 ? 'citizen.spawn' : 'economy.salaryPaid';
      useSimulationLogStore
        .getState()
        .emitEvent(makeEvent({ id: `e${i}`, simTime: i, messageKey: key }));
    }
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);

    scrollToIndexMock.mockClear();

    // Click the rail at hour 2 → manual seek (jumpToTime + scrollToIndex start)
    const rail = screen.getByTestId('city-log-timeline');
    const rect = { top: 0, height: 240, bottom: 240, left: 0, right: 34, width: 34, x: 0, y: 0 };
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
    fireEvent.click(rail, { clientY: 20 }); // ≈2h → jumpToTime + seek to first entry ≥ 2
    expect(useCitiesStore.getState().timeOfDay).toBeCloseTo(2, 0.5);
    expect(scrollToIndexMock).toHaveBeenCalled();

    // After the manual seek (userSeekingRef=true), a timeOfDay change must
    // NOT trigger a follow-scroll to the bottom — the seek isn't fought.
    scrollToIndexMock.mockClear();
    act(() => {
      useCitiesStore.setState({ timeOfDay: 6 });
    });
    expect(scrollToIndexMock).not.toHaveBeenCalled();
  });

  it('filters out citizen events when citizens checkbox is unchecked', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e1', simTime: 8, type: 'citizen.move' }));
    useSimulationLogStore.getState().emitEvent(
      makeEvent({
        id: 'e2',
        simTime: 8,
        type: 'economy.salary',
        messageKey: 'economy.salaryPaid',
      }),
    );
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getAllByTestId('chat-message')).toHaveLength(2);

    // Uncheck "citizens" → only the economy event remains
    act(() => {
      const checkbox = screen.getAllByRole('checkbox')[0];
      checkbox.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
    expect(screen.getAllByTestId('chat-message')[0].textContent).toContain('economy.salaryPaid');
  });

  it('filters out economy events when economy checkbox is unchecked', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(makeEvent({ id: 'e1', simTime: 8, type: 'citizen.move' }));
    useSimulationLogStore
      .getState()
      .emitEvent(
        makeEvent({ id: 'e2', simTime: 8, type: 'economy.sale', messageKey: 'economy.saleMade' }),
      );
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    expect(screen.getAllByTestId('chat-message')).toHaveLength(2);

    act(() => {
      const checkbox = screen.getAllByRole('checkbox')[1];
      checkbox.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);
    expect(screen.getAllByTestId('chat-message')[0].textContent).toContain('citizen.spawn');
  });

  it('shows metrics events only when metrics checkbox is enabled', () => {
    useSimulationLogStore
      .getState()
      .emitEvent(
        makeEvent({ id: 'e1', simTime: 8, type: 'economy.metric', messageKey: 'economy.metrics' }),
      );
    useCitiesStore.setState({ timeOfDay: 12 });
    renderWithProviders(<CityLogApp />);
    // All 3 checkboxes enabled by default → metric visible
    expect(screen.getAllByTestId('chat-message')).toHaveLength(1);

    // Uncheck metrics → hidden (queryAllByTestId returns [] instead of throwing)
    act(() => {
      const checkbox = screen.getAllByRole('checkbox')[2];
      checkbox.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(screen.queryAllByTestId('chat-message')).toHaveLength(0);
  });
});
