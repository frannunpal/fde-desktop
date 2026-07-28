---
title: Notepad
created: 2025-01-23
updated: 2025-04-25
type: entity
tags: [notepad, core-app, tiptap, mantine]
sources: []
---

# Notepad

Rich text editor using **@mantine/tiptap** (migrated from custom TipTap implementation).

## Architecture

- **Component**: `MantineTiptapEditor.tsx` - Main editor component using `@mantine/tiptap` RichTextEditor
- **Lazy Loading**: `TipTapEditorLazy.tsx` - Lazy wrapper with Suspense fallback
- **Store**: `notesStore.ts` - Zustand store for content state management

## Features

### Rich Text Editing
- **Basic formatting**: Bold, Italic, Underline, Strikethrough, Clear formatting
- **Headings**: H1, H2, H3, H4 (full heading support)
- **Lists**: Bullet list, Ordered list
- **Blocks**: Blockquote, Horizontal rule, Code block
- **Links**: Link insertion with dialog, Remove link
- **Text alignment**: Left, Center, Justify, Right
- **Colors**: Text color with color picker, Unset color
- **Highlight**: Text highlighting
- **Code**: Inline code

### Editor Features
- **Markdown support**: Via `@tiptap/markdown` extension
- **Markdown shortcuts**: Type markdown syntax for formatting
- **Auto-save with dirty tracking**: Integration with `useIsDirty` hook
- **Word/character count**: Available via editor API
- **Multiple file support**: Via `contentData.fileId`
- **URL loading**: Via `contentData.url`

## TipTap Extensions Used

```typescript
extensions: [
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, link: false, underline: false }),
  Markdown,
  Link,
  Underline,
  TextAlign,
  Highlight,
  Color,
  TextStyle,
]
```

> **Note:** `link: false, underline: false` in StarterKit prevents duplicate extension registration errors, as `Link` and `Underline` are added separately.

## Props Interface

```typescript
interface MantineTiptapEditorProps {
  windowId?: string;
  appId: string;
  contentData?: {
    fileId?: string;
    initialContent?: string;
    initialName?: string;
    url?: string;
  };
  onIsDirtyChange: (isDirty: boolean) => void;
  onMarkdownReady: (getMarkdown: () => string, setContent: (content: string) => void) => void;
}
```

## Testing

### Unit Tests
- Location: `packages/core/src/components/Apps/NotesApp/MantineTiptapEditor.test.tsx`
- 5 tests covering: render, markdown callbacks, initial content, dirty tracking, URL loading

### E2E Tests
- Location: `tests/e2e/notes-dirty-state.e2e.spec.ts`
- 6 tests for dirty state tracking

### Integration Tests
- Location: `tests/integration/notepad.integration.spec.ts`
- 3 tests for file operations

### Visual Tests
- Location: `tests/visual/apps/notepad.visual.spec.ts`
- 5 tests for UI snapshots

## i18n Keys

Editor toolbar labels are in:
- `packages/core/src/i18n/locales/en/notes.json` - English
- `packages/core/src/i18n/locales/es/notes.json` - Spanish

Key prefix: `toolbar.*` (e.g., `toolbar.bold`, `toolbar.italic`)

## Migration History

- **2025-04-25**: Migrated from custom TipTap editor to `@mantine/tiptap`
  - Deleted `TipTapEditor.tsx` (custom implementation)
  - Created `MantineTiptapEditor.tsx` with Mantine RichTextEditor
  - Updated lazy loading in `TipTapEditorLazy.tsx`
  - Added `@mantine/tiptap/styles.css` import
  - Removed ~5KB of custom CSS from `NotesApp.module.css`
  - Maintained feature parity with new Mantine toolbar look

- **2025-01-26**: Fixed save persistence cycle
  - Added `takeSnapshot()`/`getSnapshot()` to `notesStore.ts` (following MenuEditApp pattern)
  - Removed duplicate manual snapshots in NotesApp and MantineTiptapEditor
  - Created reusable `SaveButton` component in `core/Shared/SaveButton`
  - Integrated SaveButton into MantineTiptapEditor toolbar
  - Added E2E tests for save → reload persistence

## Save Cycle Architecture

### Snapshot Management

NotesApp uses `notesStore` for centralized snapshot management:

```typescript
// Store methods
takeSnapshot(windowId: string, content: string): void  // Stores snapshot, clears dirty
getSnapshot(windowId: string): string | null            // Retrieves stored snapshot
useIsDirty(windowId: string): boolean                   // React hook for dirty state
setIsDirty(windowId: string, isDirty: boolean): void   // Sets dirty state
```

### Key Pattern

The editor (`MantineTiptapEditor`) does NOT manage its own snapshot. Instead:
1. Parent (`NotesApp`) calls `takeSnapshot(windowId, content)` after save
2. Editor compares current content with `getSnapshot(windowId)` for dirty tracking
3. `useIsDirty` hook provides reactive dirty state to UI

### SaveButton Component

Reusable button in `core/Shared/SaveButton`:

```typescript
interface SaveButtonProps {
  isDirty: boolean;      // Shows visual feedback when dirty
  onSave: () => void;    // Save callback
  loading?: boolean;     // Shows loading state
  disabled?: boolean;    // Disables interaction
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'icon' | 'text';
}
```

- Shows diskette emoji 💾
- `variant="filled"` (blue) when dirty, `variant="light"` (gray) when clean
- Disabled when no unsaved changes

### Data Flow

```
Editor.onUpdate → compare with getSnapshot() → onIsDirtyChange(dirty)
                                                       ↓
NotesApp.handleSave → updateFile() → takeSnapshot(content) → isDirty=false
                ↑                                              ↓
        SaveButton.onClick                          Store notifies subscribers
```

## Related

- [[window]] — Window container
- [[testing]] — Testing guide