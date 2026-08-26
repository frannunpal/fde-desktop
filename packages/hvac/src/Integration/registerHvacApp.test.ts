/**
 * registerHvacApp — integration registration tests (Fase 0).
 */
import { describe, it, expect } from 'vitest';
import { registerHvacApp } from './registerHvacApp';
import { hvacAppEntry, HVAC_APP_ID } from './HvacAppEntry';
import { hvacTheatreAppEntry, HVAC_THEATRE_APP_ID } from './HvacTheatreAppEntry';

describe('registerHvacApp', () => {
  it('returns both app entries', () => {
    const { appEntries } = registerHvacApp();
    expect(appEntries.map(e => e.id)).toEqual(
      expect.arrayContaining([HVAC_APP_ID, HVAC_THEATRE_APP_ID]),
    );
  });

  it('defines lazy loaders for both apps', () => {
    const { registryEntries } = registerHvacApp();
    expect(registryEntries[HVAC_APP_ID].isLazy).toBe(true);
    expect(registryEntries[HVAC_THEATRE_APP_ID].isLazy).toBe(true);
    expect(typeof registryEntries[HVAC_APP_ID].loader).toBe('function');
    expect(typeof registryEntries[HVAC_THEATRE_APP_ID].loader).toBe('function');
  });

  it('loaders resolve to default-exported components', async () => {
    const { registryEntries } = registerHvacApp();
    const main = await registryEntries[HVAC_APP_ID].loader();
    const theatre = await registryEntries[HVAC_THEATRE_APP_ID].loader();
    expect(main.default).toBeDefined();
    expect(theatre.default).toBeDefined();
  });
});

describe('hvacAppEntry', () => {
  it('has correct metadata for the main window', () => {
    expect(hvacAppEntry.id).toBe('hvac');
    expect(hvacAppEntry.name).toBe('HVAC');
    expect(hvacAppEntry.icon).toBeDefined();
    expect(hvacAppEntry.defaultWidth).toBeGreaterThan(0);
  });
});

describe('hvacTheatreAppEntry', () => {
  it('is a small alwaysOnTop single-window panel', () => {
    expect(hvacTheatreAppEntry.id).toBe('hvac-theatre');
    expect(hvacTheatreAppEntry.singleWindow).toBe(true);
    expect(hvacTheatreAppEntry.alwaysOnTop).toBe(true);
    expect(hvacTheatreAppEntry.canMaximize).toBe(false);
  });
});
