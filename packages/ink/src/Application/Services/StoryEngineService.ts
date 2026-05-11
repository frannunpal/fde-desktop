/**
 * StoryEngineService — Servicio de aplicación con observer pattern
 */

import type { IStoryEngine, IStoryObserver } from '../Ports/IStoryEngine';
import type { StoryState } from '../../Domain/Entities/StoryState';
import { createInitialState } from '../../Domain/Entities/StoryState';

export class StoryEngineService {
  private engine: IStoryEngine | null = null;
  private observers: Set<IStoryObserver> = new Set();
  private stateCache: StoryState = createInitialState();
  private engineFactory: () => IStoryEngine;

  constructor(engineFactory: () => IStoryEngine) {
    this.engineFactory = engineFactory;
  }

  initialize(storyJson: object): void {
    this.engine = this.engineFactory();
    // Conectar todos los observers acumulados al nuevo engine
    const engine = this.engine;
    this.observers.forEach(obs => engine.subscribe(obs));
    this.engine.initialize(storyJson);
    this.updateCache();
  }

  getState(): StoryState {
    return this.stateCache;
  }

  continue(options?: { maximally?: boolean }): void {
    this.engine?.continue(options);
    this.updateCache();
  }

  makeChoice(choiceId: string): void {
    this.engine?.makeChoice(choiceId);
    this.updateCache();
  }

  save(): string {
    return this.engine?.save() ?? '{}';
  }

  load(savedState: string): void {
    this.engine?.load(savedState);
    this.updateCache();
  }

  isInitialized(): boolean {
    return this.engine?.isInitialized() ?? false;
  }

  reset(): void {
    this.engine?.reset();
    this.stateCache = createInitialState();
  }

  subscribe(observer: IStoryObserver): () => void {
    this.observers.add(observer);
    // Si el engine ya existe, conectar el observer directamente
    this.engine?.subscribe(observer);
    return () => {
      this.observers.delete(observer);
    };
  }

  private updateCache(): void {
    if (this.engine) {
      this.stateCache = this.engine.getState();
    }
  }
}
