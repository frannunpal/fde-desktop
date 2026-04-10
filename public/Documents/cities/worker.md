# Cities — Web Worker Implementation

> Cómo funciona el Web Worker para la generación procedural y cómo debuggearlo.

---

## Overview

La generación de ciudades es computacionalmente intensiva. Para mantener la UI responsiva, toda la generación corre en un Web Worker separado del hilo principal.

```
┌──────────────────┐     postMessage      ┌──────────────────┐
│   Main Thread     │ ◄─────────────────► │   Web Worker     │
│                  │                      │                  │
│  CitiesApp       │   {type:'generate'} │  mapGenerator.   │
│  useMapGeneration│ ──────────────────► │    worker.ts    │
│                  │                      │                  │
│  React state     │   {type:'progress'} │  MapGeneration   │
│  Canvas/Three.js │ ◄─────────────────  │    Service       │
└──────────────────┘   {type:'done'}      └──────────────────┘
```

---

## Critical: Module Loading Race Condition

**El problema principal**: Workers con ES modules necesitan tiempo para cargar sus dependencias antes de poder recibir mensajes.

**Solución**: El worker envía un mensaje `{ type: 'ready' }` cuando termina de cargar:

```typescript
// mapGenerator.worker.ts

// 1. Top-level await para cargar módulos
import('../../domain/entities/Vector2');
import('../../domain/geometry/TensorField');
import { MapGenerationService } from '../../application/services/MapGenerationService';

// 2. Setup del handler
self.onmessage = async event => {
  // ... handle messages
};

// 3. Señal de ready
self.postMessage({ type: 'ready' });
```

**Hook espera el ready message**:

```typescript
// useMapGeneration.ts
useEffect(() => {
  const worker = new Worker(url, { type: 'module' });

  worker.onmessage = event => {
    if (event.data.type === 'ready') {
      workerReadyRef.current = true;
      // Ejecutar generate pendiente si existe
      if (pendingGenerateRef.current) {
        worker.postMessage({ type: 'generate', params: pendingGenerateRef.current });
        pendingGenerateRef.current = null;
      }
    }
    // ... handle other messages
  };
}, []);
```

---

## Worker Creation

### Opción actual: Vite Worker con ES Modules

```typescript
// useMapGeneration.ts
const worker = new Worker(
  new URL('../../infrastructure/workers/mapGenerator.worker.ts', import.meta.url),
  { type: 'module' },
);
```

**Por qué `{ type: 'module' }`:**

1. El worker usa imports ES modules
2. Vite necesita saber que debe procesar imports dinámicos
3. Sin esto, el worker carga pero no ejecuta su código

### Vite Configuration

```typescript
// vite.config.ts
export default defineConfig({
  worker: {
    format: 'es', // Worker usa ES modules
  },
  // ...
});
```

---

## Worker File Structure

```typescript
// mapGenerator.worker.ts

// 1. Top-level await para imports (OBLIGATORIO)
import('../../domain/entities/Vector2');
import('../../domain/geometry/TensorField');
import { MapGenerationService } from '../../application/services/MapGenerationService';

// 2. Error handlers globales
self.onerror = e => {
  console.error('[Worker] Error:', e);
  return false;
};

self.onunhandledrejection = e => {
  console.error('[Worker] Unhandled rejection:', e);
};

// 3. Handler principal
self.onmessage = async event => {
  const { type, params, id } = event.data;

  if (type === 'generate') {
    try {
      const service = new MapGenerationService();
      const result = await service.generate(params, (phase, pct) => {
        self.postMessage({ type: 'progress', id, phase, pct });
      });

      // Serializar Vector2 a plain objects
      const serialized = {
        roads: {
          main: result.map2D.roads.main.map(line => line.map(v => ({ x: v.x, y: v.y }))),
          // ...
        },
        buildings: result.buildings.map(b => ({
          id: b.id,
          footprint: b.footprint.map(v => ({ x: v.x, y: v.y })),
          // ...
        })),
      };

      self.postMessage({ type: 'done', id, ...serialized });
    } catch (error) {
      self.postMessage({ type: 'error', id, message: error.message });
    }
  }
};

// 4. Señal de ready (CRITICAL)
self.postMessage({ type: 'ready' });
```

---

## Message Protocol

### Input Messages

```typescript
// Iniciar generación
interface GenerateMessage {
  type: 'generate';
  params: GenerationParams;
  id: number; // Para correlacionar requests
}

// Cancelar generación
interface CancelMessage {
  type: 'cancel';
}

// Ping (testing)
interface PingMessage {
  type: 'ping';
  id: number;
}
```

### Output Messages

```typescript
// Worker listo para recibir mensajes
interface ReadyMessage {
  type: 'ready';
}

// Progreso
interface ProgressMessage {
  type: 'progress';
  id: number;
  phase: GenerationPhase;
  pct: number; // 0.0 to 1.0
}

// Completado
interface DoneMessage {
  type: 'done';
  id: number;
  map2D: SerializedMapData;
  buildings: SerializedBuildingData[];
}

// Error
interface ErrorMessage {
  type: 'error';
  id: number;
  message: string;
}
```

---

## Serialization

**Problem:** `Vector2` classes can't be passed through `postMessage` (only JSON-serializable data).

**Solution:** Serialize to plain objects before sending:

```typescript
// Worker: Vector2 → plain object
interface SerializedVector2 {
  x: number;
  y: number;
}

function serializeVector2(v: Vector2): SerializedVector2 {
  return { x: v.x, y: v.y };
}

// Main thread: plain object → Vector2
function deserializeVector2(data: { x: number; y: number }): Vector2 {
  return new Vector2(data.x, data.y);
}
```

---

## React Hook: useMapGeneration

