# Playwright Visual Testing

Este directorio contiene los **tests visuales** de la aplicación usando Playwright.

## 📋 ¿Qué son los tests visuales?

Los tests visuales capturan screenshots de la aplicación y los comparan con una versión "baseline" (referencia). Si hay diferencias visuales (regresiones), el test falla.

## 🚀 Cómo usar

### run visual tests

```bash
# Ejecutar todos los tests visuales
bun run test:visual

# Ejecutar con UI interactiva
bun run test:visual:ui

# Debug tests
bun run test:visual:debug

# See HTML report
bun run test:visual:report
```

### Actualizar baselines

Cuando cambias la UI intencionalmente, necesitas actualizar los snapshots:

```bash
# Actualizar todos los snapshots
bun run test:visual:update

# Actualizar solo un archivo específico
npx playwright test tests/visual/desktop/file-opening.visual.spec.ts --update-snapshots
```

## 📁 Estructura

```
tests/visual/
├── desktop/              # Tests del Desktop
│   ├── desktop-layout.visual.spec.ts
│   └── file-opening.visual.spec.ts
└── apps/                 # Tests de aplicaciones
    ├── notepad.visual.spec.ts
    └── image-viewer.visual.spec.ts
```

## 🔧 Configuración

Los tests usan:

- **Chromium** (solo navegador Desktop Chrome)
- **Viewport**: 1280x720
- **Tolerancia**: 100px diferentes máximo, 2% de diferencia

Ver `playwright.config.ts` para más detalles.

## 🎨 Workflow de desarrollo

1. **Desarrollo normal**: Los tests visuales no se ejecutan automáticamente con `npm test`
2. **Antes de commit**: Ejecuta `bun run test:visual` manualmente
3. **Si falla**: Revisa el reporte HTML (`bun run test:visual:report`)
4. **Si el cambio es intencional**: Actualiza snapshots (`bun run test:visual:update`)
5. **Commit de snapshots**: Los archivos en `tests-visual-snapshots/` deben ir en git

## ⚠️ Importante

- **Baselines en git**: Los snapshots deben versionarse
- **Solo local**: Estos tests NO corren en CI/GitHub Actions
- **OS específico**: Los screenshots pueden variar entre sistemas operativos
- **Determinismo**: Desactivamos animaciones y ocultamos el cursor

## 🐛 Debugging

Si un test visual falla:

1. Revisar el reporte HTML:

   ```bash
   bun run test:visual:report
   ```

2. Ver las diferencias lado a lado en el reporte

3. Si es un cambio intencional, actualizar snapshot

4. Si es un bug, corregir el código y re-ejecutar

## 📚 Recursos

- [Playwright Documentation](https://playwright.dev/docs/)
- [Visual Testing Guide](https://playwright.dev/docs/test-snapshots)
- [Programming Rules - Visual Testing](../../home/francisque/Nextcloud/Gepeto/programming_rules.md#913-visual-testing-con-playwright-self-hosted)
