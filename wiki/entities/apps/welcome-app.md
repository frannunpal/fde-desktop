---
title: Welcome App
created: 2026-04-25
updated: 2026-07-06
type: entity
tags: [welcome-app, custom-app, portfolio, first-visit]
sources:
  [
    src/Presentation/Components/Apps/WelcomeApp/WelcomeApp.tsx,
    src/Presentation/Components/Apps/WelcomeApp/onboarding.json,
  ]
---

# Welcome App

![Welcome App Components](../../assets/welcome-app-components.svg)

Personal portfolio application for FDE Desktop. Opens automatically on first visit only.

## Overview

The Welcome App is a custom app that displays a personal portfolio with:
- Hero section with animated introduction
- Skills bar with technology tags
- Experience timeline with depth control
- Animated Unicode decorations
- Onboarding tour with stable selectors

## First-Visit Behavior (I3)

The Welcome app opens **automatically only on the first visit**:

```typescript
// FdeDesktopContent.tsx
const appToOpen = initialApp ?? APP_IDS.WELCOME;
if (!firstLaunchCompleted) {
  openApp(appToOpen);
  setFirstLaunchCompleted();
}
```

- **First launch** — Welcome opens automatically, `firstLaunchCompleted` flag saved to localStorage
- **Subsequent visits** — Welcome does NOT open automatically
- **Manual opening** — Double-click Welcome icon on desktop opens it normally

## Onboarding Tour

Welcome has an onboarding tour with 3 steps, using stable `data-onboarding-tour-id` selectors:

| Step | Selector | Content |
|------|----------|---------|
| 1 | `[data-onboarding-tour-id="welcome-hero"]` | Skills & Experience overview |
| 2 | `[data-onboarding-tour-id="welcome-skills"]` | Technical skills section |
| 3 | `[data-onboarding-tour-id="welcome-techstack"]` | Technology stack |

The tour uses `data-onboarding-tour-id` attributes for stable element targeting (not fragile nth-child selectors).

## Features

- **HeroSection** — Animated introduction with name and title
- **SkillsBar** — Interactive skills display with technology categories
- **TechTags** — Filterable technology tags
- **ExperienceDepthSelect** — Control timeline detail level
- **UnicodeAnimation** — Decorative braille animations

## Components

```
src/Presentation/Components/Apps/WelcomeApp/
├── WelcomeApp.tsx              # Main app component
├── WelcomeApp.module.css       # Styles
├── WelcomeApp.test.tsx         # Unit tests
├── motionVariants.ts           # Framer Motion variants
├── onboarding.json             # Tour steps with stable selectors
└── components/
    ├── HeroSection.tsx         # Hero with name/title
    ├── HeroSection.module.css
    ├── HeroSection.test.tsx
    ├── SkillsBar.tsx           # Skills display
    ├── SkillsBar.module.css
    ├── SkillsBar.test.tsx
    ├── TechTags.tsx            # Technology tags
    ├── TechTags.module.css
    ├── TechTags.test.tsx
    ├── ExperienceDepthSelect.tsx  # Timeline depth control
    └── ExperienceDepthSelect.module.css
```

## HeroSection

```tsx
import { HeroSection } from './components/HeroSection';

<HeroSection
  name="Francisco Núñez"
  title="Full Stack Developer"
  subtitle="Creating digital experiences"
/>
```

Uses `useUnicodeAnimation` for animated decorations:

```tsx
const spinner = useUnicodeAnimationElement('pulse', {
  className: classes.spinner
});
```

## SkillsBar

Displays skill categories with interactive selection:

```tsx
<SkillsBar
  skills={profileData.skills}
  selectedCategory={selectedCategory}
  onSelectCategory={setSelectedCategory}
/>
```

## TechTags

Filterable technology tags:

```tsx
<TechTags
  technologies={technologies}
  filter={filter}
  onFilterChange={setFilter}
/>
```

## ExperienceDepthSelect

Controls timeline detail level:

```tsx
<ExperienceDepthSelect
  value={depth}
  onChange={setDepth}
  options={['summary', 'detailed', 'full']}
/>
```

## Unicode Animations

The app uses the `useUnicodeAnimation` hook for braille-style animated decorations:

```tsx
import { useUnicodeAnimationElement } from '@fde-desktop/fde-core';

const spinner = useUnicodeAnimationElement('pulse', {
  className: classes.spinner
});

return <>{spinner}</>;
```

Available animations:
- `pulse` — Pulsing braille animation
- `scan` — Scanning line animation
- `wave` — Wave animation

## Integration

Registered in `AppRegistry.tsx`:

```tsx
import { WelcomeApp } from '@presentation/Components/Apps/WelcomeApp';
import welcomeIcon from '@public/Images/icons/welcome.svg';

export const userApps: FdeCustomApp[] = [
  {
    id: 'welcome',
    name: 'Welcome',
    icon: welcomeIcon,
    component: WelcomeApp,
    defaultWindowConfig: {
      width: 800,
      height: 600,
      title: 'Welcome',
    },
  },
  // ... other apps
];
```

## Testing

```bash
# Unit tests
bun test src/Presentation/Components/Apps/WelcomeApp/

# E2E tests
bun run test:e2e tests/e2e/welcome-app.e2e.spec.ts
```

## Related

- [[custom-apps]] — Creating custom apps
- [[app-registration]] — Registering apps
- [[hooks-overview]] — useUnicodeAnimation hook
- [[onboarding-system]] — Tour system
