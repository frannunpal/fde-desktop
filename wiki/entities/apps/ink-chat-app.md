---
title: Ink Chat App
created: 2026-06-17
updated: 2026-06-17
type: entity
tags: [ink, app, narrative, hexagonal, inkjs, chat]
sources:
  [
    packages/ink/src/index.ts,
    packages/ink/src/Integration/registerInkApp.ts,
    packages/ink/src/Integration/InkChatApp.tsx,
    packages/ink/src/Integration/InkChatAppMenuBar.tsx,
    packages/ink/src/Presentation/Components/InkChatApp/InkChatApp.tsx,
    packages/ink/src/Presentation/Stores/inkStoryStore.ts,
    packages/ink/src/Presentation/Hooks/useInkStory.ts,
    packages/ink/src/Domain/Entities/StoryState.ts,
    packages/ink/src/Application/Services/StoryEngineService.ts,
    packages/ink/src/Infrastructure/Adapters/InkJsAdapter.ts,
  ]
---

# Ink Chat App

> `@fde-desktop/ink` — Narrative engine package based on **inkjs** (Inkle's scripting language for interactive fiction), wrapped in hexagonal architecture. Integrates as an app in fde-desktop via `registerInkChatApp()`.

---

## Architecture

Full hexagonal architecture within `packages/ink/src/`:

```
ink/src/
├── Domain/
│   ├── Entities/
│   │   ├── StoryState.ts        — StoryState, Choice, StoryHistoryEntry, StoryError
│   │   └── __tests__/
│   │       └── StoryState.test.ts
│   └── index.ts
│
├── Application/
│   ├── Ports/
│   │   ├── IStoryEngine.ts       — Engine interface (initialize, continue, makeChoice, save, load, reset, subscribe)
│   │   └── index.ts
│   └── Services/
│       ├── StoryEngineService.ts — Orchestrator: delegates to IStoryEngine, manages state
│       └── __tests__/
│           └── StoryEngineService.test.ts
│
├── Infrastructure/
│   └── Adapters/
│       ├── InkJsAdapter.ts       — inkjs wrapper implementing IStoryEngine
│       └── __tests__/
│           └── InkJsAdapter.test.ts
│
├── Presentation/
│   ├── Components/
│   │   └── InkChatApp/
│   │       └── InkChatApp.tsx    — React component wrapping ChatWindow
│   ├── Hooks/
│   │   ├── useInkStory.ts        — Hook principal: state, continue, choice, save, load, reset
│   │   └── useFdeAvatarColor.ts  — Derive avatar color from speaker name
│   └── Stores/
│       ├── inkStoryStore.ts      — Zustand + persist middleware for save/load story state
│       └── __tests__/
│           └── inkStoryStore.test.ts
│
├── Integration/
│   ├── registerInkApp.ts         — registerInkChatApp() + getInkChatAppRegistry()
│   ├── InkChatApp.tsx            — Lazy re-export from Presentation
│   └── InkChatAppMenuBar.tsx     — Menu bar with story controls (reset, clear)
│
└── index.ts                      — Public API exports
```

### Dependency Injection Pattern

```
StoryEngineService ──depends on──▶ IStoryEngine (interface)
                                        ▲
                                        │ implements
                                        │
                                  InkJsAdapter (concrete)
```

The `StoryEngineService` takes a factory `() => IStoryEngine`:

```ts
const service = new StoryEngineService(() => new InkJsAdapter());
```

This makes it trivial to swap inkjs for a different engine by implementing `IStoryEngine`.

---

## Domain Layer

### StoryState

| Field | Type | Description |
|-------|------|-------------|
| `currentText` | string | Current narrative text output |
| `currentChoices` | Choice[] | Available player choices at this point |
| `currentTags` | string[] | Ink tags on current content (#tag format) |
| `canContinue` | boolean | More content available without choice |
| `history` | StoryHistoryEntry[] | Full narrative history with timestamps |
| `hasError` | boolean | Error flag |
| `error` | StoryError \| undefined | Structured error info |
| `isEnded` | boolean | Story has reached an end state |
| `variables` | Record<string, unknown> | Story variable snapshot |

### Choice

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Formatted as `choice-{index}` |
| `text` | string | Display text for the choice |
| `index` | number | Original index in ink choices array |
| `tags` | string[] | Optional tags on this choice |

### StoryError

```ts
type StoryError = {
  type: 'PARSE_ERROR' | 'RUNTIME_ERROR' | 'CHOICE_ERROR' | 'STATE_ERROR';
  message: string;
  recoverable: boolean;
  originalError?: Error;
};
```

---

## Application Layer

### IStoryEngine (port interface)

```ts
interface IStoryEngine {
  initialize(storyJson: object): void;
  continue(options?: ContinueOptions): void;
  makeChoice(choiceId: string): void;
  getState(): StoryState;
  canContinue(): boolean;
  getCurrentTags(): string[];
  getCurrentChoices(): Array<{ id: string; text: string; tags: string[] }>;
  save(): string;
  load(savedState: string): void;
  reset(): void;
  isInitialized(): boolean;
  subscribe(observer: IStoryObserver): () => void;
}
```

### StoryEngineService

Orchestrates engine lifecycle. Key behaviors:
- Calls `initialize(storyJson)` on first access
- Sets up observer subscription → state updates
- `continue({ maximally: true })` runs all content until next choice or story end
- `save()` returns JSON string of full story state
- `load(json)` restores from saved JSON

---

## Infrastructure: InkJsAdapter

Wraps `inkjs` `Story` class. Key implementation details:

### Initialization

```ts
initialize(storyJson: object): void {
  // Handles inkVersion < 21 by patching to 21
  // Constructs Story from JSON.stringify'd object
  // Triggers first continue to get initial content
}
```

### Continue (Maximally)

```ts
continue({ maximally: true }): void {
  // Loops story.Continue() until canContinue=false or currentChoices.length > 0
  // Accumulates all text into one StoryHistoryEntry
}
```

### Choice ID Format

Choices use string IDs formatted as `choice-{index}` where index is the 0-based position in `story.currentChoices`. The adapter parses this back to index in `makeChoice()`.

### Save/Load

```ts
save(): string  → this.story.state.ToJson()
load(json): void → this.story.state.LoadJson(json)
```

Uses inkjs's built-in state serialization. Note: requires the original story JSON to have been loaded first for `LoadJson` to work (inkjs recreates the full state from the initial story + the serialized divergent state).

### Error Handling

All public methods are wrapped in try/catch. Errors are classified:
- **PARSE_ERROR** — JSON parsing or Story constructor failure (non-recoverable)
- **RUNTIME_ERROR** — Failures during `Continue()` (recoverable)
- **CHOICE_ERROR** — Invalid choice index (non-recoverable)
- **STATE_ERROR** — Save/load failures (non-recoverable)

Errors are captured as `StoryError` in state, and all observers are notified via `{ type: 'ERROR', error: StoryError }`.

---

## Presentation Layer

### `useInkStory(storyJson: object)`

Main hook for consuming stories:

```ts
const {
  state,           // StoryState (reactive)
  isInitialized,   // boolean
  continueStory,   // (maximally?: boolean) => void
  makeChoice,      // (choiceId: string) => void
  save,            // () => string
  load,            // (savedJson: string) => void
  reset,           // () => void
  engine,          // StoryEngineService (for imperative access)
} = useInkStory(storyJson);
```

Key behaviors:
- Instantiates `StoryEngineService(new InkJsAdapter())` once via `useState`
- Calls `initialize(storyJson)` in useEffect
- Auto-continues on init to get first content
- Subscribes to engine state changes via observer pattern
- `reset()` destroys engine + forces re-init via `initKey` counter

### `useInkStoryPersistence(storyId: string)`

Auto-saves story state to localStorage. Returns:

```ts
const { save, load, clear, canLoad, lastUpdated, savedJson } = useInkStoryPersistence(storyId);
```

Backed by Zustand persist middleware under key `'fde-desktop:ink-story'`.

### `InkChatApp` Component

Props:
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `storyJson` | object | defaultStoryJson | Inkle JSON story data |
| `storyId` | string | 'default-story' | Unique ID for persistence |
| `typingDelay` | number | 800 | Typing animation delay (ms) |
| `enableActionButtons` | boolean | true | Show action buttons from #action: tags |
| `autoSave` | boolean | true | Auto-persist story state |
| `autoLoad` | boolean | true | Auto-restore saved state on mount |

UI features:
- **Typing indicator**: Shows "{Speaker} is typing..." during message delay
- **Choice buttons**: Displayed as story choices (story mode)
- **Action buttons**: Extracted from `#action:hunt` / `#action:think` / `#action:plan` / `#action:wait` tags (hunt, think, plan, wait)
- **Two input modes**: 'story' (choices/buttons) or 'chat' (freeform text input)
- **Error alert** with Retry button
- **Auto-save/load** via `useInkStoryPersistence`
- **Notifications** on choice arrival and runtime warnings
- **Avatar colors** per speaker via `useFdeAvatarColor`
- **Window menu bar** integration: story controls in menu

### `InkChatAppMenuBar`

Provides menu bar for story controls:
- **Reset Story** — destroys and reloads story state
- **Clear History** — clears display history (not story state)
- **Load/Save** controls

### `useFdeAvatarColor`

Derives deterministic colors from speaker names using a seeded hash against a fixed palette. Ensures each character always has the same color.

---

## Public API

```ts
// Domain
export * from './Domain';

// Application
export { StoryEngineService } from './Application/Services';
export type { IStoryEngine, IStoryObserver, ContinueOptions } from './Application/Ports';
export type { StoryEvent } from './Application/Ports';

// Infrastructure
export { InkJsAdapter } from './Infrastructure/Adapters/InkJsAdapter';

// Presentation
export { useInkStory } from './Presentation/Hooks/useInkStory';
export { InkChatApp } from './Presentation/Components/InkChatApp/InkChatApp';

// Stores
export { useInkStoryPersistStore, useInkStoryPersistence } from './Presentation/Stores/inkStoryStore';
export type { InkStoryPersistState, InkStoryPersistActions, InkStoryPersistStore } from './Presentation/Stores/inkStoryStore';
```

### Integration

```ts
import { registerInkChatApp } from '@fde-desktop/ink';
import type { AppRegistryEntry } from '@fde-desktop/fde-core';

// In registry setup:
const registry: Record<string, AppRegistryEntry> = {};
registerInkChatApp(registry);  // Adds 'ink-chat' entry
```

---

## Dependencies

| Package | Type | Purpose |
|---------|------|---------|
| `inkjs ^2.4.0` | dependency | Ink narrative engine runtime |
| `@fde-desktop/chat` | workspace:* | ChatWindow UI component |
| `@fde-desktop/fde-core` | workspace:* | Desktop integration, icons, notifications |
| `zustand` | peer | Story state persistence store |

---

## Key Files

| File | Lines | Purpose |
|------|-------|---------|
| `InkJsAdapter.ts` | 208 | inkjs adapter implementing IStoryEngine |
| `StoryEngineService.ts` | ~60 | Engine orchestrator |
| `StoryState.ts` | 68 | Domain entities |
| `useInkStory.ts` | 68 | Main consumer hook |
| `inkStoryStore.ts` | 122 | Persistence store (Zustand + persist) |
| `InkChatApp.tsx` | 297 | Full chat UI component |
| `InkChatAppMenuBar.tsx` | ~30 | Menu bar controls |

---

## Related

- [[cities-deckgl-theatre]] — The other hexagonal-architecture package in the monorepo
- [[hexagonal-architecture]] — General hexagonal pattern used by the ink package
