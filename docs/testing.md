# Testing and You

Tests are important. Yeah, I know nobody likes writing them, but this project has them and they work well. Here's how to test without losing your mind.

## Tools We Use

| Tool                      | What it's for                                     |
| ------------------------- | ------------------------------------------------- |
| **Vitest**                | Test runner (like Jest but faster)                |
| **React Testing Library** | Testing React components                          |
| **Jest DOM**              | Additional matchers (`toBeInTheDocument()`, etc.) |
| **jsdom**                 | Browser simulation for tests                      |

## Test Commands

```bash
# Run tests in watch mode
npm run test

# Run tests once (for CI)
npm run test:run

# Run tests with coverage
npm run test:coverage
```

## Test File Structure

Tests live next to the code they test:

```
src/
├── Presentation/
│   └── Hooks/
│       ├── useOpenApp.ts          # Code
│       └── useOpenApp.test.ts     # Test
├── Shared/
│   └── Constants/
│       ├── apps.ts
│       └── apps.test.ts
└── ...
```

## Types of Tests

### 1. Hook Tests

Hooks are tested with a combination of `vitest` and store mocks.

```typescript
// src/Presentation/Hooks/useClock.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useClock } from './useClock';

describe('useClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('returns formatted time', () => {
    const { result } = renderHook(() => useClock());

    // Mock Date
    vi.setSystemTime(new Date('2024-01-01T14:35:00'));

    expect(result.current).toBe('14:35');
  });
});
```

### 2. Component Tests

React components are tested with React Testing Library.

```tsx
// src/Presentation/Components/Apps/CalendarApp/CalendarApp.test.tsx
import { render, screen } from '@testing-library/react';
import { CalendarApp } from './CalendarApp';

describe('CalendarApp', () => {
  it('renders the calendar title', () => {
    render(<CalendarApp />);
    expect(screen.getByText(/calendar/i)).toBeInTheDocument();
  });
});
```

```tsx
// src/Presentation/Components/Taskbar/Taskbar.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Taskbar } from './Taskbar';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';

const wrapper = renderWithMantine();

describe('Taskbar', () => {
  beforeEach(() => {
    resetDesktopStore();
  });

  it('opens launcher when clicking the launcher button', () => {
    render(<Taskbar />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Launcher' }));
    expect(screen.getByTestId('launcher-panel')).toBeInTheDocument();
  });

  it('closes the launcher when clicking outside', () => {
    render(<Taskbar />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Launcher' }));
    fireEvent.click(document.body);
    expect(screen.queryByTestId('launcher-panel')).not.toBeInTheDocument();
  });
});
```

### 3. App Component Tests (with WindowContentProps)

Since apps receive `WindowContentProps`, you need to mock the `window` entity and `notifyReady` callback:

```tsx
// src/Presentation/Components/Apps/MyApp/MyApp.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { act } from '@testing-library/react';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';
import MyApp from './MyApp';

const wrapper = renderWithMantine();

describe('MyApp', () => {
  const mockNotifyReady = vi.fn((payload?: Record<string, unknown>) => {
    // Simulate how notifyReady merges data back into contentData
    if (payload && win.contentData) {
      win.contentData = { ...win.contentData, ...payload };
    }
  });

  let win: ReturnType<typeof createMockWindowEntity>;

  beforeEach(() => {
    vi.clearAllMocks();
    win = createMockWindowEntity({ contentData: { initialValue: 'test' } });
  });

  it('renders with initial contentData', () => {
    render(<MyApp window={win} notifyReady={mockNotifyReady} />, { wrapper });
    expect(screen.getByText(/test/i)).toBeInTheDocument();
  });

  it('calls notifyReady on mount', () => {
    render(<MyApp window={win} notifyReady={mockNotifyReady} />, { wrapper });
    expect(mockNotifyReady).toHaveBeenCalled();
  });

  it('opens picker via contentData callback', () => {
    render(<MyApp window={win} notifyReady={mockNotifyReady} />, { wrapper });

    // Simulate menu bar calling setPickerOpen from contentData
    act(() => {
      (win.contentData?.setPickerOpen as (() => void) | undefined)?.();
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
```

#### Testing useIsDirty Hook

When testing apps that use `useIsDirty`, mock the `AppTempMemory` store:

```tsx
import { useAppTempMemoryStore } from '@presentation/Store/AppTempMemory';

describe('MyApp with useIsDirty', () => {
  beforeEach(() => {
    useAppTempMemoryStore.setState({ snapshots: {} });
  });

  it('tracks dirty state changes', async () => {
    const { result } = renderHook(() =>
      useIsDirty({
        snapshotRef: { current: 'initial' },
        getCurrentState: () => 'changed',
      }),
    );

    expect(result.current.isDirty).toBe(true);
  });
});
```

#### Testing useCloseInterceptor

For components using `useCloseInterceptor`, test that the close is intercepted:

```tsx
import { useCloseInterceptor } from '@presentation/Hooks/useCloseInterceptor';
import { useCloseModalStore } from '@presentation/Store/closeModalStore';

describe('useCloseInterceptor', () => {
  it('opens modal when dirty', () => {
    const openModal = vi.fn();
    vi.spyOn(useCloseModalStore.getState(), 'openModal', 'get').mockReturnValue(openModal);

    const { rerender } = renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter: () => true,
        windowId: 'win-1',
      }),
    );

    // Trigger close interceptor
    const interceptor = getCloseInterceptor('win-1');
    expect(interceptor?.()).toBe(false); // Should block close
    expect(openModal).toHaveBeenCalled();
  });
});
```

#### Testing Menu Bar Builders

Menu bar builders are pure functions — test them directly without React:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { buildMyAppMenuBar } from './buildMyAppMenuBar';

