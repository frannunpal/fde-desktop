// Domain
export * from './Domain';

// Application
export { StoryEngineService } from './Application/Services';
export type { IStoryEngine, IStoryObserver, ContinueOptions } from './Application/Ports';
export type { StoryEvent } from './Application/Ports';

// Infrastructure
export { InkJsAdapter } from './Infrastructure/Adapters/InkJsAdapter';

// Presentation
export { useInkStory } from './Presentation/Hooks/useInkStory';
export { InkChatApp } from './Presentation/Components/InkChatApp/InkChatApp';

// Stores
export { useInkStoryPersistStore, useInkStoryPersistence } from './Presentation/Stores/inkStoryStore';
export type { InkStoryPersistState, InkStoryPersistActions, InkStoryPersistStore } from './Presentation/Stores/inkStoryStore';
