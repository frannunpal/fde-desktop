# Cities — Generation Architecture

> This document describes how the city generation works. For the previous Web Worker implementation, see [architecture.md](architecture.md).

---

## Overview

City generation is computationally intensive. To keep the UI responsive while running on the main thread, we use **non-blocking chunking** with periodic `yieldToMain()` calls.

```
┌──────────────────┐                     ┌──────────────────────────┐
│   Main Thread    │                     │  MapGenerationService    │
│                  │                     │                          │
│  CitiesApp       │ ─── generate() ───► │  1. TensorField          │
│  useMapGeneration│                     │  2. WaterGenerator      │
│                  │ ◄── onProgress ──── │  3. Streamlines          │
│  UI updates      │                     │  4. Graph               │
│                  │ ◄── result ─────────│  5. PolygonFinder        │
└──────────────────┘                     │  6. Buildings           │
                                         └──────────────────────────┘
```

---

## Non-Blocking Generation

### yieldToMain Helper

The `yield.ts` utility yields control back to the browser to allow UI updates:

```typescript
// application/services/yield.ts
export function yieldToMain(): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, 0);
  });
}
```

### Integration in MapGenerationService

Each generation phase calls `yieldToMain()` and triggers the progress callback:

```typescript
// MapGenerationService.ts
async generate(params: GenerationParams, onProgress?: ProgressCallback): Promise<GenerationResult> {
  // Phase 1: Tensor field
  await this.createTensorField(params, onProgress);
  await yieldToMain();
  onProgress?.('tensor-field', 0.1);

  // Phase 2: Main roads
  await this.generateRoads('main', params, onProgress);
  await yieldToMain();
  onProgress?.('main-roads', 0.4);

  // Phase 3: Major roads
  await this.generateRoads('major', params, onProgress);
  await yieldToMain();
  onProgress?.('major-roads', 0.5);

  // ... continues through all phases
}
```

### Progress Callback

```typescript
type ProgressCallback = (phase: GenerationPhase, progress: number) => void;

// Generation phases with weights
const GENERATION_PHASES = {
  initializing: { weight: 0.0, label: 'Initializing...' },
  'tensor-field': { weight: 0.1, label: 'Creating tensor field...' },
  coastline: { weight: 0.2, label: 'Generating coastline...' },
  river: { weight: 0.25, label: 'Generating river...' },
  'main-roads': { weight: 0.4, label: 'Tracing main roads...' },
  'major-roads': { weight: 0.5, label: 'Tracing major roads...' },
  'minor-roads': { weight: 0.6, label: 'Tracing minor roads...' },
  intersections: { weight: 0.65, label: 'Finding intersections...' },
  blocks: { weight: 0.7, label: 'Finding blocks...' },
  shrink: { weight: 0.75, label: 'Shrinking lots...' },
  divide: { weight: 0.8, label: 'Subdividing lots...' },
  buildings: { weight: 0.85, label: 'Creating buildings...' },
  attributes: { weight: 0.95, label: 'Assigning attributes...' },
  complete: { weight: 1.0, label: 'Complete!' },
};
```

---

## useMapGeneration Hook

The hook manages generation directly (no worker communication):

```typescript
// presentation/hooks/useMapGeneration.ts
export function useMapGeneration() {
  const [status, setStatus] = useState<GenerationStatus>({ state: 'idle' });
  const generationService = useMemo(() => new MapGenerationService(), []);

  const generate = useCallback(
    async (params: GenerationParams) => {
      setStatus({ state: 'generating', phase: 'initializing', pct: 0 });

      try {
        const result = await generationService.generate(params, (phase, pct) => {
          setStatus({ state: 'generating', phase, pct });
        });

        setStatus({
          state: 'done',
          mapData: result.mapData,
          buildings: result.buildings,
        });
      } catch (error) {
        setStatus({ state: 'error', message: error.message });
      }
    },
    [generationService],
  );

  const cancel = useCallback(() => {
    // Not implemented yet - could use AbortController
  }, []);

  return { status, generate, cancel };
}
```

---

## Why No Web Worker?

### Previous Problem

The original implementation tried to use a Web Worker:

