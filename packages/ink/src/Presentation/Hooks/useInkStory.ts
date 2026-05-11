import { useState, useEffect, useCallback } from 'react';
import { StoryEngineService } from '../../Application/Services/StoryEngineService';
import { InkJsAdapter } from '../../Infrastructure/Adapters/InkJsAdapter';
import type { StoryState } from '../../Domain/Entities/StoryState';

export interface UseInkStoryReturn {
  state: StoryState;
  isInitialized: boolean;
  continueStory: (maximally?: boolean) => void;
  makeChoice: (choiceId: string) => void;
  save: () => string;
  load: (savedJson: string) => void;
  reset: () => void;
  engine: StoryEngineService;
}

export function useInkStory(storyJson?: object): UseInkStoryReturn {
  const [service] = useState(() => new StoryEngineService(() => new InkJsAdapter()));
  const [state, setState] = useState<StoryState>(service.getState());
  const [initKey, setInitKey] = useState(0); // Forzar re-inicialización tras reset

  useEffect(() => {
    if (storyJson && !service.isInitialized()) {
      service.initialize(storyJson);
      // After initialization, immediately continue to get first content
      // This must be done synchronously before the first render
      const state = service.getState();
      if (state.canContinue) {
        service.continue({ maximally: false });
      }
      setState(service.getState());
    }
  }, [service, storyJson, initKey]);

  // Subscribe to changes
  useEffect(() => {
    const unsubscribe = service.subscribe({
      onStoryEvent: () => setState(service.getState()),
    });
    return unsubscribe;
  }, [service]);

  const continueStory = useCallback((maximally = true) => {
    service.continue({ maximally });
  }, [service]);

  const makeChoice = useCallback((choiceId: string) => {
    service.makeChoice(choiceId);
  }, [service]);

  const save = useCallback(() => service.save(), [service]);
  const load = useCallback((savedJson: string) => service.load(savedJson), [service]);
  const reset = useCallback(() => {
    service.reset();
    setInitKey(k => k + 1); // Forzar re-ejecución del useEffect de inicialización
  }, [service]);

  return {
    state,
    isInitialized: service.isInitialized(),
    continueStory,
    makeChoice,
    save,
    load,
    reset,
    engine: service,
  };
}
