# ACTION PLAN - fran-desktop

## RESUMEN DE TAREAS

| #   | Tarea                                 | Prioridad | Archivos aproximados |
| --- | ------------------------------------- | --------- | -------------------- |
| 1   | **Bug "Burn Everything" - IndexedDB** | Alta      | ~7 archivos          |
| 2   | **Bug banderas en Windows**           | Media     | ~5 archivos          |
| 3   | **Welcome App (Landing Page)**        | Alta      | ~20 archivos         |
| 4   | **Tests unitarios**                   | Media     | Incluidos en #1-3    |
| 5   | **Tests E2E + Visual con Playwright** | Media     | ~3 archivos          |

---

## TAREA 1: Bug "Burn Everything" - IndexedDB

### Problema

Cuando añades archivos nuevos a `public/`, no aparecen en navegadores donde ya se usó la app porque `useAppUpdate` compara SHA de `version.json` que no refleja cambios en el filesystem.

### Solución: SHA en `fs-manifest.json`

El SHA se calculará basándose en los archivos definidos en `fs-manifest.json`. Esto permite añadir archivos a `public/` sin que aparezcan automáticamente en la web (solo aparecen si están en el manifest).

### Comportamiento esperado

| Escenario                              | manifest.sha | IndexedDB SHA | ¿Acción? | Resultado                 |
| -------------------------------------- | ------------ | ------------- | -------- | ------------------------- |
| Primera visita                         | `abc12345`   | `null`        | Seed     | BD inicializada           |
| App ya usada                           | `abc12345`   | `abc12345`    | Ninguna  | Sin cambios               |
| Archivo nuevo en manifest              | `def67890`   | `abc12345`    | Merge    | Nuevo archivo aparece     |
| Burn everything                        | `def67890`   | `null`        | Seed     | BD regenerada             |
| Archivo en public/ pero NO en manifest | -            | -             | -        | No aparece (intencionado) |

### Archivos a modificar/crear

| Archivo                                                   | Tipo      | Cambios                                               |
| --------------------------------------------------------- | --------- | ----------------------------------------------------- |
| `src/Shared/Interfaces/IFileSystem.ts`                    | Modificar | Añadir `getManifestSha()`, `saveManifestSha(sha)`     |
| `src/Infrastructure/Adapters/IndexedDBFileSystem.ts`      | Modificar | `DB_VERSION=2`, `METADATA_STORE`, implementar métodos |
| `src/Infrastructure/Adapters/IndexedDBFileSystem.test.ts` | Modificar | Tests para nuevos métodos                             |
| `src/Presentation/Store/desktopStore.ts`                  | Modificar | Lógica SHA en `initFs()`                              |
| `src/Presentation/Store/desktopStore.test.ts`             | Modificar | Tests de initFs con SHA                               |
| `public/fs-manifest.json`                                 | Modificar | Añadir campo `"sha": ""`                              |
| `vite.config.ts`                                          | Modificar | Script para calcular SHA en build                     |

### Implementación detallada

#### 1.1 Interface IFileSystem.ts

```typescript
export interface IFileSystem {
  // ... existing methods

  // New methods for manifest versioning
  getManifestSha(): string | null;
  saveManifestSha(sha: string): void;
}
```

#### 1.2 IndexedDBFileSystem.ts

```typescript
const DB_VERSION = 2;  // Incrementado de 1 a 2
const METADATA_STORE = 'metadata';

// En openDatabase():
request.onupgradeneeded = () => {
  const db = request.result;
  if (!db.objectStoreNames.contains(NODES_STORE))
    db.createObjectStore(NODES_STORE);
  if (!db.objectStoreNames.contains(BLOBS_STORE))
    db.createObjectStore(BLOBS_STORE);
  if (!db.objectStoreNames.contains(METADATA_STORE))
    db.createObjectStore(METADATA_STORE);  // NUEVO
};

// Nuevos métodos:
getManifestSha(): string | null {
  // Leer clave 'manifestSha' del metadata store
  // Retorna null si no existe
}

saveManifestSha(sha: string): void {
  // Guardar sha en metadata store con clave 'manifestSha'
}

// Actualizar clearAll() para también limpiar metadata
```

