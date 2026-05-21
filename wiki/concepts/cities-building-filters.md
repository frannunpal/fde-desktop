---
title: Cities — Building Filter System
created: 2026-06-17
updated: 2026-06-17
type: concept
tags: [cities, filters, buildings, ui, control, mapbox]
sources:
  [
    packages/cities/src/Presentation/Components/DeckGLMap/BuildingFilterControl.tsx,
    packages/cities/src/Infrastructure/Adapters/applyBuildingFilters.ts,
    packages/cities/src/Infrastructure/Adapters/buildingFieldRegistry.ts,
    packages/cities/src/Infrastructure/Stores/citiesUIStore.ts,
    packages/cities/src/Presentation/Hooks/useCitiesInteractions.ts,
    packages/cities/src/Infrastructure/Stores/citiesStore.ts,
  ]
---

# Cities — Building Filter System

> Generic, auto-discoverable building filter widget rendered as a Mapbox `IControl` via React portal. Dynamically generates filters from the `Building` domain type — adding a new field to `BuildingAttributes` automatically adds its filter.

---

## Architecture Overview

```
BuildingFilterControl (Mapbox IControl)
│
├── useControl() → FilterControlImpl (IControl)
│   └── createPortal → BuildingFilterPanel (Mantine)
│       └── FilterRow × N (one per discovered field)
│
├── discoverBuildingFields() ← buildingFieldRegistry.ts
│   ├── Static hints (ENUM_HINTS, NUMERIC_HINTS, TEXT_HINTS, THEME_HINTS)
│   └── Runtime scanner (auto-classifies by JS type)
│
├── applyBuildingFilters() ← applyBuildingFilters.ts
│   ├── evaluateCategorical()
│   ├── evaluateNumeric()
│   ├── evaluateText()
│   └── evaluateIp()
│
├── citiesUIStore (draftNumericFilters, filterPanelOpen)
└── citiesStore (buildingFilters, selectedBuildingId)
    └── useCitiesInteractions (handleBuildingSelect → flyTo)
```

---

## Building Field Registry (`buildingFieldRegistry.ts`)

Two-layer system: **static hints** for known fields + **runtime scanner** for everything else.

### Layer 1: Static Hints

```ts
// Known enums → categorical filter
const ENUM_HINTS = {
  roofType: { label: 'Roof Type', options: ['flat', 'gabled', 'hipped', 'mansard'] },
  'attributes.securityLevel': { label: 'Security', options: ['low', 'medium', 'high', 'critical'] },
};

// Numeric with range bounds → slider
const NUMERIC_HINTS = {
  height: { label: 'Height (m)', min: 0, max: 200 },
  'attributes.residents': { label: 'Residents', min: 0, max: 5000 },
};

// Text/IP with special type
const TEXT_HINTS = {
  'attributes.ipAddress': { label: 'IP Address', type: 'ip' },
  'attributes.manager': { label: 'Manager', type: 'text' },
  'attributes.buildingCode': { label: 'Code', type: 'text' },
  'attributes.neighborhoodId': { label: 'Neighborhood', type: 'text' },
};

// Theme-linked color fields
const THEME_HINTS = {
  color: { label: 'Color', themeColorKey: 'accent' },
};
```

### Layer 2: Runtime Scanner

```ts
export function discoverBuildingFields(sample?: Building): BuildingFieldDef[] {
  // Scans: id, height, roofType, + all BuildingAttributes keys
  // For each entry:
  //   1. Check ENUM_HINTS → categorical
  //   2. Check THEME_HINTS → categorical with themeColorKey
  //   3. Check TEXT_HINTS → text or ip
  //   4. Check NUMERIC_HINTS → numeric with range
  //   5. Auto-infer: typeof number → numeric, typeof string → text
  //   6. Sorts: categorical → numeric → text → ip
}
```

To add a new filter field:
1. Add to `Building` or `BuildingAttributes` interface
2. Add a ONE-LINE hint in the appropriate hint map (or skip and let auto-inference handle it)
3. Filter appears automatically in the widget

### BuildingFieldDef

```ts
type BuildingFieldType = 'categorical' | 'numeric' | 'text' | 'ip';

interface BuildingFieldDef {
  key: string;                     // Dot-path like 'height' or 'attributes.securityLevel'
  label: string;                   // Human-readable label
  type: BuildingFieldType;         // How this field should be filtered
  options?: readonly string[];     // For categorical: predefined options
  range?: { min: number; max: number };  // For numeric: slider bounds
  themeColorKey?: string;          // For theme-linked fields
}
```

---

## Filter Engine (`applyBuildingFilters.ts`)

### Filter State Types

```ts
interface CategoricalFilterValue {
  enabled: boolean;
  values: string[];    // Selected values. Empty = show all (when enabled)
}

interface NumericFilterValue {
  enabled: boolean;
  min: number;
  max: number;
}

interface TextFilterValue {
  enabled: boolean;
  value: string;       // Case-insensitive substring search
}

type BuildingFilterValue = CategoricalFilterValue | NumericFilterValue | TextFilterValue;
type BuildingFiltersState = Record<string, BuildingFilterValue>;
```

