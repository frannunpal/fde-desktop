# Action Plan: Reducir Tamaño de Bundles

## Estado Actual (Resuelto ✅)

**Problema**: Dependencia circular causada por import duplicado de `DosEmulatorApp` en `prefetchLoaders`.

**Solución aplicada**: 
1. Eliminar `prefetchLoaders` redundante de `App.tsx` - el loader ya existía en `AppRegistry.tsx`
2. Configurar `manualChunks` para separar `ExternalLinkApp` de los shared chunks

### Build Actual (después del fix)

| Chunk | Antes | Después | Mejora |
|-------|-------|---------|--------|
| `index-*.js` | 1.8 MB | **182 KB** | ~90% |
| `ExternalLinkApp-*.js` | 1.12 MB | **55 KB** | ~95% |
| `app-dos-*.js` | ~2 MB | **1 MB** | ~50% |

### Cambios Aplicados

1. **`src/App.tsx`**: Eliminado `prefetchLoaders` redundante
2. **`vite.config.ts`**: Configurado `manualChunks` para:
   - Separar `ExternalLinkApp` en su propio chunk
   - Separar `LinkedinApp` y `GithubApp` en chunk `external-link-apps`

## Historial de Cambios

| Fecha | Cambio | Resultado |
|------|-------|-----------|
| 2026-04-18 | Eliminar prefetchLoaders redundante de App.tsx | ✅ index.js: 1.8MB → 182KB |
| 2026-04-18 | Configurar manualChunks para ExternalLinkApp | ✅ ExternalLinkApp: 1.1MB → 55KB |
| - | Añadir manualChunks para fde-core | Dependencia circular fde-core → app-dos |
| - | Eliminar alias @fde-desktop/fde-core | CSS no cargado en dev |
| - | Añadir optimizeDeps.exclude | Build duplica bun 3 veces |
| - | Revertir cambios | Config original funcional |

## Problema Restante (Menor)

`index.js` importa algunos símbolos de `app-dos.js`:
```javascript
import{br as o,k as s,yr as c}from"./app-dos-*.js"
```

Esto es código compartido que Vite asignó incorrectamente. Investigar si es crítico.