#### 1.3 desktopStore.ts - initFs

```typescript
initFs: async () => {
  if (fileSystem.isReady()) return;

  try {
    await fileSystem.initialize();

    const manifest = await fetch(`${import.meta.env.BASE_URL}fs-manifest.json`).then(r => r.json());
    const currentSha = manifest.sha;
    const savedSha = fileSystem.getManifestSha();

    if (fileSystem.isEmpty()) {
      // Primera vez - seed completo
      fileSystem.seed(manifest);
      fileSystem.saveManifestSha(currentSha);
    } else if (savedSha !== currentSha) {
      // Versión nueva - merge de cambios
      fileSystem.mergeSeed(manifest);
      fileSystem.saveManifestSha(currentSha);
    }

    set({
      fsNodes: fileSystem.getAllNodes(),
      desktopFolderId: getDesktopFolderId(),
      isFsReady: true,
    });

    // ... resto del código (iconos de apps, sync desktop, sort)
  } catch (error) {
    console.error('Failed to initialize filesystem:', error);
    set({ isFsReady: true });
  }
};
```

#### 1.4 vite.config.ts - SHA script

```typescript
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

function manifestShaPlugin() {
  return {
    name: 'manifest-sha',
    writeBundle() {
      const manifestPath = path.resolve('dist/fs-manifest.json');
      if (!fs.existsSync(manifestPath)) return;

      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

      // Calcular SHA basado en carpetas y archivos del manifest
      const content = JSON.stringify({
        folders: manifest.folders,
        files: manifest.files.map(f => ({ name: f.name, folder: f.folder })),
      });
      const sha = crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);

      manifest.sha = sha;
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    },
  };
}

// Añadir a plugins array:
plugins: [
  // ... other plugins
  manifestShaPlugin(),
];
```

---

## TAREA 2: Bug Banderas en Windows

### Problema

Windows no soporta emoji de banderas de país (🇬🇧, 🇪🇸) y muestra las letras "GB" y "ES" en lugar de las banderas.

### Solución: SVGs inline

Crear componente `LanguageFlag` con SVGs dibujados para UK y España.

### Archivos a crear/modificar

| Archivo                                                                      | Tipo      |
| ---------------------------------------------------------------------------- | --------- |
| `src/Presentation/Components/Shared/LanguageFlag/LanguageFlag.tsx`           | Nuevo     |
| `src/Presentation/Components/Shared/LanguageFlag/LanguageFlag.module.css`    | Nuevo     |
| `src/Presentation/Components/Shared/LanguageFlag/LanguageFlag.test.tsx`      | Nuevo     |
| `src/Presentation/Components/Shared/LanguageFlag/index.ts`                   | Nuevo     |
| `src/Presentation/Components/Taskbar/LanguageSelector.tsx`                   | Modificar |
| `src/Presentation/Components/Apps/SettingsApp/sections/LanguageSettings.tsx` | Modificar |

### Implementación

#### LanguageFlag.tsx

