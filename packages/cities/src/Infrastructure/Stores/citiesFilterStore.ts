/**
 * @deprecated Moved to citiesUIStore.ts. All functionality merged into useCitiesUIStore.
 * This file kept as compatibility shim — re-exports everything from citiesUIStore.
 */
export { useCitiesUIStore as useCitiesFilterStore } from './citiesUIStore';
export type {
  CitiesUIState as CitiesFilterState,
  CitiesUIActions as CitiesFilterActions,
} from './citiesUIStore';
