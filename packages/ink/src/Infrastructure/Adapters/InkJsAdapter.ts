/**
 * InkJsAdapter — Adaptador con manejo completo de errores
 */

import { Story } from 'inkjs';
import type { IStoryEngine, ContinueOptions } from '../../Application/Ports/IStoryEngine';
import type { StoryState, Choice, StoryHistoryEntry, StoryError } from '../../Domain/Entities/StoryState';
import { createInitialState, isStoryEnded } from '../../Domain/Entities/StoryState';
import type { StoryEvent, IStoryObserver } from '../../Application/Ports/IStoryEngine';

export class InkJsAdapter implements IStoryEngine {
  private story: Story | null = null;
  private state: StoryState = createInitialState();
  private observers: Set<IStoryObserver> = new Set();

  initialize(storyJson: object): void {
    try {
      let jsonToParse = storyJson;
      
      if (typeof storyJson === 'string') {
        jsonToParse = JSON.parse(storyJson);
      }
      
      const jsonObj = jsonToParse as Record<string, unknown>;
      if (typeof jsonObj.inkVersion === 'number' && jsonObj.inkVersion < 21) {
        jsonObj.inkVersion = 21;
      }
      
      const jsonString = JSON.stringify(jsonObj);
      this.story = new Story(jsonString);
      this.updateState();
    } catch (error) {
      this.handleError('PARSE_ERROR', 'Failed to parse story JSON', error);
    }
  }

  continue(options?: ContinueOptions): void {
    if (!this.story) return;

    try {
      const maximally = options?.maximally ?? false;
      
      if (maximally) {
        let accumulatedText = this.state.currentText || '';
        
        while (this.story.canContinue) {
          const text = this.story.Continue();
          accumulatedText += text ?? '';
          if (this.story.currentChoices.length > 0) break;
        }
        
        this.addToHistory({
          text: accumulatedText,
          tags: this.story.currentTags ? [...this.story.currentTags] : [],
          timestamp: Date.now(),
        });
      } else {
        if (this.story.canContinue) {
          const text = this.story.Continue();
          this.addToHistory({
            text: text ?? '',
            tags: this.story.currentTags ? [...this.story.currentTags] : [],
            timestamp: Date.now(),
          });
        }
      }
      
      this.updateState();
      this.notifyObservers({ type: 'CONTINUE', text: this.state.currentText, tags: [...this.state.currentTags] });
      
      if (isStoryEnded(this.state)) {
        this.notifyObservers({ type: 'END' });
      }
    } catch (error) {
      this.handleError('RUNTIME_ERROR', 'Failed to continue story', error);
    }
  }

  makeChoice(choiceId: string): void {
    if (!this.story) return;

    try {
      const match = choiceId.match(/^choice-(\d+)$/);
      if (!match) {
        throw new Error(`Invalid choice ID: ${choiceId}`);
      }
      
      const index = parseInt(match[1], 10);
      if (index < 0 || index >= this.story.currentChoices.length) {
        throw new Error(`Choice ${index} out of range`);
      }
      
      const choiceText = this.story.currentChoices[index]?.text ?? '';
      this.story.ChooseChoiceIndex(index);
      
      this.notifyObservers({ type: 'CHOICE_MADE', choiceId, choiceText });
      this.continue({ maximally: true });
    } catch (error) {
      this.handleError('CHOICE_ERROR', `Failed choice ${choiceId}`, error);
    }
  }

  getState(): StoryState { return this.state; }
  canContinue(): boolean { return this.story?.canContinue ?? false; }
  getCurrentTags(): string[] { return this.story?.currentTags ? [...this.story.currentTags] : []; }

  getCurrentChoices(): Array<{ id: string; text: string; tags: string[] }> {
    if (!this.story) return [];
    return this.story.currentChoices.map((c, i) => ({
      id: `choice-${i}`,
      text: c.text,
      tags: (c as { tags?: string[] | null }).tags ? [...((c as { tags?: string[] | null }).tags ?? [])] : [],
    }));
  }

  private getAllVariables(): Record<string, unknown> {
    try {
      const vars: Record<string, unknown> = {};
      const vs = this.story?.variablesState;
      if (!vs) return vars;
      for (const key of Object.keys(vs)) {
        vars[key] = vs[key];
      }
      return vars;
    } catch {
      return {};
    }
  }

  save(): string {
    try {
      return this.story?.state.ToJson() ?? '{}';
    } catch (error) {
      this.handleError('STATE_ERROR', 'Failed to save', error);
      return '{}';
    }
  }

  load(savedState: string): void {
    try {
      this.story?.state.LoadJson(savedState);
      this.updateState();
    } catch (error) {
      this.handleError('STATE_ERROR', 'Failed to load', error);
    }
  }

  reset(): void {
    this.story = null;
    this.state = createInitialState();
  }

  isInitialized(): boolean { return this.story !== null; }

  subscribe(observer: IStoryObserver): () => void {
    this.observers.add(observer);
    return () => this.observers.delete(observer);
  }

  private updateState(): void {
    if (!this.story) {
      this.state = createInitialState();
      return;
    }
    this.state = {
      currentText: this.story.currentText ?? '',
      currentChoices: this.mapChoices(this.story.currentChoices as Array<{ text: string; tags?: string[] | null; index?: number }>),
      currentTags: this.story.currentTags ? [...this.story.currentTags] : [],
      canContinue: this.story.canContinue,
      history: this.state.history,
      hasError: this.state.hasError,
      error: this.state.error,
      isEnded: !this.story.canContinue && this.story.currentChoices.length === 0,
      variables: this.getAllVariables(),
    };
  }

  private mapChoices(inkChoices: Array<{ text: string; tags?: string[] | null; index?: number }>): Choice[] {
    return inkChoices.map((c, i) => ({
      id: `choice-${i}`,
      text: c.text,
      index: i,
      tags: c.tags ? [...c.tags] : [],
    }));
  }

  private addToHistory(entry: StoryHistoryEntry): void {
    this.state = { ...this.state, history: [...this.state.history, entry] };
  }

  private handleError(type: StoryError['type'], message: string, error: unknown): void {
    const original = error instanceof Error ? error : new Error(String(error));
    const storyError: StoryError = {
      type,
      message,
      recoverable: type === 'RUNTIME_ERROR',
      originalError: original,
    };
    this.state = { ...this.state, hasError: true, error: storyError };
    this.notifyObservers({ type: 'ERROR', error: storyError });
  }

  private notifyObservers(event: StoryEvent): void {
    this.observers.forEach(obs => {
      try { obs.onStoryEvent(event); } catch {}
    });
  }
}