describe('buildMyAppMenuBar', () => {
  it('exports a File menu', () => {
    const menuBar = buildMyAppMenuBar(vi.fn(), vi.fn(), vi.fn());
    expect(menuBar[0]).toMatchObject({ type: 'menu', label: 'File' });
  });

  it('calls onOpen when Open is clicked', () => {
    const onOpen = vi.fn();
    const menuBar = buildMyAppMenuBar(onOpen, vi.fn(), vi.fn());
    const items = menuBar[0].items;
    items.find(i => i.label === 'Open')?.onClick?.();
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('disables Save when isDirty is false', () => {
    const onSave = vi.fn();
    const menuBar = buildMyAppMenuBar(vi.fn(), onSave, vi.fn(), false);
    const items = menuBar[0].items;
    const saveItem = items.find(i => i.label === 'Save');
    expect(saveItem?.disabled).toBe(true);
  });
});
```

#### Real Examples

Check these files for real-world test patterns:

- `src/Presentation/Components/Apps/NotesApp/NotesApp.test.tsx` - Full app with notifyReady pattern
- `src/Presentation/Components/Apps/ImageViewerApp/ImageViewerApp.test.tsx` - App with file picker
- `src/Presentation/Components/Apps/SettingsApp/SettingsApp.test.tsx` - Multi-section settings app
- `src/Presentation/Components/Apps/NotesApp/buildNotesMenuBar.test.tsx` - Menu bar builder tests
- `src/Presentation/Components/Apps/SettingsApp/buildSettingsMenuBar.test.tsx` - Menu bar tests

### 4. Store Tests

The Zustand stores are tested directly. Remember to reset stores before each test.

```typescript
// src/Presentation/Store/desktopStore.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { desktopStore } from './desktopStore';
import { resetDesktopStore } from '../../Shared/Testing/Utils/resetDesktopStore';

describe('desktopStore', () => {
  beforeEach(() => {
    resetDesktopStore();
  });

  it('opens a window', () => {
    const state = desktopStore.getState();
    state.openWindow({
      title: 'Test',
      content: 'test',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });

    expect(desktopStore.getState().windows).toHaveLength(1);
  });
});
```

```typescript
// src/Presentation/Store/settingsStore.test.ts
import { describe, it, expect } from 'vitest';
import { useSettingsStore } from './settingsStore';

describe('settingsStore', () => {
  it('sets wallpaper', () => {
    const store = useSettingsStore.getState();
    store.setWallpaper('/path/to/wallpaper.jpg');
    expect(useSettingsStore.getState().wallpaper).toBe('/path/to/wallpaper.jpg');
  });

  it('toggles theme', () => {
    const store = useSettingsStore.getState();
    const initialMode = store.theme.mode;
    store.toggleTheme();
    expect(useSettingsStore.getState().theme.mode).not.toBe(initialMode);
  });
});
```

## Testing Utilities

The project has helpers in `src/Shared/Testing/`:

### resetDesktopStore.ts

Resets the store before each test. Essential for independent tests.

```typescript
import { resetDesktopStore } from '../../Shared/Testing/Utils/resetDesktopStore';

beforeEach(() => {
  resetDesktopStore();
});
```

### renderWithMantine.tsx

Wrapper that renders the component with the Mantine Provider.

```tsx
import { renderWithMantine } from '../../Shared/Testing/Utils/renderWithMantine';

renderWithMantine(<MyComponent />);
```

### makeWindow.ts / makeWindowEntity.ts

Helpers for creating windows in tests.

```typescript
import { makeWindowInput } from '../../Shared/Testing/Utils/makeWindowInput';

const windowInput = makeWindowInput({
  title: 'Test',
  content: 'test',
});

// Or with full entity:
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

const win = createMockWindowEntity({ contentData: { src: 'test.jpg' } });
```

### Mocks

In `src/Shared/Testing/__mocks__/` there are mocks for:

- **localStorage.mock.ts**: localStorage mock
- **react-rnd.mock.tsx**: react-rnd mock
- **framer-motion.mock.tsx**: framer-motion mock
- **jsdom-setup.ts**: jsdom setup

## AAA Pattern

This project follows the AAA (Arrange, Act, Assert) pattern in all tests:

```typescript
it('does something', () => {
  // Arrange: prepare state
  const store = getInitialState();

  // Act: perform action
  const result = store.openWindow({...});

  // Assert: verify result
  expect(result.windows).toHaveLength(1);
});
```

## Domain/Application Layer Tests

These have no external dependencies, so they're easier:

```typescript
// Domain test
import { describe, it, expect } from 'vitest';
import { createWindow } from '../../Domain/Entities/Window';

describe('Window', () => {
  it('creates a window with default values', () => {
    const window = createWindow({ title: 'Test', content: 'test' });

    expect(window.title).toBe('Test');
    expect(window.isOpen).toBe(true);
    expect(window.state).toBe('normal');
  });
});
```

## Practical Tips

### Don't test implementation, test behavior

```typescript
// Bad: testing how it does it
expect(container.querySelector('.button').classList.contains('active'));

// Good: testing what it does
expect(screen.getByRole('button')).toBeDisabled();
```

### Use screen instead of container

```typescript
// Old way (deprecated)
const { container } = render(<Component />);
container.querySelector('button');

// New way (better)
render(<Component />);
screen.getByRole('button');
```

### Mock what you can't control

If a component depends on something external (localStorage, window.resize, etc), mock it:

```typescript
import { vi } from 'vitest';

// localStorage mock
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });
```

## Coverage

Run `npm run test:coverage` to see what percentage of the code is tested. The goal is to keep it as high as possible, but prioritize tests for business logic.

## Next Step

You know how to test! Check the main [README](../README.md) or look at [architecture.md](./architecture.md) if you want to remember the overall vision of the project.