```tsx
import { FC } from 'react';
import type { SupportedLanguage } from '@/Infrastructure/i18n';
import classes from './LanguageFlag.module.css';

interface LanguageFlagProps {
  lang: SupportedLanguage;
  size?: number;
}

const FLAGS: Record<SupportedLanguage, JSX.Element> = {
  en: (
    <svg viewBox="0 0 60 40" className={classes.flag}>
      {/* Union Jack - UK Flag */}
      <rect fill="#012169" width="60" height="40" />
      {/* White diagonals */}
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="6" />
      {/* Red diagonals */}
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="4" />
      {/* White cross */}
      <path d="M30,0 V40 M0,20 H60" stroke="#fff" strokeWidth="10" />
      {/* Red cross */}
      <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  ),
  es: (
    <svg viewBox="0 0 60 40" className={classes.flag}>
      {/* Spain Flag */}
      <rect fill="#C60B1E" width="60" height="40" />
      <rect fill="#FFC400" y="10" width="60" height="20" />
      {/* Simplified coat of arms - optional */}
    </svg>
  ),
};

export const LanguageFlag: FC<LanguageFlagProps> = ({ lang, size = 20 }) => (
  <div
    style={{ width: size * 1.5, height: size }}
    className={classes.container}
    aria-label={lang === 'en' ? 'English' : 'Español'}
  >
    {FLAGS[lang]}
  </div>
);

export default LanguageFlag;
```

#### LanguageFlag.module.css

```css
.container {
  display: inline-flex;
  border-radius: 2px;
  overflow: hidden;
}

.flag {
  width: 100%;
  height: 100%;
  display: block;
}
```

#### Actualizaciones en LanguageSelector.tsx y LanguageSettings.tsx

```tsx
// Reemplazar:
<span style={{ fontSize: 24 }}>{LANGUAGE_FLAGS[lang]}</span>

// Por:
<LanguageFlag lang={lang} size={24} />
```

---

## TAREA 3: Welcome App (Landing Page)

### Estructura de archivos

```
src/Presentation/Components/Apps/WelcomeApp/
├── WelcomeApp.tsx
├── WelcomeApp.module.css
├── WelcomeApp.test.tsx
├── index.ts
├── constants/
│   └── profileData.ts
└── components/
    ├── HeroSection.tsx
    ├── HeroSection.module.css
    ├── HeroSection.test.tsx
    ├── SkillsBar.tsx
    ├── SkillsBar.module.css
    ├── SkillsBar.test.tsx
    ├── ExperienceCard.tsx
    ├── ExperienceCard.module.css
    ├── ExperienceCard.test.tsx
    ├── TechTags.tsx
    ├── TechTags.module.css
    ├── TechTags.test.tsx
    ├── CircularProgress.tsx
    ├── CircularProgress.module.css
    └── CircularProgress.test.tsx
```

### Datos del perfil (profileData.ts)

```typescript
export const PROFILE = {
  name: 'Francisco Núñez Palomares',
  title: 'Fullstack Developer & DevOps',
  email: 'frannunpal@gmail.com',
  phone: '+34 600 275 210',
  location: 'Spain',
  linkedin: 'https://www.linkedin.com/in/francisco-núñez-palomares-74a484171/',
  github: 'https://github.com/frannunpal',
  cvUrls: {
    en: 'Desktop/CV_2026_English.pdf',
    es: 'Desktop/CV 2026.pdf',
  },
};

export const EXPERIENCE = [
  {
    company: 'MyNexoria',
    role: 'Fullstack Developer & DevOps',
    period: '2025 - Present',
    description: 'MVP solo: React, NestJS, PostgreSQL. 50 beta users, 2 pilots.',
  },
  {
    company: 'Grupo MasMovil',
    role: 'Frontend Developer & DevOps',
    period: '2024 - 2025',
    description: 'Customer service management for MasOrange group (React, Kubernetes).',
  },
  {
    company: 'Ericsson',
    role: 'DevOps & Frontend Developer',
    period: '2022 - 2024',
    description: 'Microservices migration to Kubernetes/GCP for 5G deployment.',
  },
  {
    company: 'Kenmei Technologies',
    role: 'R&D Frontend Developer',
    period: '2019 - 2021',
    description: 'Data visualization for telecom with React & deck.gl.',
  },
  {
    company: 'Lexcontrol',
    role: 'Project Leader',
    period: '2016 - 2019',
    description: 'Compliance system, 85% frontend code, Scrum Master.',
  },
  {
    company: 'Grupo Criptana',
    role: 'Systems Admin & Odoo',
    period: '2016 - 2019',
    description: 'ERP implementation, React app, system administration.',
  },
];

export const SKILLS = {
  technical: [
    { name: 'React / TypeScript', level: 95 },
    { name: 'Node.js / NestJS', level: 85 },
    { name: 'Kubernetes / Docker', level: 90 },
    { name: 'GCP / AWS', level: 80 },
    { name: 'PostgreSQL / MySQL', level: 85 },
    { name: 'Python / Django', level: 75 },
  ],
  soft: [
    { name: 'Team Leadership', level: 90 },
    { name: 'Scrum Master', level: 95 },
    { name: 'Product Owner', level: 85 },
    { name: 'Problem Solving', level: 90 },
  ],
};

export const LANGUAGES = [
  { code: 'es', name: 'Spanish', level: 100, native: true },
  { code: 'en', name: 'English', level: 72, cert: 'B2' },
];

export const TECH_STACK = [
  'React',
  'TypeScript',
  'Node.js',
  'NestJS',
  'Python',
  'Django',
  'Kubernetes',
  'Docker',
  'Helm',
  'Jenkins',
  'GCP',
  'AWS',
  'PostgreSQL',
  'MySQL',
  'Firebase',
  'Jest',
  'Testing Library',
  'SCSS',
  'Tailwind',
  'Mantine',
  'deck.gl',
  'Git',
  'Jira',
];
```

