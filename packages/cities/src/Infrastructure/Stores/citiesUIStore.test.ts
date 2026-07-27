import { describe, it, expect, beforeEach } from 'vitest';
import { useCitiesUIStore } from './citiesUIStore';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const store = () => useCitiesUIStore.getState();
const reset = () =>
  useCitiesUIStore.setState({
    filterPanelOpen: false,
    draftNumericFilters: {},
  });

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('citiesUIStore', () => {
  beforeEach(reset);

  // ── filterPanelOpen ──────────────────────────────────────────────────────

  describe('filterPanelOpen', () => {
    it('defaults to false', () => {
      expect(store().filterPanelOpen).toBe(false);
    });

    it('setFilterPanelOpen(true) opens panel', () => {
      store().setFilterPanelOpen(true);
      expect(store().filterPanelOpen).toBe(true);
    });

    it('setFilterPanelOpen(false) closes panel', () => {
      store().setFilterPanelOpen(true);
      store().setFilterPanelOpen(false);
      expect(store().filterPanelOpen).toBe(false);
    });

    it('toggleFilterPanel flips false→true', () => {
      store().toggleFilterPanel();
      expect(store().filterPanelOpen).toBe(true);
    });

    it('toggleFilterPanel flips true→false', () => {
      store().setFilterPanelOpen(true);
      store().toggleFilterPanel();
      expect(store().filterPanelOpen).toBe(false);
    });

    it('double toggle returns to initial state', () => {
      store().toggleFilterPanel();
      store().toggleFilterPanel();
      expect(store().filterPanelOpen).toBe(false);
    });
  });

  // ── draftNumericFilters ──────────────────────────────────────────────────

  describe('draftNumericFilters', () => {
    it('defaults to empty record', () => {
      expect(store().draftNumericFilters).toEqual({});
    });

    it('setDraftNumericFilter adds a key', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 10, max: 100 });
      expect(store().draftNumericFilters['height']).toEqual({
        enabled: true,
        min: 10,
        max: 100,
      });
    });

    it('setDraftNumericFilter overwrites an existing key', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 10, max: 100 });
      store().setDraftNumericFilter('height', { enabled: true, min: 20, max: 50 });
      expect(store().draftNumericFilters['height']).toEqual({
        enabled: true,
        min: 20,
        max: 50,
      });
    });

    it('setDraftNumericFilter preserves other keys', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 0, max: 200 });
      store().setDraftNumericFilter('floors', { enabled: false, min: 1, max: 40 });
      expect(store().draftNumericFilters['height']).toBeDefined();
      expect(store().draftNumericFilters['floors']).toBeDefined();
    });

    it('clearDraftNumericFilter removes a specific key', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 10, max: 100 });
      store().setDraftNumericFilter('floors', { enabled: true, min: 1, max: 40 });
      store().clearDraftNumericFilter('height');
      expect(store().draftNumericFilters['height']).toBeUndefined();
      expect(store().draftNumericFilters['floors']).toBeDefined();
    });

    it('clearDraftNumericFilter on non-existent key is a no-op', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 10, max: 100 });
      store().clearDraftNumericFilter('nonexistent');
      expect(store().draftNumericFilters['height']).toBeDefined();
    });

    it('clearAllDraftFilters removes all draft keys', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 10, max: 100 });
      store().setDraftNumericFilter('floors', { enabled: true, min: 1, max: 40 });
      store().clearAllDraftFilters();
      expect(store().draftNumericFilters).toEqual({});
    });

    it('clearAllDraftFilters on already-empty state is a no-op', () => {
      store().clearAllDraftFilters();
      expect(store().draftNumericFilters).toEqual({});
    });
  });

  // ── independence of filterPanelOpen and draftNumericFilters ─────────────

  describe('state independence', () => {
    it('clearing drafts does not affect filterPanelOpen', () => {
      store().setFilterPanelOpen(true);
      store().setDraftNumericFilter('height', { enabled: true, min: 5, max: 50 });
      store().clearAllDraftFilters();
      expect(store().filterPanelOpen).toBe(true);
    });

    it('toggling panel does not affect draftNumericFilters', () => {
      store().setDraftNumericFilter('height', { enabled: true, min: 5, max: 50 });
      store().toggleFilterPanel();
      expect(store().draftNumericFilters['height']).toBeDefined();
    });
  });
});
