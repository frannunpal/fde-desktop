/**
 * StoryState — Entidad de dominio para el estado de narrativa
 * Con soporte para: tags (#), errores, historial completo
 */

export interface Choice {
  readonly id: string;
  readonly text: string;
  readonly index: number;
  readonly tags?: ReadonlyArray<string>;
}

export interface StoryHistoryEntry {
  readonly text: string;
  readonly choices?: ReadonlyArray<Choice>;
  readonly selectedChoiceId?: string;
  readonly tags?: ReadonlyArray<string>;
  readonly timestamp: number;
}

export interface StoryError {
  readonly type: 'PARSE_ERROR' | 'RUNTIME_ERROR' | 'CHOICE_ERROR' | 'STATE_ERROR';
  readonly message: string;
  readonly recoverable: boolean;
  readonly originalError?: Error;
}

export interface StoryState {
  readonly currentText: string;
  readonly currentChoices: ReadonlyArray<Choice>;
  readonly currentTags: ReadonlyArray<string>;
  readonly canContinue: boolean;
  readonly history: ReadonlyArray<StoryHistoryEntry>;
  readonly hasError: boolean;
  readonly error?: StoryError;
  readonly isEnded: boolean;
  readonly variables?: Record<string, unknown>;
}

export const createInitialState = (): StoryState => ({
  currentText: '',
  currentChoices: [],
  currentTags: [],
  canContinue: false,
  history: [],
  hasError: false,
  isEnded: false,
});

export const isStoryEnded = (state: StoryState): boolean => {
  return !state.canContinue && state.currentChoices.length === 0 && !state.hasError;
};

export const createErrorState = (
  type: StoryError['type'],
  message: string,
  originalError?: Error,
  previousState?: StoryState
): StoryState => ({
  ...(previousState ?? createInitialState()),
  hasError: true,
  error: {
    type,
    message,
    recoverable: type === 'RUNTIME_ERROR',
    originalError,
  },
});
