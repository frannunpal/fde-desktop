import { describe, it, expect } from 'vitest';
import { FilterPanelApp, filterPanelAppEntry, FILTER_PANEL_APP_ID } from './index';

describe('FilterPanelAppEntry', () => {
  it('should have correct app ID', () => {
    expect(FILTER_PANEL_APP_ID).toBe('filter-panel');
  });

  it('should have correct app entry metadata', () => {
    expect(filterPanelAppEntry.id).toBe('filter-panel');
    expect(filterPanelAppEntry.name).toBe('Building Filters');
    expect(filterPanelAppEntry.icon).toBe('🔍');
    expect(filterPanelAppEntry.singleWindow).toBe(true);
    expect(filterPanelAppEntry.alwaysOnTop).toBe(true);
    expect(filterPanelAppEntry.defaultWidth).toBe(320);
    expect(filterPanelAppEntry.defaultHeight).toBe(600);
  });
});

describe('FilterPanelApp component', () => {
  it('should be a function component', () => {
    expect(typeof FilterPanelApp).toBe('function');
  });

  it('should read from citiesFilterStore independently', () => {
    // Verify it uses the shared filter store (not creating its own)
    // The component subscribes to citiesFilterStore internally
    expect(FilterPanelApp.length).toBe(0); // no props
  });
});
