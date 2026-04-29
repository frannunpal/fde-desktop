# Wiki Log

> Change history and updates to the wiki.
> Last updated: 2026-04-29 | Total pages: 83

## 2026-04-29

### Added
- [[cities-theatre-editor]] — Theatre.js visual editor + Scene Inspector: architecture, groups, bidirectional sync, custom pane API, BBox/Wire toggles, store split (citiesStore vs sceneDebugStore), file map, testing notes

### Updated
- [[index]] — Added cities-theatre-editor to Cities Package section

## 2026-04-27

### Updated
- [[desktop-icon]] — Added implementation note: `position: absolute` is critical for `left`/`top` positioning
- [[window]] — Added implementation notes: react-rnd `dragHandleClassName` must be single class (CSS Modules composes breaks it), traffic lights 14px, titleBar sizing
- [[testing]] — Added Canvas API mock note for jsdom (createNoiseDataUrl)

### Bug Fixes Documented
- Desktop icons stacking at (0,0): caused by `position: relative` instead of `absolute` in CSS Modules
- Windows not draggable: `dragHandleClassName` received multiple classes from `composes`, react-rnd expects single class

## 2026-04-25

### Added
- [[skins]] — Skin system documentation (skins, WindowControlStyles, useSkin hooks)
- [[sounds]] — Audio feedback system (useSound, SoundSettings)
- [[welcome-app]] — Welcome App documentation (HeroSection, SkillsBar, TechTags)
- [[chat-app]] — Chat package documentation (ChatWindow, MessageItem, TypingIndicator)

### Updated
- [[settings-store]] — Added skin management (activeSkinId, windowControlStyle)
- [[index]] — Added new pages to catalog

## 2025-01-23

### Added
- Wiki initialized with 51 pages
- Schema and taxonomy defined
- All core entities documented

### Infrastructure
- Quartz 4 integration configured
- WikiApp component created
- Dark mode sync via postMessage

## 2025-01-20

### Architecture
- Hexagonal architecture documented
- App registration system explained
- State management patterns documented

## 2025-01-15

### Components
- Core apps documented (Files, Settings, Notepad, etc.)
- Store entities documented
- Infrastructure adapters documented
