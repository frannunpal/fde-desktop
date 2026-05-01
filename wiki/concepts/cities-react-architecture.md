---
title: Cities Package — React Architecture
created: 2026-04-24
updated: 2026-04-24
type: concept
tags: [cities, react, components, integration, usage]
sources: [raw/../docs/cities/react-architecture.md]
---

# `@fde-desktop/cities` — React Architecture

![Cities Architecture](../../assets/cities-architecture.svg)

How to use the library from React: from simplest case to full control.

---

## Usage Levels

| Level | What you import | When to use |
|---|---|---|
| **Plug & play** | `registerCitiesApp()` | You want the app in the desktop without thinking |
| **App with seed** | `registerCitiesApp()` + `useOpenApp()` | Open the app passing a city name |
| **Loose components** | `CityMap`, `BuildingViewer`, `BuildingTooltip` | Embed viewer in your own UI |
| **Direct generation** | `CityGenerator`, `AttributeRegistry` | Generate data without UI, or with your own UI |
| **Full control** | `RuleEngine`, `Grammar`, `CGAShapeGenerator` | Custom grammar, own rules |

---

## Level 1 — Plug & Play

The fastest way. The app appears in the desktop launcher.

```tsx
// App.tsx
import { FdeDesktop } from '@fde-desktop/fde-core';
import { registerCitiesApp } from '@fde-desktop/cities';

registerCitiesApp();  // once, outside component

export function App() {
  return <FdeDesktop />;
}
```

User opens "Cities" from launcher. City generates with seed `'default-city'`.

---

## Level 2 — Open App with City Name

```tsx
import { useOpenApp } from '@fde-desktop/fde-core';
import { registerCitiesApp } from '@fde-desktop/cities';

registerCitiesApp();

function MyButton() {
  const openApp = useOpenApp();

  return (
    <button onClick={() => openApp('cities', { contentData: { seed: 'Madrid' } })}>
      Explore Madrid
    </button>
  );
}
```

Same name → same city always. Works with any string or number.

---

## Level 3 — Registration Options

`registerCitiesApp` accepts options to customize how it appears in the desktop:

```tsx
registerCitiesApp({
  appId: 'cities',           // ID for useOpenApp — default: 'cities'
  appName: 'City Explorer',  // name in launcher — default: 'Cities'
  fcIcon: 'FcGlobe',         // icon — default: 'FcGlobe'
  defaultWidth: 1100,
  defaultHeight: 700,
});
```

To register multiple instances with different default cities:

```tsx
registerCitiesApp({ appId: 'cities-madrid', appName: 'Madrid' });
registerCitiesApp({ appId: 'cities-tokyo',  appName: 'Tokyo' });

// Open directly:
openApp('cities-madrid', { contentData: { seed: 'Madrid' } });
```

---

## Level 4 — Loose Components

If you want to integrate the viewer in your own app without using `CitiesApp`, import components directly.

### `CityMap`

2D Canvas with all city footprints. Hover and click.

```tsx
import { CityMap, CityGenerator, CityEventEmitter, AttributeRegistry, PREDEFINED_SCHEMAS } from '@fde-desktop/cities';

function MyCityView() {
  const [city, setCity] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const generator = new CityGenerator(
      new AttributeRegistry(PREDEFINED_SCHEMAS),
      new CityEventEmitter(),
    );
    const result = generator.generate({
      seed: 'Barcelona',
      lots: [
        { x: 0,  z: 0,  width: 20, depth: 30 },
        { x: 25, z: 0,  width: 15, depth: 20 },
        { x: 0,  z: 35, width: 30, depth: 25 },
      ],
    });
    setCity(result);
  }, []);

  if (!city) return <div>Generating...</div>;

  return (
    <CityMap
      buildings={city.buildings}
      width={800}
      height={600}
      onBuildingHover={b => console.log('hover', b?.id)}
      onBuildingClick={setSelected}
    />
  );
}
```

