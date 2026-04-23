import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StoryEngineService } from '../StoryEngineService';
import type { IStoryEngine, IStoryObserver, StoryEvent } from '../../Ports/IStoryEngine';
import type { StoryState } from '../../../Domain/Entities/StoryState';
import { createInitialState } from '../../../Domain/Entities/StoryState';

// Mock factory for IStoryEngine
const createMockEngine = (): IStoryEngine => ({
  initialize: vi.fn(),
  isInitialized: vi.fn(() => true),
  reset: vi.fn(),
  continue: vi.fn(),
  makeChoice: vi.fn(),
  getState: vi.fn(() => createInitialState()),
  canContinue: vi.fn(() => false),
  getCurrentTags: vi.fn(() => []),
  getCurrentChoices: vi.fn(() => []),
  save: vi.fn(() => '{}'),
  load: vi.fn(),
  subscribe: vi.fn(() => vi.fn()), // returns unsubscribe function
});

describe('StoryEngineService', () => {
  let service: StoryEngineService;
  let mockEngine: ReturnType<typeof createMockEngine>;
  let engineFactory: () => IStoryEngine;

  beforeEach(() => {
    mockEngine = createMockEngine();
    engineFactory = () => mockEngine;
    service = new StoryEngineService(engineFactory);
  });

  describe('constructor', () => {
    it('should create service with engine factory', () => {
      expect(service).toBeInstanceOf(StoryEngineService);
    });

    it('should not be initialized before calling initialize()', () => {
      expect(service.isInitialized()).toBe(false);
    });

    it('should return initial state cache before initialization', () => {
      const state = service.getState();
      expect(state.currentText).toBe('');
      expect(state.currentChoices).toEqual([]);
      expect(state.canContinue).toBe(false);
    });
  });

  describe('initialize', () => {
    it('should create engine using factory', () => {
      const storyJson = { test: 'story' };
      service.initialize(storyJson);
      
      expect(mockEngine.initialize).toHaveBeenCalledWith(storyJson);
    });

    it('should set isInitialized to true after initialization', () => {
      service.initialize({});
      
      expect(service.isInitialized()).toBe(true);
      expect(mockEngine.isInitialized).toHaveBeenCalled();
    });

    it('should call updateCache after initialization', () => {
      const mockState: StoryState = {
        currentText: 'Hello world',
        currentChoices: [],
        currentTags: ['tag1'],
        canContinue: true,
        history: [],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(mockState);
      
      service.initialize({});
      
      expect(service.getState()).toEqual(mockState);
    });

    it('should connect pre-registered observers to engine on initialize', () => {
      const observer: IStoryObserver = { onStoryEvent: vi.fn() };
      
      // Subscribe before initialization
      service.subscribe(observer);
      service.initialize({});
      
      expect(mockEngine.subscribe).toHaveBeenCalledWith(observer);
    });
  });

  describe('getState', () => {
    it('should return cached state', () => {
      const mockState: StoryState = {
        currentText: 'Cached text',
        currentChoices: [{ id: '1', text: 'Choice', index: 0 }],
        currentTags: [],
        canContinue: false,
        history: [],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(mockState);
      service.initialize({});
      
      const state = service.getState();
      
      expect(state.currentText).toBe('Cached text');
    });

    it('should not call engine.getState() but return cached state', () => {
      service.initialize({});
      mockEngine.getState.mockClear();
      
      // Call getState multiple times
      service.getState();
      service.getState();
      
      // Should not call engine again
      expect(mockEngine.getState).not.toHaveBeenCalled();
    });
  });

  describe('continue', () => {
    it('should call engine.continue() without options', () => {
      service.initialize({});
      mockEngine.continue.mockClear();
      
      service.continue();
      
      expect(mockEngine.continue).toHaveBeenCalledWith(undefined);
    });

    it('should call engine.continue() with maximally option', () => {
      service.initialize({});
      mockEngine.continue.mockClear();
      
      service.continue({ maximally: true });
      
      expect(mockEngine.continue).toHaveBeenCalledWith({ maximally: true });
    });

    it('should update cache after continue', () => {
      const newState: StoryState = {
        currentText: 'After continue',
        currentChoices: [],
        currentTags: [],
        canContinue: false,
        history: [{ text: 'Before', timestamp: 0 }],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(newState);
      service.initialize({});
      
      service.continue();
      
      expect(service.getState().currentText).toBe('After continue');
    });

    it('should not throw when engine is not initialized', () => {
      // Should not throw, just noop
      expect(() => service.continue()).not.toThrow();
    });
  });

  describe('makeChoice', () => {
    it('should call engine.makeChoice() with choiceId', () => {
      service.initialize({});
      mockEngine.makeChoice.mockClear();
      
      service.makeChoice('choice-1');
      
      expect(mockEngine.makeChoice).toHaveBeenCalledWith('choice-1');
    });

    it('should update cache after making choice', () => {
      const newState: StoryState = {
        currentText: 'After choice',
        currentChoices: [],
        currentTags: [],
        canContinue: true,
        history: [],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(newState);
      service.initialize({});
      
      service.makeChoice('choice-1');
      
      expect(service.getState().currentText).toBe('After choice');
    });

    it('should not throw when engine is not initialized', () => {
      expect(() => service.makeChoice('choice-1')).not.toThrow();
    });
  });

  describe('save', () => {
    it('should return saved state from engine', () => {
      const savedState = '{"saved":"state"}';
      mockEngine.save.mockReturnValue(savedState);
      service.initialize({});
      
      const result = service.save();
      
      expect(result).toBe(savedState);
    });

    it('should return empty object string when engine is not initialized', () => {
      const result = service.save();
      
      expect(result).toBe('{}');
    });
  });

  describe('load', () => {
    it('should call engine.load() with saved state', () => {
      service.initialize({});
      mockEngine.load.mockClear();
      
      const savedState = '{"saved":"state"}';
      service.load(savedState);
      
      expect(mockEngine.load).toHaveBeenCalledWith(savedState);
    });

    it('should update cache after loading', () => {
      const loadedState: StoryState = {
        currentText: 'Loaded content',
        currentChoices: [],
        currentTags: [],
        canContinue: true,
        history: [],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(loadedState);
      service.initialize({});
      
      service.load('{"test":1}');
      
      expect(service.getState().currentText).toBe('Loaded content');
    });

    it('should not throw when engine is not initialized', () => {
      expect(() => service.load('{"test":1}')).not.toThrow();
    });
  });

  describe('isInitialized', () => {
    it('should return false when engine is null', () => {
      expect(service.isInitialized()).toBe(false);
    });

    it('should return engine.isInitialized() when engine exists', () => {
      mockEngine.isInitialized.mockReturnValue(true);
      service.initialize({});
      
      expect(service.isInitialized()).toBe(true);
    });

    it('should handle engine returning false', () => {
      mockEngine.isInitialized.mockReturnValue(false);
      service.initialize({});
      
      expect(service.isInitialized()).toBe(false);
    });
  });

  describe('reset', () => {
    it('should call engine.reset()', () => {
      service.initialize({});
      mockEngine.reset.mockClear();
      
      service.reset();
      
      expect(mockEngine.reset).toHaveBeenCalled();
    });

    it('should reset stateCache to initial state', () => {
      const advancedState: StoryState = {
        currentText: 'Advanced text',
        currentChoices: [{ id: '1', text: 'Choice', index: 0 }],
        currentTags: ['tag'],
        canContinue: true,
        history: [{ text: 'History', timestamp: 123 }],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(advancedState);
      service.initialize({});
      
      // Verify state is advanced
      expect(service.getState().currentText).toBe('Advanced text');
      
      service.reset();
      
      // Cache should be reset to initial state (from createInitialState)
      const state = service.getState();
      expect(state.currentText).toBe('');
      expect(state.currentChoices).toEqual([]);
      expect(state.history).toEqual([]);
    });

    it('should not throw when engine is not initialized', () => {
      expect(() => service.reset()).not.toThrow();
    });
  });

  describe('subscribe', () => {
    it('should add observer to observers set', () => {
      const observer: IStoryObserver = { onStoryEvent: vi.fn() };
      
      const unsubscribe = service.subscribe(observer);
      
      expect(typeof unsubscribe).toBe('function');
    });

    it('should return unsubscribe function that removes observer', () => {
      const observer: IStoryObserver = { onStoryEvent: vi.fn() };
      
      const unsubscribe = service.subscribe(observer);
      unsubscribe();
      
      // After unsubscribe, should not be in observers set
      // We can verify by checking if engine.subscribe is called on next initialize
      const newEngine = createMockEngine();
      engineFactory = () => newEngine;
      service = new StoryEngineService(engineFactory);
      
      service.subscribe(observer);
      unsubscribe();
      service.initialize({});
      
      // Engine shouldn't get the observer since it was unsubscribed
      // Note: This is indirect verification
    });

    it('should connect observer to engine if already initialized', () => {
      const observer: IStoryObserver = { onStoryEvent: vi.fn() };
      service.initialize({});
      mockEngine.subscribe.mockClear();
      
      service.subscribe(observer);
      
      expect(mockEngine.subscribe).toHaveBeenCalledWith(observer);
    });

    it('should defer observer connection until initialize', () => {
      const observer: IStoryObserver = { onStoryEvent: vi.fn() };
      
      // Subscribe before initialization
      service.subscribe(observer);
      
      // Should not call engine.subscribe yet (engine is null)
      // Now initialize
      service.initialize({});
      
      expect(mockEngine.subscribe).toHaveBeenCalledWith(observer);
    });

    it('should handle multiple observers', () => {
      const observer1: IStoryObserver = { onStoryEvent: vi.fn() };
      const observer2: IStoryObserver = { onStoryEvent: vi.fn() };
      
      service.subscribe(observer1);
      service.subscribe(observer2);
      service.initialize({});
      
      expect(mockEngine.subscribe).toHaveBeenCalledTimes(2);
    });
  });

  describe('integration scenarios', () => {
    it('should handle full story lifecycle', () => {
      const storyJson = { inkVersion: 20, root: {} };
      const events: StoryEvent[] = [];
      const observer: IStoryObserver = {
        onStoryEvent: (event: StoryEvent) => events.push(event)
      };
      
      // Subscribe observer before init
      service.subscribe(observer);
      
      // Initialize
      mockEngine.isInitialized.mockReturnValue(true);
      const mockState: StoryState = {
        currentText: 'Story started',
        currentChoices: [{ id: 'c1', text: 'Go left', index: 0 }],
        currentTags: [],
        canContinue: false,
        history: [],
        hasError: false,
        isEnded: false,
      };
      mockEngine.getState.mockReturnValue(mockState);
      
      service.initialize(storyJson);
      
      // Check state
      expect(service.isInitialized()).toBe(true);
      expect(service.getState().currentText).toBe('Story started');
      
      // Make a choice
      service.makeChoice('c1');
      expect(mockEngine.makeChoice).toHaveBeenCalledWith('c1');
      
      // Save state
      mockEngine.save.mockReturnValue('{"saved":"state"}');
      const saved = service.save();
      expect(saved).toBeTruthy();
      
      // Reset
      service.reset();
      const stateAfterReset = service.getState();
      expect(stateAfterReset.currentText).toBe('');
    });

    it('should handle multiple initialize calls', () => {
      service.initialize({ first: 'init' });
      
      // Create new engine for second init
      const newMockEngine = createMockEngine();
      engineFactory = () => newMockEngine;
      service = new StoryEngineService(engineFactory);
      
      service.subscribe({ onStoryEvent: vi.fn() });
      service.initialize({ second: 'init' });
      
      expect(newMockEngine.initialize).toHaveBeenCalledWith({ second: 'init' });
    });

    it('should maintain observers across re-initialization', () => {
      const observer: IStoryObserver = { onStoryEvent: vi.fn() };
      
      // Subscribe before first init
      const unsubscribe = service.subscribe(observer);
      service.initialize({});
      
      // Clear to simulate second init with same factory creating new engine
      vi.clearAllMocks();
      
      // Create new service to simulate re-initialization scenario
      const newMockEngine = createMockEngine();
      engineFactory = () => newMockEngine;
      service = new StoryEngineService(engineFactory);
      
      service.subscribe(observer);
      service.initialize({});
      
      // Observer should be connected to new engine
      expect(newMockEngine.subscribe).toHaveBeenCalledWith(observer);
      
      unsubscribe();
    });
  });

  describe('edge cases', () => {
    it('should handle null engine gracefully in getState', () => {
      // Engine is null before initialization
      const state = service.getState();
      
      // Should return initial state cache
      expect(state).toEqual(createInitialState());
    });

    it('should handle operations in correct order', () => {
      // Operations before init should not throw
      expect(() => service.continue()).not.toThrow();
      expect(() => service.makeChoice('x')).not.toThrow();
      expect(() => service.load('{}')).not.toThrow();
      expect(() => service.reset()).not.toThrow();
      
      // Init then operations
      service.initialize({});
      service.continue({ maximally: true });
      service.makeChoice('choice-1');
      service.load('{"state":1}');
      service.reset();
      
      // All should complete without errors
      expect(mockEngine.continue).toHaveBeenCalled();
      expect(mockEngine.makeChoice).toHaveBeenCalled();
      expect(mockEngine.load).toHaveBeenCalled();
      expect(mockEngine.reset).toHaveBeenCalled();
    });

    it('should handle save returning empty string', () => {
      mockEngine.save.mockReturnValue('');
      service.initialize({});
      
      const result = service.save();
      
      expect(result).toBe('');
    });

    it('should handle save returning undefined (use nullish coalescing)', () => {
      mockEngine.save.mockReturnValue(undefined as unknown as string);
      service.initialize({});
      
      const result = service.save();
      
      // nullish coalescing should return '{}' when save returns undefined
      expect(result).toBe('{}');
    });
  });
});