### Animaciones Framer Motion

| Componente           | Animación                                  | Implementación                                                                                  |
| -------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| **SkillsBar**        | Barras que se llenan al entrar en viewport | `initial={{ width: 0 }}` + `whileInView={{ width: level + '%' }}` + `viewport={{ once: true }}` |
| **ExperienceCard**   | Tarjetas que flotan desde abajo            | `initial={{ y: 50, opacity: 0 }}` + `whileInView` + `whileHover={{ y: -5 }}`                    |
| **TechTags**         | Tags aparecen uno a uno                    | `variants={{ visible: { transition: { staggerChildren: 0.05 } } }}` con variante para cada tag  |
| **CircularProgress** | Gráfico radial animado                     | `strokeDashoffset` animado con `transition={{ duration: 1 }}`                                   |

### Avatar placeholder

```tsx
interface AvatarProps {
  src?: string; // Opcional: foto del usuario
  name: string; // Para generar iniciales "FN"
  size?: number; // Default: 120
}

// Si no hay src, mostrar iniciales "FN" con gradiente del tema
// background: linear-gradient(135deg, var(--mantine-primary-color-filled) 0%, ... 100%)
```

### Registro de la App

#### apps.ts

```typescript
{
  id: 'welcome',
  name: 'Welcome',
  icon: '👋',
  fcIcon: 'FcBusinessContact',
  defaultWidth: 900,
  defaultHeight: 700,
  minWidth: 600,
  minHeight: 500,
}
```

#### desktopStore.ts

```typescript
// Añadir 'welcome' en PRIMERA posición
const DESKTOP_APPS = [
  'welcome', // <--- Primera posición
  'notepad',
  'uploader',
  'files',
  'storybook',
  'settings',
  'linkedin',
  'github',
  'doom',
  'terminal',
];
```

#### AppRegistry.tsx

```tsx
// Añadir import y registro
const WelcomeApp = lazy(() => import('@presentation/Components/Apps/WelcomeApp'));

const APP_COMPONENTS: Record<string, LazyExoticComponent<FC<WindowContentProps>>> = {
  // ...existing
  welcome: WelcomeApp,
};
```

#### Traducciones

