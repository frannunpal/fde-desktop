---
title: Calculator
created: 2026-07-06
updated: 2026-07-06
type: entity
tags: [calculator, core-app]
sources:
  [
    packages/core/src/components/Apps/CalculatorApp/CalculatorApp.tsx,
    packages/core/src/components/Apps/CalculatorApp/CalculatorApp.module.css,
  ]
---

# Calculator

Basic calculator app with standard arithmetic operations, single-window mode.

## Features

- **Digit buttons** — 0-9 with decimal point
- **Operations** — Add, subtract, multiply, divide
- **Clear** — Reset display and state
- **Toggle sign** — ± button
- **Percent** — % button
- **Chained operations** — 2 + 3 + 4 = 9
- **Division by zero** — Shows "Error"
- **Single window** — Only one calculator window allowed

## Registration

Calculator is registered as a core app in:

- `coreApps.ts` — `CalculatorApp` entry with `id: 'calculator'`, `fcIcon: 'FcCalculator'`
- `helperRegistry.ts` — Lazy-loaded via `CalculatorAppLazy`
- `lazyApps.ts` — `export const CalculatorAppLazy = lazy(() => import('../Apps/CalculatorApp/CalculatorApp'));`

## Related

- [[app-registration]] — How apps are registered
- [[window]] — Window entity
