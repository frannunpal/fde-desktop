/**
 * Redux Store — kepler.gl + cities reducers
 *
 * Lazy initialization: store created on first call, not at import time.
 */

import { legacy_createStore as createStore, combineReducers } from 'redux';
import { persistStore, persistReducer, type Storage } from 'redux-persist';
import { keplerGlReducer } from '@kepler.gl/reducers';
import { citiesReducer } from './citiesReducer';
import type { CitiesReduxState } from './types';

export interface RootState {
  keplerGl: ReturnType<typeof keplerGlReducer>;
  cities: CitiesReduxState;
}

// ============================================================================
// Resilient storage — survives SSR and test environments
// ============================================================================

const resilientStorage: Storage = (() => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return {
        getItem: (k: string) => Promise.resolve(window.localStorage.getItem(k)),
        setItem: (k: string, v: string) => {
          window.localStorage.setItem(k, v);
          return Promise.resolve();
        },
        removeItem: (k: string) => {
          window.localStorage.removeItem(k);
          return Promise.resolve();
        },
      };
    }
  } catch {
    /* localStorage blocked (private browsing, etc.) */
  }
  return {
    getItem: () => Promise.resolve(null),
    setItem: () => Promise.resolve(),
    removeItem: () => Promise.resolve(),
  };
})();

// ============================================================================
// Lazy singleton
// ============================================================================

let _store: ReturnType<typeof createStore> | null = null;
let _persistor: ReturnType<typeof persistStore> | null = null;

export function getStore() {
  if (_store) return _store;

  const citiesPersistConfig = {
    key: 'cities-redux',
    storage: resilientStorage,
    whitelist: [
      'seed',
      'viewMode',
      'colorSchemeId',
      'useRandomSeed',
      'geoCoordinates',
      'geoCoordinatesOverride',
      'roadsConfig',
      'coastlineConfig',
      'riverConfig',
      'parksConfig',
      'buildingsConfig',
      'seedDerivedFromParams',
      'generationHistory',
      'timeOfDay',
      'timeSpeed',
    ],
  };

  _store = createStore(
    combineReducers({
      keplerGl: keplerGlReducer,
      cities: persistReducer(citiesPersistConfig, citiesReducer),
    }),
  );
  return _store;
}

export function getPersistor() {
  if (_persistor) return _persistor;
  _persistor = persistStore(getStore());
  return _persistor;
}