1. **ES Module Loading**: Workers with `{ type: 'module' }` need time to load dependencies
2. **Three.js in Worker**: Three.js doesn't work well in Workers due to DOM dependencies
3. **Message Serialization**: Vector2 classes can't be passed through `postMessage`, requiring complex serialization

### Current Solution

Running on the main thread with yields provides the same responsiveness:

- No module loading issues
- Direct access to Three.js (for geometry operations)
- No serialization needed (Vector2 stays as THREE.Vector2)
- Simpler architecture

### Performance

For typical city sizes (800x600), the generation takes 1-3 seconds. The yields ensure the UI updates every ~100-200ms, providing smooth progress feedback.

---

## Generation Phases Detail

| Phase           | Description                               | Approx Time |
| --------------- | ----------------------------------------- | ----------- |
| `initializing`  | Setup PRNG, validate params               | <10ms       |
| `tensor-field`  | Create Grid + Radial basis fields + noise | 50-100ms    |
| `coastline`     | Generate coastline from streamlines       | 100-200ms   |
| `river`         | Optional river generation                 | 50-100ms    |
| `main-roads`    | Major arterial roads                      | 200-400ms   |
| `major-roads`   | Secondary roads                           | 200-400ms   |
| `minor-roads`   | Local streets                             | 300-600ms   |
| `intersections` | Detect road crossings                     | 50-100ms    |
| `blocks`        | Find city blocks from cycles              | 100-200ms   |
| `shrink`        | Buffer negative for footprints            | 50-100ms    |
| `divide`        | Recursive subdivision                     | 100-200ms   |
| `buildings`     | Create Building entities                  | 50-100ms    |
| `attributes`    | Assign attributes with seeds              | 50-100ms    |

Total: ~1-3 seconds depending on complexity.

---

## Debugging

### View Progress in Real-Time

The `ProgressOverlay` component shows current phase and progress:

```tsx
{
  status.state === 'generating' && <ProgressOverlay phase={status.phase} progress={status.pct} />;
}
```

### Debug View

The debug view (`viewMode: 'debug'`) shows the tensor field visualization:

- **Tensors**: Cross glyphs showing major/minor eigenvectors
- **Centers**: Field center positions (squares for grid, circles for radial)
- **Grid Lines**: Connections between field centers

Toggle these in the citiesStore via `debugShowTensors`, `debugShowCenters`, `debugShowGridLines`.

### Console Debugging

Add console logs in MapGenerationService:

```typescript
console.log(`[Generation] ${phase} - ${(pct * 100).toFixed(1)}%`);
```

---

## Testing Generation

### Unit Tests

```typescript
import { MapGenerationService } from './MapGenerationService';

test('generates deterministic cities', async () => {
  const service = new MapGenerationService();

  const result1 = await service.generate({ seed: 'test', width: 100, height: 100 });
  const result2 = await service.generate({ seed: 'test', width: 100, height: 100 });

  // Same seed → same buildings
  expect(result1.buildings.length).toBe(result2.buildings.length);
});
```

### Progress Callback Tests

```typescript
test('calls progress callback for each phase', async () => {
  const service = new MapGenerationService();
  const progressCalls: Array<{ phase: string; pct: number }> = [];

  await service.generate({ seed: 'test', width: 100, height: 100 }, (phase, pct) =>
    progressCalls.push({ phase, pct }),
  );

  expect(progressCalls.length).toBeGreaterThan(5);
  expect(progressCalls[0].phase).toBe('tensor-field');
  expect(progressCalls[progressCalls.length - 1].phase).toBe('complete');
});
```

---

## Migration: Worker → Main Thread

If you have old code that expects the Worker protocol:

```typescript
// Old code (Worker)
worker.onmessage = e => {
  if (e.data.type === 'progress') updateProgress(e.data);
  if (e.data.type === 'done') handleDone(e.data);
};

// New code (direct)
const { status, generate } = useMapGeneration();

generate(params);
// status.generation.phase and status.generation.progress update automatically
```

The hook provides the same state interface:

| Worker Message                     | Hook State                              |
| ---------------------------------- | --------------------------------------- |
| `{ type: 'progress', phase, pct }` | `{ state: 'generating', phase, pct }`   |
| `{ type: 'done', result }`         | `{ state: 'done', mapData, buildings }` |
| `{ type: 'error', message }`       | `{ state: 'error', message }`           |
