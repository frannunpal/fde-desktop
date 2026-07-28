---
title: Cities — ProcessingQueue (Async Task Queue)
created: 2026-07-25
updated: 2026-07-25
type: concept
tags: [cities, processing-queue, async, tasks, geometry, cache, singleton]
sources:
  [
    packages/cities/src/Infrastructure/Services/ProcessingQueue.ts,
    packages/cities/src/Infrastructure/Stores/loadingQueueStore.ts,
    packages/cities/src/Presentation/Components/ThreeMap/ThreeScene3D.tsx,
  ]
---

# Cities — ProcessingQueue (Async Task Queue)

Cola secuencial singleton para tareas async de pre-procesamiento antes de renderizar la ciudad. Ejecuta tareas una a una, con progreso trackeado vía `loadingQueueStore` y feedback visual en el `LoadingOverlay`.

---

## Singleton Pattern

```ts
let instance: ProcessingQueue | null = null;

export function getProcessingQueue(): ProcessingQueue {
  if (!instance) instance = new ProcessingQueue();
  return instance;
}

export function resetProcessingQueue(): void {
  instance?.cancel();
  instance = null;
}
```

**Singleton compartido** entre múltiples `useEffect` en `ThreeScene3D` — ambos efectos 13 (geometry) y 19 (cache-load) comparten la misma instancia.

---

## Tareas

Dos tareas principales gestionadas por la cola:

| Tarea | Nombre interno | userFriendlyName | Efecto | Origen |
|-------|---------------|------------------|--------|--------|
| Cache load | `cache-load` | "Loading city from cache..." | Intenta cargar GLTF de IndexedDB | Effect 19 |
| Geometry build | `geometry-generate` | "Building city geometry..." | Construye geometría Three.js | Effect 13 |

### Flow

```
1. Mount → Effect 19: queue.add('cache-load'), queue.runAll()
                     → cache-load se ejecuta
                     → GLTF cache hit? sí → setSceneGroup(gltfGroup)
                                        no → isCityReady=false

2. Generation complete → Effect 13: queue.add('geometry-generate'), queue.runAll()
                     → geometry-generate se ejecuta
                     → convertToThreeScene() → setSceneGroup()
                     → isCityReady = true
```

---

## Store Integration

La cola escribe a `loadingQueueStore` para feedback visual:

```ts
interface LoadingQueueState {
  isRunning: boolean;
  currentTask: LoadingTaskInfo | null;
  queuedTasks: LoadingTaskInfo[];
}

interface LoadingTaskInfo {
  name: string;
  userFriendlyName: string;
  progress: number; // 0–100
}
```

El `LoadingOverlay` en `ThreeScene3D` se suscribe a `useLoadingQueueStore` para mostrar el nombre de la tarea actual y su barra de progreso.

---

## Task Lifecycle

```ts
for (const task of this.tasks) {
  // 1. Marcar como current
  store.setCurrentTask({ name, userFriendlyName, progress: 0 });
  store.dequeue(task.name);

  // 2. Ejecutar con onProgress callback
  const onProgress = (progress: number) => {
    store.updateProgress(task.name, progress);
  };
  await task.execute(onProgress, signal);

  // 3. Marcar completo
  store.updateProgress(task.name, 100);
}

// 4. Finalizar
store.setRunning(false);
this.tasks = [];
```

---

## Race Condition (Nested runAll)

Dos efectos comparten el singleton → ambos llaman a `queue.runAll()`. El primero que llega setea `isRunning=true` → el segundo hace early return.

**Escenario:**
```
Effect 19: queue.add('cache-load'), queue.runAll()  → isRunning=true
Effect 13: queue.add('geometry-generate'), queue.runAll() → isRunning=true → EARLY RETURN
```

La tarea `geometry-generate` se añade a la cola pero `runAll()` retorna inmediatamente. La tarea se procesa cuando el `for...of` de cache-load termina y el loop recoge nuevas tareas añadidas durante la ejecución.

**Pitfall:** Si cache-load falla, `this.tasks = []` en `finally` limpia TODAS las tareas (incluyendo `geometry-generate` que se añadió después). Esto se mitiga porque actualmente cache-load NO carga GLTF — solo retorna sin setear `sceneGroup`.

---

## Error Handling

```ts
try {
  await task.execute(onProgress, signal);
} catch (err) {
  this.handlers.onError?.(task, err);
  throw err; // Re-throw → the for...of loop aborts
}
```

Si una tarea falla, la cola aborta. `geometryEnqueuedRef` se resetea en el catch del task execute, permitiendo reintento manual vía botón Retry en la UI.

---

## GLTF Cache Status

**Actualmente DESHABILITADO.** El `cache-load` no carga GLTF:

```ts
if (entry?.gltfBuffer) {
  // GLTF cache is currently disabled.
  // Always rebuild geometry from scratch via the geometry-generate task.
  onProgress(100);
  return;
}
```

Motivos:
1. GLTF export no preserva vertex attributes (buildingId, buildingHeight)
2. Race condition con geometry-generate en el singleton
3. GLTF corruptos causaban "todo blanco" (sin geometría visible)

El GLTF cache write sigue funcionando para uso futuro.

---

## Tests

`ProcessingQueue.test.ts` (8 tests) cubre:
- Ejecución secuencial
- Error handling sin crash
- Nested runAll (race condition)
- Recuperación post-error
- Estado del store (isRunning, currentTask)
- Cola vacía
- Preservación de tareas tras throw síncrono (simula GLTF pre-processing crash antes de runAll)

---

## Key Files

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| `ProcessingQueue.ts` | 160 | Implementación de la cola |
| `loadingQueueStore.ts` | 98 | Zustand store para UI feedback |
| `ThreeScene3D.tsx` | 775 | Orquestador que usa la cola en effects 13 y 19 |

---

## Related

- [[cities-threejs-architecture]] — Donde se integra la cola en ThreeScene3D
- [[cities-threejs-rendering]] — Geometría construida por geometry-generate
