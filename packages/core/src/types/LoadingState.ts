export type LoadingState = 'idle' | 'fetching' | 'compiling' | 'loading' | 'ready' | 'error';

export interface LoadingProgress {
  state: LoadingState;
  progress: number;
  message?: string;
  appName?: string;
  error?: string;
}

export interface WindowLoading extends LoadingProgress {
  windowId: string;
}
