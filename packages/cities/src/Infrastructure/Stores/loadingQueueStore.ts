/**
 * loadingQueueStore — Tracks async pre-processing tasks for the city view
 *
 * Each task has a name, user-friendly label, and progress (0–100).
 * The queue runs tasks sequentially; the UI subscribes to show
 * a loading overlay with current task name and progress bar.
 *
 * NOT persisted — resets on page reload.
 */
import { create } from 'zustand';

// ============================================================================
// Types
// ============================================================================

export interface LoadingTaskInfo {
  /** Internal identifier (e.g. 'cache-load', 'geometry-bake') */
  name: string;
  /** Human-readable label shown in the loading UI */
  userFriendlyName: string;
  /** Progress 0–100 */
  progress: number;
}

export interface LoadingQueueState {
  /** Whether the queue is actively processing */
  isRunning: boolean;
  /** The currently executing task, or null if idle */
  currentTask: LoadingTaskInfo | null;
  /** Tasks waiting in the queue */
  queuedTasks: LoadingTaskInfo[];

  // ─── Actions ──────────────────────────────────────────────────────────

  /** Set the currently executing task */
  setCurrentTask: (task: LoadingTaskInfo | null) => void;
  /** Update progress of a specific task by name */
  updateProgress: (name: string, progress: number) => void;
  /** Add a task to the end of the queue */
  enqueue: (task: LoadingTaskInfo) => void;
  /** Remove a specific task from the queue */
  dequeue: (name: string) => void;
  /** Clear all queued tasks */
  clearQueue: () => void;
  /** Set the running state */
  setRunning: (running: boolean) => void;
  /** Reset all state */
  reset: () => void;
}

// ============================================================================
// Store
// ============================================================================

export const useLoadingQueueStore = create<LoadingQueueState>(set => ({
  isRunning: false,
  currentTask: null,
  queuedTasks: [],

  setCurrentTask: task => set({ currentTask: task }),

  updateProgress: (name, progress) =>
    set(state => {
      // Update current task if it matches
      if (state.currentTask?.name === name) {
        return {
          currentTask: { ...state.currentTask, progress: Math.min(100, Math.max(0, progress)) },
        };
      }
      // Otherwise update queued task
      return {
        queuedTasks: state.queuedTasks.map(t =>
          t.name === name ? { ...t, progress: Math.min(100, Math.max(0, progress)) } : t,
        ),
      };
    }),

  enqueue: task =>
    set(state => ({
      queuedTasks: [...state.queuedTasks, { ...task, progress: task.progress ?? 0 }],
    })),

  dequeue: name =>
    set(state => ({
      queuedTasks: state.queuedTasks.filter(t => t.name !== name),
    })),

  clearQueue: () => set({ queuedTasks: [] }),

  setRunning: running => set({ isRunning: running }),

  reset: () =>
    set({
      isRunning: false,
      currentTask: null,
      queuedTasks: [],
    }),
}));
