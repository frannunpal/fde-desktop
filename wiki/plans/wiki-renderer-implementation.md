---
title: Wiki Renderer Implementation Plan
created: 2026-04-24
updated: 2026-04-24
type: plan
tags: [wiki, renderer, implementation, plan]
sources: [raw/../docs/plans/wiki-renderer-implementation.md]
---

# Wiki Renderer Implementation Plan

![Wiki Renderer Structure](../../assets/wiki-renderer-structure.svg)

## Contexto

Implementar un componente para renderizar el wiki interno de fde-desktop, que usa:
- **Frontmatter YAML** (`---...---`) para metadata
- **Wikilinks** estilo `[[pagina]]` para navegacion interna
- **Markdown** con GFM (tablas, footnotes, etc())
- Estructura: `entities/`, `concepts/`, `comparisons/`, `queries/`

---

## Estado Actual

**Completado el 2026-04-23**

- [x] Dependencias instaladas (react-markdown, remark-gfm, remark-frontmatter, remark-wiki-link, gray-matter)
- [x] Tipos definidos (`types.ts`)
- [x] Utilidades de parsing (`utils/parseWikiPage.ts`, `utils/extractPermalinks.ts`)
- [x] Componente WikiPage con estilos Mantine (`WikiPage.tsx`, `WikiPage.module.css`)
- [x] Tests de utilidades pasando (23 tests)
- [x] TypeCheck pasando
- [x] Exports en `components/Shared/index.ts`
- [ ] Tests de componente (requieren happy-dom/jsdom setup en vitest)
- [ ] Storybook visual verification

---

## Stack Tecnologico

| Paquete | Propósito | Version |
|---------|-----------|---------|
| `react-markdown` | Renderer base | ^10.1.0 |
| `remark-gfm` | GitHub Flavored Markdown | ^4.0.0 |
| `remark-frontmatter` | Parsear YAML frontmatter | ^5.0.0 |
| `remark-wiki-link` | Parsear `[[wikilinks]]` | ^2.0.1 |
| `gray-matter` | Extraer frontmatter como objeto | ^4.0.3 |

---

## Estructura de Archivos Creados

```
packages/core/src/components/Shared/Wiki/
├── types.ts                  # WikiPageMeta, WikiPage, WikiLinkProps
├── WikiPage.tsx              # Componente principal con remark plugins
├── WikiPage.module.css       # Estilos con variables Mantine
├── WikiPage.stories.tsx      # Story para visual validation
├── WikiPage.test.tsx        # Tests de componente (pendiente setup)
├── index.ts                  # Public API exports
└── utils/
    ├── parseWikiPage.ts      # Parser de frontmatter y content
    ├── parseWikiPage.test.ts # 7 tests pasando
    ├── extractPermalinks.ts  # Extractor de wikilinks
    └── extractPermalinks.test.ts # 16 tests pasando
```

---

## Interfaces Implementadas

```typescript
// types.ts
export interface WikiPageMeta {
  title: string;
  created: string;
  updated: string;
  type: 'entity' | 'concept' | 'comparison' | 'query';
  tags: string[];
  sources?: string[];
  contradictions?: string[];
}

export interface WikiPage {
  slug: string;
  meta: WikiPageMeta;
  content: string; // Markdown sin frontmatter
  raw: string;      // Markdown completo con frontmatter
}

export interface WikiPageProps {
  /** Contenido markdown completo con frontmatter */
  content: string;
  /** Lista de permalinks que existen (para marcar links rotos) */
  permalinks?: string[];
  /** Callback cuando se hace click en un wikilink */
  onWikiLinkClick?: (permalink: string) => void;
  /** Clase CSS adicional */
  className?: string;
}
```

---

## Uso

```tsx
import { WikiPage } from '@fde/core';

<WikiPage
  content={markdownContent}
  permalinks={['window-component', 'desktop-store']}
  onWikiLinkClick={(slug) => navigate(`/wiki/${slug}`)}
/>
```

---

## Verificacion de Completado

- [x] `bun run typecheck` pasa sin errores
- [x] Tests de utilidades pasan (23/23)
- [ ] Tests de componente (requiere jsdom setup)
- [ ] Storybook visual verification

---

## Pasos Restantes

1. **Setup de testing environment para componentes React**
   - Agregar `@happy-dom/vitest` o `jsdom` a vitest config
   - Esto permitira ejecutar los tests de WikiPage.test.tsx

2. **Verificacion visual en Storybook**
   - Levantar storybook y verificar que las stories rendericen correctamente
   - Validar que los wikilinks sean navegables y los estilos Mantine apliquen

3. **Integracion con TanStack Router**
   - Crear ruta `/wiki/$slug` en la app principal
   - Cargar contenido wiki via TanStack Query