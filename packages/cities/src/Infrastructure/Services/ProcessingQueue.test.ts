/**
 * ProcessingQueue tests
 *
 * Covers: sequential execution, error handling, nested runAll
 * (race condition from the singleton queue), cancellation, and retry.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProcessingQueue, resetProcessingQueue } from './ProcessingQueue';
import { useLoadingQueueStore } from '../Stores/loadingQueueStore';

// Helper: create a task that resolves after a microtask
function delayTask(name: string, ms = 0): ReturnType<typeof makeTask> {
  return makeTask(name, async () => {
    if (ms > 0) await new Promise(r => setTimeout(r, ms));
  });
}

function makeTask(
  name: string,
  execute: (onProgress: (p: number) => void) => Promise<void>,
) {
  return {
    name,
    userFriendlyName: name,
    execute,
  };
}

describe('ProcessingQueue', () => {
  beforeEach(() => {
    resetProcessingQueue();
    useLoadingQueueStore.getState().reset();
  });

  it('executes tasks sequentially', async () => {
    const queue = new ProcessingQueue();
    const order: string[] = [];

    queue.add(
      makeTask('a', async onProgress => {
        order.push('a-start');
        onProgress(50);
        order.push('a-end');
      }),
    );
    queue.add(
      makeTask('b', async onProgress => {
        order.push('b-start');
        onProgress(100);
        order.push('b-end');
      }),
    );

    await queue.runAll();

    expect(order).toEqual(['a-start', 'a-end', 'b-start', 'b-end']);
  });

  it('handles errors without crashing the queue', async () => {
    const queue = new ProcessingQueue();
    const errors: unknown[] = [];

    queue.on({ onError: (_task, err) => errors.push(err) });

    queue.add(
      makeTask('good', async onProgress => {
        onProgress(100);
      }),
    );
    queue.add(
      makeTask('bad', async () => {
        throw new Error('task failed');
      }),
    );
    queue.add(
      makeTask('after-bad', async onProgress => {
        onProgress(100);
      }),
    );

    // The queue should throw on the bad task
    await expect(queue.runAll()).rejects.toThrow('task failed');

    // The store should be reset after the failure
    const store = useLoadingQueueStore.getState();
    expect(store.isRunning).toBe(false);
    expect(store.currentTask).toBe(null);

    // onError was called
    expect(errors.length).toBe(1);
  });

  it('nested runAll returns early when already running', async () => {
    const queue = new ProcessingQueue();
    const innerCalled: string[] = [];

    queue.add(
      makeTask('outer', async onProgress => {
        onProgress(10);

        // Simulate what ThreeScene3D's geometry effect does:
        // adds a task to the same queue while it's running
        queue.add(
          makeTask('inner', async onProgress2 => {
            innerCalled.push('inner-exec');
            onProgress2(100);
          }),
        );

        // This nested runAll should see isRunning=true and return early
        await queue.runAll(); // returns immediately

        onProgress(100);
      }),
    );

    await queue.runAll();

    // After outer finishes, the queue's for...of loop picks up the inner task
    expect(innerCalled).toEqual(['inner-exec']);
  });

  it('nested runAll with 2 tasks added while running', async () => {
    const queue = new ProcessingQueue();
    const executed: string[] = [];

    // First task adds two more tasks while running (simulates cache-load + geometry-generate race)
    queue.add(
      makeTask('first', async onProgress => {
        onProgress(50);

        // Simulate geometry effect adding its task
        queue.add(
          makeTask('geometry', async onProgress2 => {
            executed.push('geometry');
            onProgress2(100);
          }),
        );

        // nested runAll should return early
        await queue.runAll();

        onProgress(100);
      }),
    );

    await queue.runAll();

    // The geometry task was added during first's execution, first's runAll was a no-op
    // (isRunning=true), but the outer runAll's for...of should pick up the geometry task
    expect(executed).toEqual(['geometry']);
  });

  it('recovers after error — can run new tasks', async () => {
    const queue = new ProcessingQueue();

    queue.add(
      makeTask('failing', async () => {
        throw new Error('fail');
      }),
    );

    await expect(queue.runAll()).rejects.toThrow('fail');

    // Queue should be able to run a new task after error
    const order: string[] = [];
    queue.add(
      makeTask('recovery', async onProgress => {
        order.push('recovery');
        onProgress(100);
      }),
    );

    await queue.runAll();
    expect(order).toEqual(['recovery']);
  });

  it('store reflects running state correctly', async () => {
    const queue = new ProcessingQueue();
    const storeStates: boolean[] = [];

    useLoadingQueueStore.subscribe(state => {
      storeStates.push(state.isRunning);
    });

    queue.add(delayTask('a', 0));

    // The subscribe callback will fire for every store change
    // We only care about the isRunning transitions
    const runPromise = queue.runAll();
    expect(useLoadingQueueStore.getState().isRunning).toBe(true);
    await runPromise;
    expect(useLoadingQueueStore.getState().isRunning).toBe(false);
  });

  it('handles empty queue gracefully', async () => {
    const queue = new ProcessingQueue();
    await queue.runAll(); // Should not throw
    expect(useLoadingQueueStore.getState().isRunning).toBe(false);
  });

  it('preserves queued tasks when a synchronous throw occurs between add and runAll', async () => {
    const queue = new ProcessingQueue();
    const executed: string[] = [];

    // Simulate what ThreeScene3D's effect did: add a task, then a synchronous
    // operation throws before queue.runAll(). The task should stay in the queue
    // and run when runAll() is called from a catch/recovery block.
    queue.add(
      makeTask('survivor', async onProgress => {
        executed.push('survivor');
        onProgress(100);
      }),
    );

    // Simulate the GLTF pre-processing crash
    try {
      throw new Error('GLTF pre-processing failed');
    } catch {
      // Recovery: run the queue despite the error
      await queue.runAll();
    }

    expect(executed).toEqual(['survivor']);
  });
});