```json
// en/welcome.json
{
  "hero": {
    "title": "Fullstack Developer & DevOps",
    "downloadCV": "Download CV",
    "contactMe": "Contact Me"
  },
  "skills": {
    "technical": "Technical Skills",
    "soft": "Soft Skills"
  },
  "experience": "Professional Experience",
  "techStack": "Tech Stack",
  "languages": "Languages"
}

// es/welcome.json
{
  "hero": {
    "title": "Fullstack Developer & DevOps",
    "downloadCV": "Descargar CV",
    "contactMe": "Contactar"
  },
  "skills": {
    "technical": "Habilidades Técnicas",
    "soft": "Habilidades Blandas"
  },
  "experience": "Experiencia Profesional",
  "techStack": "Stack Tecnológico",
  "languages": "Idiomas"
}
```

---

## TAREA 4: Tests Unitarios

### Tests existentes que deben actualizarse

| Archivo                       | Tests a añadir                                                     |
| ----------------------------- | ------------------------------------------------------------------ |
| `IndexedDBFileSystem.test.ts` | `getManifestSha()`, `saveManifestSha()`, `clearAll()` con metadata |
| `desktopStore.test.ts`        | `initFs()` con SHA diferente, SHA igual, primera vez               |
| `LanguageFlag.test.tsx`       | Renderizado de SVGs UK y España, prop `size`                       |
| `WelcomeApp.test.tsx`         | Renderizado, apertura de CV, links, scroll                         |
| Tests de componentes Welcome  | Animaciones, props, interacciones                                  |

---

## TAREA 5: Tests E2E + Visual con Playwright

### Archivos a crear

| Archivo                                     | Descripción                                 |
| ------------------------------------------- | ------------------------------------------- |
| `tests/e2e/welcome-app.e2e.spec.ts`         | Tests funcionales E2E de Welcome App        |
| `tests/visual/welcome-app.visual.spec.ts`   | Tests de screenshot comparison para Welcome |
| `tests/visual/language-flag.visual.spec.ts` | Tests de screenshot para banderas           |

### Tests funcionales (E2E)

```typescript
// tests/e2e/welcome-app.e2e.spec.ts
import { test, expect } from '@playwright/test';
import { closeDefaultPdfWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Welcome App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await closeDefaultPdfWindow(page);
  });

  test('should open Welcome app from desktop icon', async ({ page }) => {
    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const window = page.locator('[data-testid="window-welcome"]');
    await expect(window).toBeVisible({ timeout: 5000 });
  });

  test('should display correct profile information', async ({ page }) => {
    // Open Welcome app
    await page.locator('[aria-label="Welcome"]').dblclick();
    await page.waitForSelector('[data-testid="window-welcome"]');

    // Check name
    await expect(page.locator('text=Francisco Núñez Palomares')).toBeVisible();

    // Check title
    await expect(page.locator('text=Fullstack Developer & DevOps')).toBeVisible();
  });

  test('should have working LinkedIn link', async ({ page }) => {
    await page.locator('[aria-label="Welcome"]').dblclick();
    await page.waitForSelector('[data-testid="window-welcome"]');

    const linkedinLink = page.locator('a[href*="linkedin.com"]');
    await expect(linkedinLink).toHaveAttribute('href', /linkedin\.com/);
  });

  test('should have working GitHub link', async ({ page }) => {
    await page.locator('[aria-label="Welcome"]').dblclick();
    await page.waitForSelector('[data-testid="window-welcome"]');

    const githubLink = page.locator('a[href*="github.com"]');
    await expect(githubLink).toHaveAttribute('href', 'https://github.com/frannunpal');
  });
});
```

### Tests visuales (screenshot)

