// This file re-exports the jsdom setup for vitest
export * from './__mocks__/jsdom-setup';

// Polyfill IndexedDB for testing (jsdom does not provide it)
import 'fake-indexeddb/auto';
