/**
 * IStoryEngine — Puerto para inkjs
 */

import type { StoryError } from '../../Domain/Entities/StoryState';

export interface ContinueOptions {
  maximally?: boolean;
}

export interface IStoryEngine {
  initialize(storyJson: object): void;
  isInitialized(): boolean;
  reset(): void;
  
  continue(options?: ContinueOptions): void;
  makeChoice(choiceId: string): void;
  
  getState(): import('../../Domain/Entities/StoryState').StoryState;
  canContinue(): boolean;
  getCurrentTags(): string[];
  getCurrentChoices(): Array<{ id: string; text: string; tags: string[] }>;
  
  save(): string;
  load(savedState: string): void;
  
  subscribe(observer: IStoryObserver): () => void;
}

export type StoryEvent = 
  | { type: 'CONTINUE'; text: string; tags: string[] }
  | { type: 'CHOICE_MADE'; choiceId: string; choiceText: string }
  | { type: 'ERROR'; error: StoryError }
  | { type: 'END' };

export interface IStoryObserver {
  onStoryEvent(event: StoryEvent): void;
}