```typescript
// tests/visual/welcome-app.visual.spec.ts
import { test, expect } from '@playwright/test';
import { closeDefaultPdfWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Welcome App Visual Tests', () => {
  test('screenshot hero section - light theme', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem(
        'fran-desktop:settings',
        JSON.stringify({
          state: { theme: { mode: 'light' } },
        }),
      );
    });
    await page.reload();
    await closeDefaultPdfWindow(page);

    await page.locator('[aria-label="Welcome"]').dblclick();
    await page.waitForSelector('[data-testid="window-welcome"]');

    const hero = page.locator('[data-testid="hero-section"]');
    await expect(hero).toHaveScreenshot('welcome-hero-light.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('screenshot hero section - dark theme', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem(
        'fran-desktop:settings',
        JSON.stringify({
          state: { theme: { mode: 'dark' } },
        }),
      );
    });
    await page.reload();
    await closeDefaultPdfWindow(page);

    await page.locator('[aria-label="Welcome"]').dblclick();
    await page.waitForSelector('[data-testid="window-welcome"]');

    const hero = page.locator('[data-testid="hero-section"]');
    await expect(hero).toHaveScreenshot('welcome-hero-dark.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('screenshot skills section - animated', async ({ page }) => {
    await page.goto('/');
    await closeDefaultPdfWindow(page);

    await page.locator('[aria-label="Welcome"]').dblclick();
    await page.waitForSelector('[data-testid="window-welcome"]');

    // Scroll to skills section
    await page.locator('[data-testid="skills-section"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000); // Wait for animation

    const skills = page.locator('[data-testid="skills-section"]');
    await expect(skills).toHaveScreenshot('welcome-skills.png', {
      maxDiffPixelRatio: 0.02,
    });
  });
});
```

```typescript
// tests/visual/language-flag.visual.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Language Flag Visual Tests', () => {
  test('screenshot UK flag', async ({ page }) => {
    await page.goto('/');

    // Open settings to see language selector
    await page.locator('[aria-label="Settings"]').dblclick();
    await page.waitForSelector('[data-testid="window-settings"]');

    // Navigate to language section
    const languageSection = page.locator('text=Language').first();
    await languageSection.click();

    const ukFlag = page.locator('[aria-label="English"]');
    await expect(ukFlag).toHaveScreenshot('flag-uk.png', {
      maxDiffPixelRatio: 0.01,
    });
  });

  test('screenshot Spain flag', async ({ page }) => {
    await page.goto('/');

    await page.locator('[aria-label="Settings"]').dblclick();
    await page.waitForSelector('[data-testid="window-settings"]');

    const languageSection = page.locator('text=Language').first();
    await languageSection.click();

    const spainFlag = page.locator('[aria-label="Español"]');
    await expect(spainFlag).toHaveScreenshot('flag-spain.png', {
      maxDiffPixelRatio: 0.01,
    });
  });
});
```

---

## ORDEN DE IMPLEMENTACIÓN

### Fase 1: Bug crítico (IndexedDB)

1. Modificar `src/Shared/Interfaces/IFileSystem.ts`
2. Actualizar `src/Infrastructure/Adapters/IndexedDBFileSystem.ts`
3. Actualizar tests en `src/Infrastructure/Adapters/IndexedDBFileSystem.test.ts`
4. Modificar `src/Presentation/Store/desktopStore.ts`
5. Actualizar tests en `src/Presentation/Store/desktopStore.test.ts`
6. Añadir placeholder SHA en `public/fs-manifest.json`
7. Añadir plugin SHA en `vite.config.ts`

### Fase 2: Bug visual (Banderas)

8. Crear `src/Presentation/Components/Shared/LanguageFlag/LanguageFlag.tsx`
9. Crear `src/Presentation/Components/Shared/LanguageFlag/LanguageFlag.module.css`
10. Crear `src/Presentation/Components/Shared/LanguageFlag/index.ts`
11. Crear `src/Presentation/Components/Shared/LanguageFlag/LanguageFlag.test.tsx`
12. Modificar `src/Presentation/Components/Taskbar/LanguageSelector.tsx`
13. Modificar `src/Presentation/Components/Apps/SettingsApp/sections/LanguageSettings.tsx`

### Fase 3: Welcome App

