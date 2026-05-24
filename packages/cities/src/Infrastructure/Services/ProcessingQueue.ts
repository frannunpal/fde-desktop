/**
 * ProcessingQueue — Sequential async task queue with progress tracking
 *
 * Runs tasks one at a time. Each task exposes name, userFriendlyName,
 * and an execute callback that receives onProgress (0–100) and an
 * optional AbortSignal for cancellation.
 *
 * Progress flows to loadingQueueStore so the UI can subscribe.
 *
 * Designed for pre-processing tasks that should run before the city
 * is displayed: cache loading, geometry generation, data computation.
 */
import { useLoadingQueueStore } from '../Stores/loadingQueueStore';
import type { LoadingTaskInfo } from '../Stores/loadingQueueStore';

// ============================================================================
// Types
// ============================================================================

export interface TaskDefinition {
  /** Internal identifier (must be unique) */
  name: string;
  /** Human-readable label shown in loading UI */
  userFriendlyName: string;
  /**
   * Execute the task.
   * @param onProgress — call with 0–100 to report progress
   * @param signal — AbortSignal for cancellation
   */
  execute: (onProgress: (progress: number) => void, signal?: AbortSignal) => Promise<void>;
}

export interface QueueEventHandlers {
  onTaskStart?: (task: TaskDefinition) => void;
  onTaskProgress?: (task: TaskDefinition, progress: number) => void;
  onTaskComplete?: (task: TaskDefinition) => void;
  onAllComplete?: () => void;
  onError?: (task: TaskDefinition, error: unknown) => void;
}

// ============================================================================
// ProcessingQueue
// ============================================================================

export class ProcessingQueue {
  private tasks: TaskDefinition[] = [];
  private abortController: AbortController | null = null;
  private handlers: QueueEventHandlers = {};

  /** Add a task to the end of the queue */
  add(task: TaskDefinition): void {
    this.tasks.push(task);
    // Also enqueue in the store so the UI can show queued items
    const store = useLoadingQueueStore.getState();
    store.enqueue({
      name: task.name,
      userFriendlyName: task.userFriendlyName,
      progress: 0,
    });
  }

  /** Register event handlers */
  on(handlers: QueueEventHandlers): void {
    this.handlers = { ...this.handlers, ...handlers };
  }

  /** Check if the queue is currently running */
  get isRunning(): boolean {
    return useLoadingQueueStore.getState().isRunning;
  }

  /** Run all queued tasks sequentially */
  async runAll(): Promise<void> {
    if (this.isRunning || this.tasks.length === 0) return;

    this.abortController = new AbortController();
    const signal = this.abortController.signal;
    const store = useLoadingQueueStore.getState();

    store.setRunning(true);

    try {
      for (const task of this.tasks) {
        if (signal.aborted) break;

        // Mark as current
        const taskInfo: LoadingTaskInfo = {
          name: task.name,
          userFriendlyName: task.userFriendlyName,
          progress: 0,
        };
        store.setCurrentTask(taskInfo);
        store.dequeue(task.name);
        this.handlers.onTaskStart?.(task);

        try {
          const onProgress = (progress: number) => {
            if (signal.aborted) return;
            store.updateProgress(task.name, progress);
            this.handlers.onTaskProgress?.(task, progress);
          };

          await task.execute(onProgress, signal);

          if (!signal.aborted) {
            store.updateProgress(task.name, 100);
            this.handlers.onTaskComplete?.(task);
          }
        } catch (err) {
          this.handlers.onError?.(task, err);
          // Don't swallow errors — re-throw
          throw err;
        }
      }
    } finally {
      store.setCurrentTask(null);
      store.setRunning(false);
      if (!signal.aborted) {
        this.handlers.onAllComplete?.();
      }
      this.tasks = [];
      this.abortController = null;
    }
  }

  /** Cancel all queued and running tasks */
  cancel(): void {
    this.abortController?.abort();
    this.abortController = null;
    const store = useLoadingQueueStore.getState();
    store.reset();
    this.tasks = [];
  }
}

// ============================================================================
// Singleton
// ============================================================================

let instance: ProcessingQueue | null = null;

/** Get or create the singleton processing queue */
export function getProcessingQueue(): ProcessingQueue {
  if (!instance) {
    instance = new ProcessingQueue();
  }
  return instance;
}

/** Reset the singleton (for testing) */
export function resetProcessingQueue(): void {
  instance?.cancel();
  instance = null;
}