### Filter Evaluators

```ts
function evaluateCategorical(building, key, filter): boolean {
  if (!filter.enabled) return true;
  if (filter.values.length === 0) return true;
  const value = getBuildingValue(building, key);  // dot-path resolution
  return filter.values.includes(String(value ?? ''));
}

function evaluateNumeric(building, key, filter): boolean {
  if (!filter.enabled) return true;
  const value = getBuildingValue(building, key);
  if (typeof value !== 'number') return true;
  return value >= filter.min && value <= filter.max;
}

function evaluateText(building, key, filter): boolean {
  if (!filter.enabled || !filter.value) return true;
  const value = String(getBuildingValue(building, key) ?? '');
  return value.toLowerCase().includes(filter.value.toLowerCase());
}

function evaluateIp(building, key, filter): boolean {
  if (!filter.enabled || !filter.value) return true;
  const ip = String(getBuildingValue(building, key) ?? '');
  return ip.startsWith(filter.value);  // Subnet matching: "10.0" matches "10.0.1.5"
}
```

### Main Filter Function

```ts
export function applyBuildingFilters(buildings: Building[], filters: BuildingFiltersState): Building[] {
  if (buildings.length === 0) return [];
  const fields = discoverBuildingFields(buildings[0]);
  const fieldMap = new Map(fields.map(f => [f.key, f]));

  return buildings.filter(building => {
    for (const [key, filter] of Object.entries(filters)) {
      const field = fieldMap.get(key);
      if (!field) continue;  // Unknown field → pass
      switch (field.type) {
        case 'categorical': if (!evaluateCategorical(...)) return false; break;
        case 'numeric':     if (!evaluateNumeric(...))     return false; break;
        case 'text':        if (!evaluateText(...))        return false; break;
        case 'ip':          if (!evaluateIp(...))          return false; break;
      }
    }
    return true;
  });
}
```

### Value Extraction (Dot-Path Resolution)

```ts
function getBuildingValue(building: Building, key: string): unknown {
  const parts = key.split('.');  // e.g. 'attributes.securityLevel' → ['attributes', 'securityLevel']
  let value: unknown = building;
  for (const part of parts) {
    if (value == null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}
```

---

## Mapbox Control UI (`BuildingFilterControl.tsx`)

### IControl Integration

Uses Mapbox GL's `IControl` interface + React `createPortal` to render Mantine components inside Mapbox's DOM:

```ts
class FilterControlImpl implements IControl {
  _container: HTMLDivElement | null = null;
  _map: MapboxMap | null = null;

  onAdd(map: MapboxMap): HTMLElement {
    const div = document.createElement('div');
    div.className = 'mapboxgl-ctrl mapboxgl-ctrl-group building-filter-ctrl';
    this._container = div;
    return div;
  }
  onRemove(): void { /* cleanup */ }
  getDefaultPosition(): ControlPosition { return 'top-right'; }
}
```

Mounted via `useControl`:

```tsx
useControl<FilterControlImpl>(getCtrl, { position: 'top-right' });
```

The container element is captured via `queueMicrotask` after Mapbox adds it to the DOM, then used as portal target:

```tsx
if (!containerEl) return null;
return createPortal(<BuildingFilterPanel {...} />, containerEl);
```

### BuildingFilterPanel

Toggle button → badge with active filter count → collapsible filter panel.

**Layout:**
```
┌─────────────────────────────────┐
│ [🔽] 🔵 2              [↻]     │  ← toggle + active badge + reset
│   232 / 987 buildings           │  ← filtered count
│ ┌─ ScrollArea ───────────────┐ │
│ │ ☑ Roof Type                │ │  ← categorical: checkboxes
│ │   ☐ flat  ☐ gabled ...    │ │
│ │ ☑ Height (m)               │ │  ← numeric: RangeSlider
│ │   ├────────────●──────┤   │ │
│ │ ☐ Manager                  │ │  ← text: Autocomplete input
│ │   [________________]       │ │
│ │ ☑ IP Address               │ │  ← ip: text input (subnet match)
│ │   [10.0________________]   │ │
│ └────────────────────────────┘ │
│ ┌─ Results ─────────────────┐ │
│ │ bldg-042   45m            │ │
│ │ bldg-137   52m  ←selected │ │
│ └────────────────────────────┘ │
└─────────────────────────────────┘
```

### FilterRow per Field

Each row renders differently based on `field.type`:

| Type | Widget | Behavior |
|------|--------|----------|
| `categorical` | Checkboxes | Multi-select. Merge sample values + predefined options for ordering |
| `numeric` | RangeSlider | **Draft/Commit pattern** (see below) |
| `text` | Autocomplete | Case-insensitive substring search. Unique values from building data |
| `ip` | TextInput | Subnet prefix matching (`startsWith`) |

### Draft vs Commit Pattern (Numeric Sliders)

Numeric filters use a two-phase update to avoid rebuilding deck.gl layers on every slider tick:

```
Slider drag tick
    │
    ▼
onDraftChange → citiesUIStore.draftNumericFilters[key]  ← NO deck.gl rebuild
    │
Slider release
    │
    ▼
onCommitChange → citiesStore.setBuildingFilter(key, value)  ← triggers deck.gl rebuild
                 citiesUIStore.clearDraftNumericFilter(key)
```

This means:
- **During drag** — only `citiesUIStore` updates (no layer rebuild)
- **On release** — committed to `citiesStore` (layer rebuilds with new filtered data)
- The UI reads from `draftNumericFilters[key] ?? buildingFilters[key]` so the slider always shows the current value

### Filtered Results List

When filters are active, shows a scrollable results list below the filter rows:
- Each result shows `buildingId` + height
- Clicking a result calls `onSelectBuilding` → triggers flyTo + selection
- Selected result highlighted with blue border/background

---

## CitiesUI Store (`citiesUIStore.ts`)

Separate Zustand store (not persisted) for UI-only state that shouldn't trigger deck.gl rebuilds:

```ts
interface CitiesUIState {
  filterPanelOpen: boolean;
  draftNumericFilters: Record<string, NumericFilterValue>;
}

interface CitiesUIActions {
  toggleFilterPanel: () => void;
  setDraftNumericFilter: (key: string, value: NumericFilterValue) => void;
  clearDraftNumericFilter: (key: string) => void;
  clearAllDraftFilters: () => void;
}
```

---

## Interactions (`useCitiesInteractions.ts`)

```ts
interface BuildingInteractionHandlers {
  handleBuildingClick: (buildingId: string, feature: unknown) => void;
  handleBuildingHover: (buildingId: string | null) => void;
  handleBuildingSelect: (building: Building) => void;
}
```

### Click → FlyTo

```ts
handleBuildingClick = (buildingId, feature) => {
  // Toggle selection (deselect if same)
  // Compute centroid from polygon coordinates
  // FlyTo: zoom based on height (taller = zoom out slightly)
  //        pitch: 60-75 (randomized for variety)
  //        bearing: current bearing
}
```

### Hover → Cursor

```ts
handleBuildingHover = (buildingId) => {
  // Set hoveredBuildingId in store
  // Set canvas cursor to 'pointer' when over a building
}
```

### Select from Filter List → FlyTo

```ts
handleBuildingSelect = (building) => {
  // Toggle selection
  // Convert building footprint (local XY) → geo coordinates using geoCoordinates + metersPerDegree
  // FlyTo with randomized pitch/zoom
}
```

---

## Store State (`citiesStore.ts`)

Filter state lives in the main `citiesStore`:

```ts
interface CitiesState {
  buildingFilters: BuildingFiltersState;      // All filter values
  selectedBuildingId: string | null;           // Currently selected building
  hoveredBuildingId: string | null;            // Currently hovered building
  geoCoordinates: { lat: number; lon: number };  // For footprint→geo conversion
  camBearing: number;                          // For flyTo bearing
}

interface CitiesActions {
  setBuildingFilter: (key: string, value: BuildingFilterValue) => void;
  resetBuildingFilters: () => void;
  selectBuilding: (id: string | null) => void;
  hoverBuilding: (id: string | null) => void;
  setFlyToTarget: (target: ViewState | null) => void;
}
```

---

## Adding a New Filter Field (Complete Example)

```ts
// 1. Add to domain type
interface BuildingAttributes {
  // ... existing fields
  buildingColor: string;   // ← NEW
}

// 2a. If categorical → add ONE hint
const ENUM_HINTS = {
  // ... existing
  'attributes.buildingColor': {
    label: 'Building Color',
    options: ['red', 'blue', 'green', 'yellow'],
  },
};

// 2b. If numeric → add ONE hint
const NUMERIC_HINTS = {
  // ... existing
  'attributes.floors': { label: 'Floors', min: 1, max: 100 },
};

// 2c. If text/IP → ONE hint
const TEXT_HINTS = {
  // ... existing
  'attributes.district': { label: 'District', type: 'text' },
};

// 2d. No hint needed? Auto-inference will pick it up as text (string) or numeric (number)

// 3. Done ✓ — filter appears in the widget automatically
```

---

## Performance Considerations

- **Filtering is O(n × m)** where n = buildings, m = active filters. For 500 buildings × 3 active filters, this is negligible (<1ms)
- **`getBuildingValue`** uses dot-path resolution — faster than lodash.get for known paths
- **Numeric draft/commit pattern** prevents deck.gl layer rebuilds during slider drag
- **Field values** are memoized (`useMemo` on `buildings` reference) — only recomputed on new city generation
- **`getCategorical` / `getNumeric` / `getText`** are stabilized with `useCallback` to prevent FilterRow re-renders

---

## Related

- [[cities-deckgl-theatre]] — Overall architecture, where the building layer consumes filter state
- [[cities-scanner-effect]] — Scanner visual effect (separate overlay, can coexist with filters)
- [[cities-lighting-system]] — Lighting/shadow pipeline (filters don't affect lighting)