14. Crear `src/Presentation/Components/Apps/WelcomeApp/constants/profileData.ts`
15. Crear `src/Presentation/Components/Apps/WelcomeApp/WelcomeApp.tsx`
16. Crear `src/Presentation/Components/Apps/WelcomeApp/WelcomeApp.module.css`
17. Crear `src/Presentation/Components/Apps/WelcomeApp/components/HeroSection.tsx`
18. Crear `src/Presentation/Components/Apps/WelcomeApp/components/HeroSection.module.css`
19. Crear `src/Presentation/Components/Apps/WelcomeApp/components/SkillsBar.tsx`
20. Crear `src/Presentation/Components/Apps/WelcomeApp/components/SkillsBar.module.css`
21. Crear `src/Presentation/Components/Apps/WelcomeApp/components/ExperienceCard.tsx`
22. Crear `src/Presentation/Components/Apps/WelcomeApp/components/ExperienceCard.module.css`
23. Crear `src/Presentation/Components/Apps/WelcomeApp/components/TechTags.tsx`
24. Crear `src/Presentation/Components/Apps/WelcomeApp/components/TechTags.module.css`
25. Crear `src/Presentation/Components/Apps/WelcomeApp/components/CircularProgress.tsx`
26. Crear `src/Presentation/Components/Apps/WelcomeApp/components/CircularProgress.module.css`
27. Crear tests unitarios para todos los componentes
28. Actualizar `src/Shared/Constants/apps.ts`
29. Actualizar `src/Presentation/Store/desktopStore.ts` (DESKTOP_APPS)
30. Actualizar `src/Presentation/Components/Window/AppRegistry.tsx`
31. Crear `src/Shared/Locales/en/welcome.json`
32. Crear `src/Shared/Locales/es/welcome.json`
33. Actualizar `src/Shared/Locales/en/apps.json`
34. Actualizar `src/Shared/Locales/es/apps.json`

### Fase 4: Tests E2E + Visual

35. Crear `tests/e2e/welcome-app.e2e.spec.ts`
36. Crear `tests/visual/welcome-app.visual.spec.ts`
37. Crear `tests/visual/language-flag.visual.spec.ts`
38. Actualizar `tests/e2e/desktop-icons.e2e.spec.ts` (añadir Welcome)

### Fase 5: Validación final

39. Ejecutar `npm run test` y verificar tests unitarios
40. Ejecutar `npm run lint` y corregir errores
41. Ejecutar `npm run typecheck` y verificar tipos
42. Ejecutar `npm run build` y verificar build
43. Ejecutar tests E2E con `npx playwright test`
44. Verificar "Burn Everything" en navegador
45. Verificar banderas en Windows
46. Verificar Welcome App en ambos temas (light/dark)

---

## NOTAS IMPORTANTES

### Linter y Typecheck

- NO añadir comentarios innecesarios
- Seguir las reglas de `programming_rules.md`
- Usar imports con alias `@/` como en el resto del proyecto

### Tests

- Todos los archivos nuevos deben tener su test unitario
- Los tests de Domain y Application usan mocks
- Los tests de Presentation usan React Testing Library
- Seguir patrón AAA (Arrange-Act-Assert)

### Commits

- NO hacer commits a menos que el usuario lo pida explícitamente
- Seguir conventional commits: `feat:`, `fix:`, `test:`, etc.

### Animaciones Framer Motion

- Usar `whileInView` con `viewport={{ once: true }}` para animaciones on scroll
- Usar `staggerChildren` para animaciones secuenciales
- Importar de `framer-motion`: `motion`, `useInView`, `useAnimation`

---

## CHECKLIST FINAL

- [ ] Bug IndexedDB resuelto
- [ ] Bug banderas resuelto
- [ ] Welcome App funcional
- [ ] Todos los tests unitarios pasan
- [ ] Todos los tests E2E pasan
- [ ] Todos los tests visuales pasan
- [ ] Lint pasa
- [ ] Typecheck pasa
- [ ] Build pasa
- [ ] Manual testing en navegador completo