```typescript
export function useMapGeneration() {
  const [status, setStatus] = useState<GenerationStatus>({ state: 'idle' });
  const workerRef = useRef<Worker | null>(null);
  const workerReadyRef = useRef(false);
  const pendingGenerateRef = useRef<GenerationParams | null>(null);

  // Setup worker and wait for ready
  useEffect(() => {
    const worker = new Worker(url, { type: 'module' });

    worker.onerror = e => {
      setStatus({ state: 'error', message: `${e.filename}:${e.lineno} - ${e.message}` });
    };

    worker.onmessage = event => {
      const data = event.data;

      switch (data.type) {
        case 'ready':
          workerReadyRef.current = true;
          if (pendingGenerateRef.current) {
            worker.postMessage({ type: 'generate', params: pendingGenerateRef.current });
            pendingGenerateRef.current = null;
          }
          break;
        case 'progress':
          setStatus({ state: 'generating', phase: data.phase, pct: data.pct });
          break;
        case 'done':
          setStatus({
            state: 'done',
            map2D: deserializeMapData(data.map2D),
            buildings: data.buildings,
          });
          break;
        case 'error':
          setStatus({ state: 'error', message: data.message });
          break;
      }
    };

    workerRef.current = worker;

    return () => {
      worker.terminate();
      workerRef.current = null;
      workerReadyRef.current = false;
    };
  }, []);

  const generate = useCallback((params: GenerationParams) => {
    setStatus({ state: 'generating', phase: 'coastline', pct: 0 });

    const worker = workerRef.current;
    if (!worker) {
      setStatus({ state: 'error', message: 'Worker not initialized' });
      return;
    }

    if (workerReadyRef.current) {
      worker.postMessage({ type: 'generate', params });
    } else {
      pendingGenerateRef.current = params;
    }
  }, []);

  return { status, generate, cancel };
}
```

---

## Debugging Guide

### 1. Worker no carga

**Síntoma**: No aparecen logs del worker en consola.

**Verificar**:

```typescript
// Worker: primer log
console.log('[Worker] === MODULE LOADED ===');

// Main thread: esperar ready
worker.onmessage = e => {
  if (e.data.type === 'ready') console.log('Worker ready!');
};
```

### 2. Worker no ejecuta onmessage

**Causa común**: Race condition - mensaje enviado antes de que el worker cargue.

**Fix**: Esperar `{ type: 'ready' }` antes de enviar mensajes.

### 3. Mensajes no llegan

**Causa**: Datos no serializables (clases, funciones).

**Fix**: Serializar a plain objects:

```typescript
// ❌ No
postMessage({ roads: vector2Array }); // Vector2[][]

// ✓ Sí
postMessage({ roads: vector2Array.map(line => line.map(v => ({ x: v.x, y: v.y }))) });
```

### 4. Ver el código compilado del worker

```bash
curl 'http://localhost:5173/packages/cities/src/infrastructure/workers/mapGenerator.worker.ts?worker_file&type=module'
```

### 5. Console filtering

Para ver solo logs del worker:

- DevTools > Console
- Filter: `[Worker]` o `[useMapGeneration]`

---

## Performance Considerations

### Why Web Worker?

La generación puede tomar varios segundos:

- Tensor field computation
- Streamline tracing (RK4 integration)
- Graph construction
- Polygon finding
- Building generation with attributes

Sin worker, la UI se congelaría completamente.

### Message Size Optimization

Worker messages usan structured clone algorithm (expensive for large data).

```typescript
// ❌ No: Enviar Vector2 instances
postMessage({ roads: roads }); // Vector2[][]

// ✓ Sí: Serializar primero
postMessage({ roads: serializeVector2ArrayOfArrays(roads) }); // {x, y}[][]
```

---

## Testing Workers

### Unit Tests (sin Worker)

Test the service directly:

```typescript
import { MapGenerationService } from './MapGenerationService';

test('generates deterministic cities', async () => {
  const service = new MapGenerationService();
  const result1 = await service.generate({ seed: 'test', width: 100, height: 100 });
  const result2 = await service.generate({ seed: 'test', width: 100, height: 100 });

  expect(result1.buildings.length).toBe(result2.buildings.length);
});
```

### Integration Tests (con Worker Mock)

Test the hook with a mock worker:

```typescript
// useMapGeneration.test.ts
const mockWorker = {
  postMessage: vi.fn(),
  onmessage: null as MessageHandler | null,
  onerror: null as ErrorHandler | null,
  terminate: vi.fn(),
};

vi.stubGlobal(
  'Worker',
  vi.fn(() => mockWorker),
);

const { result } = renderHook(() => useMapGeneration());

// Wait for worker to be ready
act(() => {
  mockWorker.onmessage?.({ data: { type: 'ready' } } as MessageEvent);
});

// Trigger generation
act(() => result.current.generate({ seed: 'test', width: 800, height: 600 }));

// Verify message sent
expect(mockWorker.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'generate' }));

// Simulate worker response
act(() => {
  mockWorker.onmessage?.({
    data: { type: 'done', map2D: mockMapData, buildings: [] },
  } as MessageEvent);
});

// Verify state updated
expect(result.current.status.state).toBe('done');
```

---

## Common Issues

### Issue: Worker logs not appearing

**Fix**: Verificar que:

1. `{ type: 'module' }` está en `new Worker(url, { type: 'module' })`
2. `vite.config.ts` tiene `worker: { format: 'es' }`
3. El worker envía `{ type: 'ready' }` al final

### Issue: postMessage fails silently

**Fix**: Serializar a JSON antes de enviar:

```typescript
postMessage(JSON.parse(JSON.stringify(data)));
```

### Issue: Worker sends ready but never responds

**Fix**: Verificar que el worker tiene `self.onmessage` asignado antes del `postMessage({ type: 'ready' })`.
