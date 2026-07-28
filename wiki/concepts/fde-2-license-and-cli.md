# License Key System & create-fde-app CLI — Architecture

> FDE-2 implementation. Documents the license-key system and the `create-fde-app` scaffolding CLI.

## 1. License Key System

### Location

`packages/core/src/server/license/` + `packages/core/src/server/routes/license.ts`

### Design

The license system follows the existing hexagonal server pattern. It is signature-based
(HMAC-SHA256) so licenses can be validated offline and tampering is detectable.

```
license/
  types.ts            — LicenseKeyEntity, LicensePlan, LicenseStatus, validation result types
  licenseService.ts   — generation, HMAC signing, verification, activation, revocation
  licenseService.test.ts — 28 unit tests
routes/
  license.ts          — HTTP route handlers + LicenseStore interface + InMemoryLicenseStore
  license.test.ts     — 16 route tests
```

### Key format

`FDE-XXXXX-XXXXX-XXXXX-XXXXX` — 4 groups of 5 characters from a Crockford-base32-ish
alphabet (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, no `I`/`O`/`U` to avoid confusion).

### HMAC signing

- Signing secret: `process.env.FDE_LICENSE_SECRET` (default shipped is a placeholder — **change in production**).
- `signLicense(entity)` computes `HMAC-SHA256(secret, payload)` where payload is
  `keyId|key|plan|seats|customerEmail|createdAt|expiresAt`.
- `verifySignature(entity)` uses `timingSafeEqual` to prevent timing attacks.

### Plans

| Plan       | Default seats | Default max activations |
|------------|--------------|--------------------------|
| starter    | 1            | 1                        |
| pro        | 5            | 5                        |
| enterprise | 25           | 50                       |

### HTTP API

All routes are mounted under `/api/license` in the FDE server (`packages/core/src/server/index.ts`).

| Method | Path                    | Purpose                          |
|--------|-------------------------|----------------------------------|
| POST   | `/api/license/generate` | Create + sign + store a license  |
| POST   | `/api/license/validate` | Check status without activating  |
| POST   | `/api/license/activate` | Activate against a machineId     |
| POST   | `/api/license/revoke`   | Revoke a license                 |
| GET    | `/api/license/list`     | List all (signatures stripped)   |

### Store abstraction

`LicenseStore` interface allows swapping the in-memory store for a Postgres-backed store
later (Weeks 3–4). `InMemoryLicenseStore` ships now. Pass a custom store via
`createFdeServer({ licenseStore })`.

### Client activation flow (starter kit)

The starter kit's `LicenseGate.tsx` component:
1. On first run, no license in `localStorage` → show activation form.
2. User enters key → `POST /api/license/activate` with a `machineId` (generated UUID stored in localStorage).
3. On success, store the key in `localStorage` and render the desktop.
4. On network failure, allow a grace entry if the key matches a previously stored one (offline mode).

## 2. create-fde-app CLI

### Location

`packages/create-fde-app/` — a new workspace package.

```
packages/create-fde-app/
  package.json          — bin: create-fde-app, dependency on @fde-desktop/fde-core
  src/
    index.ts           — public re-exports
    parseArgs.ts       — CLI flag parsing
    scaffold.ts        — validateProjectName, slugify, copyTemplate, scaffold
    utils.ts           — isValidNpmName (strict), toProjectTitle, toDisplayName
    constants.ts       — package names, template path, placeholders
    types.ts           — ScaffoldOptions, CliArgs
    prompts.ts         — interactive prompts (collectOptions)
    cli.ts             — entry point with banner, prompt, install, dev
  template/             — curated starter-kit files (the artifact that gets sold)
  tests/                — 55 tests (constants, index, scaffold, utils)
```

### One-command bootstrap

```bash
bun create @fde-desktop/fde-app my-saas
```

The CLI:
1. Validates and slugifies the project name.
2. Scaffolds the curated template (interpolating `__PROJECT_NAME__`, `__PROJECT_TITLE__`, `__PROJECT_DESCRIPTION__`).
3. Runs `bun install` (installs `@fde-desktop/fde-core`).
4. Optionally starts `bun run dev`.

### Curated template

The default template **excludes demo-only apps** (DOOM, DOS emulator, Cities 3D, Terminal, VS Code server, Storybook).
It includes a clean app shell with the Welcome app and the core built-in apps (Notepad, Files, Settings, Image Viewer,
PDF Viewer, Calendar) that ship with `@fde-desktop/fde-core`. The license activation gate is included by default
(`--no-license` to skip).

Demo apps remain available in the main repository as an example gallery.

### Test count added

- License service: 28 tests
- License routes: 16 tests
- CLI (constants, index, scaffold, utils): 55 tests
- **Total: 99 new tests**, all passing.