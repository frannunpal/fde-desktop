import { describe, it, expect, beforeEach } from 'vitest';
import { resolve } from 'path';
import { readFileSync } from 'fs';
import { InkJsAdapter } from '../InkJsAdapter';

// Cargar el fixture compatible (inkVersion: 21)
import testStoryJson from '../../../Assets/Ink/TheInterceptFixed.json';

describe('InkJsAdapter', () => {
  let adapter: InkJsAdapter;

  beforeEach(() => {
    adapter = new InkJsAdapter();
  });

  describe('initialization', () => {
    it('should initialize with real story', () => {
      adapter.initialize(testStoryJson);
      expect(adapter.isInitialized()).toBe(true);
    });

    it('should have valid state after init', () => {
      adapter.initialize(testStoryJson);
      const state = adapter.getState();
      expect(state).toBeDefined();
      expect(state.hasError).toBe(false);
    });
  });

  describe('story progression', () => {
    it('should continue story and get text', () => {
      adapter.initialize(testStoryJson);
      adapter.continue();
      const state = adapter.getState();
      expect(typeof state.currentText).toBe('string');
    });

    it('should continue maximally and update history', () => {
      adapter.initialize(testStoryJson);
      const before = adapter.getState().history.length;
      adapter.continue({ maximally: true });
      const after = adapter.getState().history.length;
      expect(after).toBeGreaterThanOrEqual(before);
    });

    it('should track canContinue correctly', () => {
      adapter.initialize(testStoryJson);
      const can = adapter.canContinue();
      expect(typeof can).toBe('boolean');
    });
  });

  describe('choices', () => {
    it('should get choices in proper format', () => {
      adapter.initialize(testStoryJson);
      adapter.continue({ maximally: true });
      const choices = adapter.getCurrentChoices();
      expect(Array.isArray(choices)).toBe(true);
      
      if (choices.length > 0) {
        expect(choices[0]).toHaveProperty('id');
        expect(choices[0]).toHaveProperty('text');
        expect(typeof choices[0].text).toBe('string');
      }
    });

    it('should handle invalid choice ID', () => {
      adapter.initialize(testStoryJson);
      adapter.continue(); // First need to have some story state
      adapter.makeChoice('invalid');
      expect(adapter.getState().hasError).toBe(true);
      expect(adapter.getState().error?.type).toBe('CHOICE_ERROR');
    });

    it('should handle out of range choice', () => {
      adapter.initialize(testStoryJson);
      adapter.makeChoice('choice-999');
      expect(adapter.getState().hasError).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle invalid JSON', () => {
      adapter.initialize({ invalid: 'data' });
      expect(adapter.isInitialized()).toBe(false);
      expect(adapter.getState().hasError).toBe(true);
      expect(adapter.getState().error?.type).toBe('PARSE_ERROR');
    });
  });

  describe('persistence', () => {
    it('should save and load state', () => {
      adapter.initialize(testStoryJson);
      adapter.continue({ maximally: true });
      
      const saved = adapter.save();
      expect(saved).toBeTruthy();
      expect(saved.length).toBeGreaterThanOrEqual(2);
      
      adapter.load(saved);
      // Should not throw
      expect(adapter.isInitialized()).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset to initial state', () => {
      adapter.initialize(testStoryJson);
      adapter.continue();
      adapter.reset();
      
      expect(adapter.isInitialized()).toBe(false);
      expect(adapter.getState().currentText).toBe('');
      expect(adapter.getState().history.length).toBe(0);
    });
  });

  describe('observer pattern', () => {
    it('should notify on events', () => {
      const events: string[] = [];
      adapter.subscribe({
        onStoryEvent: (e: { type: string }) => events.push(e.type)
      });
      
      adapter.initialize(testStoryJson);
      adapter.continue();
      
      expect(events.length).toBeGreaterThan(0);
    });

    it('should allow unsubscribe', () => {
      let count = 0;
      const observer = { onStoryEvent: () => count++ };
      
      const unsubscribe = adapter.subscribe(observer);
      unsubscribe();
      
      adapter.initialize(testStoryJson);
      adapter.continue();
      
      expect(count).toBe(0);
    });
  });
});