### `BuildingViewer`

Shows a building in 2D (always) or 3D (if `three` is available as peer dep).

```tsx
import { BuildingViewer } from '@fde-desktop/cities';

function MyBuildingPanel({ building, mesh }) {
  return (
    <div style={{ width: 400, height: 400 }}>
      <BuildingViewer
        building={building}
        mesh={mesh}              // optional — if not passed, always uses 2D
        onHover={b => console.log(b?.id)}
        onClick={b => console.log('clicked', b.id)}
      />
    </div>
  );
}
```

`BuildingViewer` automatically detects if `three` is available. If not, uses `BuildingViewer2D`. Nothing to configure.

### `BuildingTooltip`

Shows geometry and metadata of a building.

```tsx
import { BuildingTooltip, AttributeRegistry, PREDEFINED_SCHEMAS } from '@fde-desktop/cities';

const registry = new AttributeRegistry(PREDEFINED_SCHEMAS);

function MyTooltip({ building }) {
  return <BuildingTooltip building={building} registry={registry} />;
}
```

---

## Level 5 — Direct Generation

No UI. Generate city data and use it however you want.

```tsx
import {
  CityGenerator, CityEventEmitter,
  AttributeRegistry, PREDEFINED_SCHEMAS,
  LoDLevel,
} from '@fde-desktop/cities';

// Outside component — generator is stateless re: React
const registry = new AttributeRegistry(PREDEFINED_SCHEMAS);
const events = new CityEventEmitter();
const generator = new CityGenerator(registry, events);

function useCityData(cityName: string, lod = LoDLevel.MEDIUM) {
  return useMemo(() => {
    return generator.generate({
      seed: cityName,
      lod,
      lots: [
        { x: 0,  z: 0,  width: 20, depth: 30, styleProfileId: 'suburban' },
        { x: 25, z: 0,  width: 25, depth: 25, styleProfileId: 'downtown' },
      ],
    });
  }, [cityName, lod]);
}

function CityStats({ cityName }: { cityName: string }) {
  const city = useCityData(cityName);

  return (
    <ul>
      {city.buildings.map(b => (
        <li key={b.id}>
          {b.type} — {b.geometry.stories} stories — {b.metadata.residents as number} residents
        </li>
      ))}
    </ul>
  );
}
```

**Note:** `generator.generate` is synchronous and deterministic. Same `cityName` → same result always. You can call it directly in `useMemo` without worrying about side effects.

---

## Level 6 — Custom Attributes

Add your own attributes to buildings. Useful for domain-specific data.

```tsx
import {
  AttributeRegistry, AttributeGenerators,
  PREDEFINED_SCHEMAS,
} from '@fde-desktop/cities';

// Define your schema
const CUSTOM_SCHEMAS = [
  ...PREDEFINED_SCHEMAS,
  {
    id: 'securityLevel',
    type: 'number' as const,
    displayName: 'Security Level',
    category: 'custom' as const,
    generator: AttributeGenerators.numberRange(1, 5),
  },
  {
    id: 'hasParking',
    type: 'boolean' as const,
    displayName: 'Has Parking',
    category: 'custom' as const,
    generator: AttributeGenerators.boolean(0.6),
  },
  {
    id: 'buildingCode',
    type: 'string' as const,
    displayName: 'Building Code',
    category: 'technical' as const,
    generator: AttributeGenerators.fromList(['A1', 'A2', 'B1', 'B2', 'C1']),
  },
];

// Inject registry into generator
const registry = new AttributeRegistry(CUSTOM_SCHEMAS);
const generator = new CityGenerator(registry, new CityEventEmitter());

const city = generator.generate({ seed: 'Madrid', lots: [...] });

// Access attributes:
city.buildings.forEach(b => {
  console.log(b.metadata.securityLevel);  // 1–5, deterministic
  console.log(b.metadata.hasParking);     // boolean
  console.log(b.metadata.buildingCode);   // 'A1' | 'A2' | ...
});
```

