import { describe, it, expect } from 'vitest';
import { createInitialState, isStoryEnded, createErrorState } from '../StoryState';

describe('StoryState Entity', () => {
  describe('createInitialState', () => {
    it('should create empty initial state', () => {
      const state = createInitialState();
      expect(state.currentText).toBe('');
      expect(state.currentChoices).toEqual([]);
      expect(state.canContinue).toBe(false);
      expect(state.history).toEqual([]);
      expect(state.hasError).toBe(false);
      expect(state.isEnded).toBe(false);
    });
  });

  describe('isStoryEnded', () => {
    it('should return true when no canContinue and no choices', () => {
      const state = {
        ...createInitialState(),
        canContinue: false,
        currentChoices: [],
        hasError: false,
      };
      expect(isStoryEnded(state)).toBe(true);
    });

    it('should return false when canContinue is true', () => {
      const state = { ...createInitialState(), canContinue: true };
      expect(isStoryEnded(state)).toBe(false);
    });

    it('should return false when choices exist', () => {
      const state = {
        ...createInitialState(),
        currentChoices: [{ id: 'c1', text: 'Choice', index: 0 }],
      };
      expect(isStoryEnded(state)).toBe(false);
    });

    it('should return false when error exists', () => {
      const state = createErrorState('PARSE_ERROR', 'test');
      expect(isStoryEnded(state)).toBe(false);
    });
  });

  describe('createErrorState', () => {
    it('should create error state', () => {
      const state = createErrorState('PARSE_ERROR', 'Failed to parse');
      expect(state.hasError).toBe(true);
      expect(state.error).toBeDefined();
      expect(state.error?.type).toBe('PARSE_ERROR');
      expect(state.error?.message).toBe('Failed to parse');
      expect(state.error?.recoverable).toBe(false);
    });

    it('should create recoverable runtime error', () => {
      const state = createErrorState('RUNTIME_ERROR', 'Runtime issue');
      expect(state.error?.recoverable).toBe(true);
    });
  });
});
