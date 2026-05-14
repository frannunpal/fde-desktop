---
title: NPM Installation
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [npm, installation]
sources: []
---

# NPM Installation

Installing and configuring @fde-desktop/fde-core.

```bash
npm install @fde-desktop/fde-core
```

## Quick Start

```typescript
import { FdeDesktop, initCoreRegistry } from '@fde-desktop/fde-core';
import { customApps, userApps } from './apps';

initCoreRegistry();
initRegistry(userApps);
registerCustomApps(customApps);

function App() {
  return <FdeDesktop />;
}
```

## Related

- [[npm-overview]] — Package structure
