import { describe, it, expect, beforeEach } from 'vitest';
import { usePickSelectorStore } from './pickSelectorStore';

describe('pickSelectorStore', () => {
  beforeEach(() => {
    usePickSelectorStore.setState({
      active: false,
      parentAppId: null,
      result: null,
      error: null,
    });
  });

  const mockResult = {
    selector: '[data-testid="skills-section"]',
    html: '<div data-testid="skills-section">Skills</div>',
    tagName: 'div',
  };

  it('should start pick mode for an app', () => {
    usePickSelectorStore.getState().startPick('welcome');
    const state = usePickSelectorStore.getState();
    expect(state.active).toBe(true);
    expect(state.parentAppId).toBe('welcome');
    expect(state.result).toBeNull();
    expect(state.error).toBeNull();
  });

  it('should set pick result without closing pick mode', () => {
    usePickSelectorStore.getState().startPick('welcome');
    usePickSelectorStore.getState().setPick(mockResult);

    const state = usePickSelectorStore.getState();
    expect(state.active).toBe(true); // still active
    expect(state.result).toEqual(mockResult);
    expect(state.error).toBeNull();
  });

  it('should allow multiple picks in sequence', () => {
    usePickSelectorStore.getState().startPick('welcome');

    usePickSelectorStore.getState().setPick(mockResult);
    expect(usePickSelectorStore.getState().result?.selector).toBe('[data-testid="skills-section"]');

    const secondResult = {
      selector: '#hero',
      html: '<div id="hero">Hero</div>',
      tagName: 'div',
    };
    usePickSelectorStore.getState().setPick(secondResult);
    expect(usePickSelectorStore.getState().result?.selector).toBe('#hero');
    expect(usePickSelectorStore.getState().active).toBe(true);
  });

  it('should finish pick mode (donePick)', () => {
    usePickSelectorStore.getState().startPick('welcome');
    usePickSelectorStore.getState().setPick(mockResult);
    usePickSelectorStore.getState().donePick();

    const state = usePickSelectorStore.getState();
    expect(state.active).toBe(false);
    expect(state.parentAppId).toBeNull();
    expect(state.result).toBeNull();
  });

  it('should cancel pick mode', () => {
    usePickSelectorStore.getState().startPick('welcome');
    usePickSelectorStore.getState().cancelPick();

    const state = usePickSelectorStore.getState();
    expect(state.active).toBe(false);
    expect(state.parentAppId).toBeNull();
    expect(state.error).toBe('Pick cancelled');
  });

  it('should toggle pick mode on/off', () => {
    // Start
    usePickSelectorStore.getState().startPick('welcome');
    expect(usePickSelectorStore.getState().active).toBe(true);

    // Cancel
    usePickSelectorStore.getState().cancelPick();
    expect(usePickSelectorStore.getState().active).toBe(false);

    // Re-start
    usePickSelectorStore.getState().startPick('settings');
    expect(usePickSelectorStore.getState().active).toBe(true);
    expect(usePickSelectorStore.getState().parentAppId).toBe('settings');
  });

  it('should track multiple appId parent windows', () => {
    usePickSelectorStore.getState().startPick('welcome');
    expect(usePickSelectorStore.getState().parentAppId).toBe('welcome');

    usePickSelectorStore.getState().startPick('settings');
    expect(usePickSelectorStore.getState().parentAppId).toBe('settings');
  });
});
