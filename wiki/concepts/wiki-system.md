---
title: Wiki System
created: 2026-05-01
updated: 2026-05-01
type: concept
tags: [wiki, quartz, documentation, ci]
---

# Wiki System

FDE Desktop includes an integrated wiki built with [Quartz v4](https://quartz.jzhao.xyz/), a fast static site generator for Markdown content. The wiki is served as an iframe app within the desktop environment and deployed to GitHub Pages.

## Architecture

![Quartz Architecture](../../assets/quartz-architecture.svg)

### Components

| Component | Description |
|-----------|-------------|
| `wiki/` | Markdown content source (committed to repo) |
| `scripts/build-wiki.ts` | Docker-based build script for Quartz |
| `public/wiki/` | Compiled output (NOT committed, built in CI) |
| `WikiApp.tsx` | Iframe wrapper with scroll reset |
| `quartz.config.ts` | Quartz configuration (dynamic baseUrl) |

### Data Flow

```
wiki/ (Markdown) 
    ↓ Docker build (Quartz v4)
public/wiki/ (HTML)
    ↓ Vite build / CI artifact
dist/wiki/ → /wiki/* endpoint
    ↓ WikiApp iframe
Desktop UI
```

## Building

### Local Development

```bash
# Development build (baseUrl: localhost:5173/wiki)
bun run build:wiki

# Production build (baseUrl: frannunpal.github.io/wiki)
bun run build:wiki:prod
# or
WIKI_ENV=production bun run build:wiki
```

### CI Build

The wiki is built in CI as a separate job, not committed to the repository:

```
bump-version → create-tag → build-wiki
                           ├→ deploy-pages
                           ├→ docker-publish  
                           └→ build-tauri
```

1. **build-wiki job**: Uses Docker to compile Quartz with `WIKI_ENV=production`
2. **Artifact upload**: `wiki-{version}` artifact uploaded
3. **Consumer jobs**: Download artifact before their respective builds

## WikiApp Integration

The wiki is embedded via `WikiApp`:

```tsx
// packages/core/src/components/Apps/WikiApp/WikiApp.tsx
const WikiApp: FC<WikiAppProps> = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Reset scroll position on internal navigation
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      try {
        iframe.contentWindow?.scrollTo(0, 0);
      } catch {
        // Cross-origin restricted
      }
    };

    iframe.addEventListener('load', handleLoad);
    return () => iframe.removeEventListener('load', handleLoad);
  }, []);

  return (
    <iframe
      ref={iframeRef}
      src={`${import.meta.env.BASE_URL}wiki/index.html`}
      className={classes.wikiFrame}
    />
  );
};
```

### CSS Configuration

```css
/* WikiApp.module.css */
.wikiFrame {
  width: 100%;
  height: 100%;
  border: none;
  overscroll-behavior: contain;
  /* NO contain: strict — breaks scroll reset */
}
```

## Dynamic baseUrl

Quartz needs the correct `baseUrl` at build time for OG metadata and internal links:

```ts
// wiki/quartz.config.ts
const config: QuartzConfig = {
  configuration: {
    // Dynamic baseUrl based on environment
    baseUrl: process.env.WIKI_ENV === 'production' || process.env.CI === 'true'
      ? 'frannunpal.github.io/wiki'  // Production (no https:// prefix!)
      : 'localhost:5173/wiki',       // Development
    // ...
  },
};
```

**Important**: Quartz automatically adds `https://` to baseUrl, so do NOT include the protocol prefix.

## Build Script

The build script uses Docker to avoid installing Quartz dependencies locally:

```ts
// scripts/build-wiki.ts
// 1. Clone jackyzha0/quartz to /tmp
// 2. Build Docker image from Quartz Dockerfile
// 3. Run container with wiki/ mounted as content
// 4. Copy output to public/wiki/
```

Requirements:
- Docker installed locally
- `WIKI_ENV=production` for production builds

## CI Workflow

```yaml
# .github/workflows/release.yml
jobs:
  build-wiki:
    needs: [create-tag, bump-version]
    steps:
      - uses: actions/checkout@v5
        with:
          ref: ${{ needs.create-tag.outputs.sha }}
      - uses: oven-sh/setup-bun@v2
      - run: bun install
      - uses: docker/setup-buildx-action@v3
      - run: WIKI_ENV=production bun run build:wiki
      - uses: actions/upload-artifact@v4
        with:
          name: wiki-${{ needs.bump-version.outputs.version }}
          path: public/wiki/

  deploy-pages:
    needs: [create-tag, bump-version, build-wiki]
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: wiki-${{ needs.bump-version.outputs.version }}
          path: public/wiki/
      - run: bun run build
      # ... deploy to GitHub Pages

  docker-publish:
    needs: [create-tag, bump-version, build-wiki]
    steps:
      - uses: actions/download-artifact@v4
        # ... same artifact download

  build-tauri:
    needs: [bump-version, create-tag, create-release, build-wiki]
    steps:
      - uses: actions/download-artifact@v4
        # ... same artifact download
```

## Bug Fixes (May 2026)

### SVGs Not Showing

**Root cause**: Hardcoded `baseUrl: 'localhost:5173/wiki'` in quartz.config.ts

**Fix**: Dynamic baseUrl based on `WIKI_ENV` and `CI` environment variables

### Scroll Position Not Resetting

**Root cause**: Clicking internal wiki links scrolled the iframe without resetting

**Fix**: Added `load` event listener to reset scroll position

### CSS Breaking Scroll Reset

**Root cause**: `contain: strict` prevented scroll manipulation

**Fix**: Removed `contain: strict`, kept `overscroll-behavior: contain`

## File Structure

```
wiki/
├── index.md              # Wiki index/catalog
├── quartz.config.ts      # Quartz config (copied to Quartz clone)
├── concepts/             # Concept documentation
│   ├── architecture.md
│   ├── hexagonal-architecture.md
│   ├── custom-apps.md
│   └── docker/
│       ├── docker-development.md
│       └── docker-production.md
├── entities/             # Entity documentation
│   ├── apps/
│   ├── stores/
│   └── infrastructure/
├── guides/               # How-to guides
├── reference/            # API reference
├── overview/             # Overview pages
└── assets/               # SVG diagrams
    ├── architecture.svg
    └── quartz-architecture.svg

public/wiki/              # Compiled output (gitignored)
├── index.html
├── 404.html
└── *.html files...
```

## Related

- [[quartz]] — Quartz v4 documentation
- [[custom-apps]] — How WikiApp is registered
- [[docker-development]] — Local development workflow