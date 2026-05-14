---
title: Hexagonal Architecture
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [architecture, hexagonal, patterns]
sources: []
---

# Hexagonal Architecture

FDE Desktop follows hexagonal (clean) architecture principles with clear separation between Domain, Infrastructure, and Presentation layers.

## Layers

### Domain Layer
Core business logic, stores, and domain entities:
- `stores/` — Zustand stores for state management
- `domain/` — Domain types and interfaces
- `constants/` — App definitions and configurations

### Infrastructure Layer
Adapters for external systems:
- `adapters/` — File system adapters (IndexedDB, Docker)
- `services/` — External service integrations
- `api/` — FDE API implementation

### Presentation Layer
React components and UI:
- `components/` — React components
- `hooks/` — Custom React hooks
- `styles/` — CSS modules

## Dependency Rule

Dependencies flow inward:
```
Presentation → Domain ← Infrastructure
```

Infrastructure depends on Domain interfaces, not vice versa.

## Benefits

- **Testability** — Easy to mock adapters
- **Flexibility** — Swap IndexedDB for REST API
- **Maintainability** — Clear separation of concerns

## Diagram

![Hexagonal Architecture](../assets/architecture-hexagonal.svg)

## Related

- [[state-management]] — Store patterns
- [[fde-api-adapter]] — Public API