**Why it's deterministic:** Each attribute's generator receives the composite seed `"Madrid-{buildingId}-securityLevel"`. Same city, same building, same attribute → same value always, even if you add more attributes or change order.

---

## Level 7 — Listen to Generation Events

Useful for showing progress or reacting to each building as it generates.

```tsx
import { CityEventEmitter, CityGenerator, AttributeRegistry, PREDEFINED_SCHEMAS } from '@fde-desktop/cities';

function useCityWithProgress(seed: string) {
  const [buildings, setBuildings] = useState([]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const events = new CityEventEmitter();
    const registry = new AttributeRegistry(PREDEFINED_SCHEMAS);
    const generator = new CityGenerator(registry, events);
    const lots = [...]; // define your lots

    // Subscribe before generating
    const unsubBuilding = events.on('building:generated', building => {
      setBuildings(prev => [...prev, building]);
      setProgress(prev => prev + (1 / lots.length));
    });

    const unsubComplete = events.on('city:generation-complete', ({ buildings }) => {
      setBuildings(buildings);
      setProgress(1);
    });

    generator.generate({ seed, lots });

    return () => {
      unsubBuilding();
      unsubComplete();
    };
  }, [seed]);

  return { buildings, progress };
}
```

---

## Level 8 — Dynamic LoD with 3D Camera

For Three.js scenes where LoD changes based on distance.

```tsx
import { useLoD, BuildingViewer, LoDLevel } from '@fde-desktop/cities';
import { useThree } from '@react-three/fiber';

function AdaptiveBuilding({ building, mesh, position }) {
  const { camera } = useThree();
  const [camPos, setCamPos] = useState({ x: 0, y: 0, z: 0 });

  useFrame(() => {
    setCamPos({ x: camera.position.x, y: camera.position.y, z: camera.position.z });
  });

  const lod = useLoD(camPos, position);

  // In production: regenerate mesh when lod changes, or have pre-computed meshes per level
  return <BuildingViewer building={building} mesh={mesh} />;
}
```

---

## Patterns to Avoid

**Don't instantiate `CityGenerator` inside render:**

```tsx
// ❌ Bad — new instance on every render
function Bad() {
  const city = new CityGenerator(...).generate({ seed: 'Madrid', lots: [...] });
}

// ✅ Good — stable instance, memoized result
const generator = new CityGenerator(registry, events);

function Good() {
  const city = useMemo(() => generator.generate({ seed: 'Madrid', lots: [...] }), []);
}
```

**Don't call `registerCitiesApp` inside a component:**

```tsx
// ❌ Bad — re-registers on every render
function Bad() {
  registerCitiesApp();  // inside component
  return <FdeDesktop />;
}

// ✅ Good — outside component, once
registerCitiesApp();

function Good() {
  return <FdeDesktop />;
}
```

**Don't share `CityEventEmitter` between different generations:**

```tsx
// ❌ Bad — listeners from previous generation accumulate
const events = new CityEventEmitter();
events.on('building:generated', cb1);
events.on('building:generated', cb2);  // now there are two listeners

// ✅ Good — new instance per generation, or clean up before
const events = new CityEventEmitter();
const unsub = events.on('building:generated', cb);
generator.generate(...);
unsub();  // clean up after
```

---

## Package Dependency Tree

```
Your project
├── @fde-desktop/fde-core    (peer)
└── @fde-desktop/cities      (dep)
    ├── @fde-desktop/fde-core  (peer — same instance as yours)
    ├── react                  (peer)
    ├── three                  (peer, optional)
    ├── @react-three/fiber     (peer, optional)
    └── @react-three/drei      (peer, optional)
```

`@fde-desktop/fde-core` is a peer in cities to guarantee a single registry instance in memory. If it were a direct dependency, `registerCitiesApp()` would write to a different registry than `<FdeDesktop />` reads, and the app wouldn't appear.