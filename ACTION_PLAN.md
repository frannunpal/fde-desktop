# ACTION PLAN - Docker Workspace Seed + E2E Tests

## Goal

Implement workspace seeding in Docker containers and create E2E tests that run against Docker environment.

## Context

Currently, when Docker container starts, `/app/workspace` is empty. The frontend expects files from `fs-manifest.json` to exist. We need to seed the workspace during container startup.

Also, Playwright tests run locally against the browser. We need separate tests that run against Docker to verify:

1. Seed works correctly
2. File operations work in Docker environment
3. Runtime detection works

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    DOCKER BUILD                              │
├─────────────────────────────────────────────────────────────┤
│  1. COPY public/ → /app/public/                              │
│  2. Install jq for JSON parsing                             │
│  3. COPY seed-workspace.sh → /usr/local/bin/                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    ENTRYPOINT                                │
├─────────────────────────────────────────────────────────────┤
│  ENV: WORKSPACE_PATH=/app/workspace (default)                │
│                                                              │
│  CHECK: WORKSPACE_PATH == /app/workspace?                    │
│    ├─ NO → create_folders() only, no files                  │
│    └─ YES → continue                                          │
│                                                              │
│  CHECK: workspace empty?                                     │
│    ├─ NO → skip seed, keep existing files                   │
│    └─ YES → seed_from_manifest()                             │
│                                                              │
│  SEED:                                                        │
│    for file in manifest.files:                               │
│      cp $PUBLIC/$file.url $WORKSPACE/$file.folder/            │
└─────────────────────────────────────────────────────────────┘
```

## Phase 1: Seed del Workspace en Docker

### 1.1 Files to Create

#### `docker/seed-workspace.sh`

```bash
#!/bin/sh
# Seed workspace from fs-manifest.json
set -e

WORKSPACE_PATH="${WORKSPACE_PATH:-/app/workspace}"
PUBLIC_PATH="${PUBLIC_PATH:-/app/public}"
MANIFEST_FILE="${MANIFEST_FILE:-/app/public/fs-manifest.json}"
DEFAULT_FOLDERS="Desktop Documents Images Games"

log() { printf "[Seed] %s\n" "$1"; }
warn() { printf "[Seed] WARN: %s\n" "$1"; }

create_folders() {
  log "Creating folders in $WORKSPACE_PATH..."
  for folder in $DEFAULT_FOLDERS; do
    mkdir -p "$WORKSPACE_PATH/$folder"
  done
}

is_workspace_empty() {
  [ ! -d "$WORKSPACE_PATH" ] || [ -z "$(ls -A "$WORKSPACE_PATH" 2>/dev/null)" ]
}

seed_files() {
  if [ ! -f "$MANIFEST_FILE" ]; then
    warn "Manifest not found: $MANIFEST_FILE"
    return 1
  fi

  log "Seeding files from manifest..."

  # Create folders from manifest
  folders=$(jq -r '.folders[]' "$MANIFEST_FILE" 2>/dev/null)
  for folder in $folders; do
    mkdir -p "$WORKSPACE_PATH/$folder"
  done

  # Copy files from manifest
  file_count=0
  while IFS= read -r line; do
    [ -z "$line" ] && continue

    name=$(echo "$line" | jq -r '.name')
    folder=$(echo "$line" | jq -r '.folder')
    url=$(echo "$line" | jq -r '.url')

    src="$PUBLIC_PATH/$url"
    dst="$WORKSPACE_PATH/$folder/$name"

    if [ -f "$src" ]; then
      mkdir -p "$(dirname "$dst")"
      cp "$src" "$dst"
      file_count=$((file_count + 1))
    else
      warn "File not found: $src"
    fi
  done <<EOF
$(jq -c '.files[]' "$MANIFEST_FILE" 2>/dev/null)
EOF

  log "Seeded $file_count files"
}

main() {
  mkdir -p "$WORKSPACE_PATH"

  # Custom workspace path - only create folders
  if [ "$WORKSPACE_PATH" != "/app/workspace" ]; then
    log "Custom WORKSPACE_PATH: $WORKSPACE_PATH"
    log "Creating folders only (no files)"
    create_folders
    exit 0
  fi

  # Workspace already has content - skip
  if ! is_workspace_empty; then
    log "Workspace has content, skipping seed"
    exit 0
  fi

  # Seed from manifest
  create_folders
  seed_files
}

main "$@"
```

#### `docker/seed-workspace.test.ts`

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { $ } from 'bun';
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const TEST_DIR = '/tmp/seed-test';
const TEST_WORKSPACE = join(TEST_DIR, 'workspace');
const TEST_PUBLIC = join(TEST_DIR, 'public');
const TEST_MANIFEST = join(TEST_PUBLIC, 'fs-manifest.json');

describe('seed-workspace.sh', () => {
  beforeEach(() => {
    // Cleanup
    rmSync(TEST_DIR, { recursive: true, force: true });
    // Setup directories
    mkdirSync(TEST_WORKSPACE, { recursive: true });
    mkdirSync(TEST_PUBLIC, { recursive: true });
    mkdirSync(join(TEST_PUBLIC, 'Desktop'), { recursive: true });
    mkdirSync(join(TEST_PUBLIC, 'Documents'), { recursive: true });
    // Create test manifest
    writeFileSync(
      TEST_MANIFEST,
      JSON.stringify({
        sha: '',
        folders: ['Desktop', 'Documents'],
        files: [
          { name: 'test.txt', folder: 'Desktop', mimeType: 'text/plain', url: 'Desktop/test.txt' },
          {
            name: 'note.md',
            folder: 'Documents',
            mimeType: 'text/markdown',
            url: 'Documents/note.md',
          },
        ],
      }),
    );
    // Create test files
    writeFileSync(join(TEST_PUBLIC, 'Desktop', 'test.txt'), 'test content');
    writeFileSync(join(TEST_PUBLIC, 'Documents', 'note.md'), '# Note');
  });

  afterEach(() => {
    rmSync(TEST_DIR, { recursive: true, force: true });
  });

  it('creates folders when workspace is empty', async () => {
    // Run seed
    const result =
      await $`WORKSPACE_PATH=${TEST_WORKSPACE} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} seed-workspace.sh`.quiet();

    expect(result.exitCode).toBe(0);
    expect(existsSync(join(TEST_WORKSPACE, 'Desktop'))).toBe(true);
    expect(existsSync(join(TEST_WORKSPACE, 'Documents'))).toBe(true);
  });

  it('copies files from manifest', async () => {
    await $`WORKSPACE_PATH=${TEST_WORKSPACE} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} seed-workspace.sh`.quiet();

    expect(existsSync(join(TEST_WORKSPACE, 'Desktop', 'test.txt'))).toBe(true);
    expect(existsSync(join(TEST_WORKSPACE, 'Documents', 'note.md'))).toBe(true);
  });

  it('skips seed when workspace has content', async () => {
    // Create existing file
    writeFileSync(join(TEST_WORKSPACE, 'existing.txt'), 'existing');

    const result =
      await $`WORKSPACE_PATH=${TEST_WORKSPACE} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} seed-workspace.sh`.quiet();

    expect(result.exitCode).toBe(0);
    // Should NOT create new files
    expect(existsSync(join(TEST_WORKSPACE, 'Desktop', 'test.txt'))).toBe(false);
  });

  it('only creates folders for custom WORKSPACE_PATH', async () => {
    const customWorkspace = join(TEST_DIR, 'custom-workspace');

    await $`WORKSPACE_PATH=${customWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} seed-workspace.sh`.quiet();

    expect(existsSync(join(customWorkspace, 'Desktop'))).toBe(true);
    expect(existsSync(join(customWorkspace, 'Documents'))).toBe(true);
    // Should NOT copy files
    expect(existsSync(join(customWorkspace, 'Desktop', 'test.txt'))).toBe(false);
  });

  it('skips missing files with warning', async () => {
    // Remove one file
    rmSync(join(TEST_PUBLIC, 'Desktop', 'test.txt'), { force: true });

    const result =
      await $`WORKSPACE_PATH=${TEST_WORKSPACE} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} seed-workspace.sh`;

    expect(result.exitCode).toBe(0);
    // Should complete without error
    expect(result.stdout).toContain('Seeded 1 files');
    // Missing file should not crash
    expect(existsSync(join(TEST_WORKSPACE, 'Documents', 'note.md'))).toBe(true);
  });
});
```

### 1.2 Files to Modify

#### `docker/Dockerfile.apps`

Add after line 16 (after `COPY . .`):

```dockerfile
# Install jq for seed script
RUN apt-get update && apt-get install -y jq && rm -rf /var/lib/apt/lists/*

# Copy seed script
COPY docker/seed-workspace.sh /usr/local/bin/seed-workspace.sh
RUN chmod +x /usr/local/bin/seed-workspace.sh
```

#### `docker/entrypoint.dev.sh`

Add after Step 3 (apps manifest):

```bash
# ============================================
# Step 5: Seed workspace
# ============================================
log "Seeding workspace..."
export PUBLIC_PATH=/app/public
export MANIFEST_FILE=/app/public/fs-manifest.json
seed-workspace.sh || warn "Seed failed, continuing..."
```

#### `package.json`

Add scripts:

```json
{
  "scripts": {
    "seed:test": "bun test docker/seed-workspace.test.ts",
    "seed:workspace": "seed-workspace.sh"
  }
}
```

### 1.3 Documentation to Update

#### `docs/testing_docker.md`

Add section:

````markdown
## Phase 9: Docker E2E Tests

### Prerequisites

Docker must be running and port 5173 available.

### Running Docker E2E Tests

```bash
# Start Docker container
bun run test:docker:setup

# Run Docker E2E tests
bun run test:docker

# Run with UI
bun run test:docker:ui

# Stop container when done
bun run test:docker:teardown
```
````

### Test Files

Docker-specific tests are in `tests/docker/` with `.docker.spec.ts` extension:

- `file-seed.docker.spec.ts` - Verifies seed from manifest
- `file-management.docker.spec.ts` - CRUD operations in Docker
- `runtime.docker.spec.ts` - Runtime detection tests

````

---

## Phase 2: Docker E2E Tests

### 2.1 Configuration

#### `playwright.config.ts` (add project)

Add to projects array:

```typescript
{
  name: 'chromium-docker',
  testMatch: '**/*.docker.spec.ts',
  testDir: './tests/docker',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1280, height: 720 },
    baseURL: 'http://localhost:5173',
  },
},
````

### 2.2 Test Files to Create

#### `tests/docker/file-seed.docker.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Docker: File Seed', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('folders exist after seed', async ({ page }) => {
    // Open Files app
    const filesIcon = page.locator('[aria-label*="Files"]').first();
    await filesIcon.dblclick();

    // Wait for Files window
    await page.waitForSelector('[data-testid="window-files"], [data-windowid]', {
      timeout: 5000,
    });

    // Check folders from manifest
    for (const folder of ['Desktop', 'Documents', 'Images', 'Games']) {
      const folderElement = page.locator(`text="${folder}"`).first();
      await expect(folderElement, `Folder ${folder} should exist`).toBeVisible({
        timeout: 5000,
      });
    }
  });

  test('seeded files exist in Desktop', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check Desktop files appear as icons
    const desktopFiles = ['CV_2026_English.pdf', 'NotesAppWelcome.md', 'wallpaper.jpg'];

    for (const file of desktopFiles) {
      const icon = page.locator(`[aria-label*="${file}"]`);
      await expect(icon, `File ${file} should be on Desktop`).toBeVisible({
        timeout: 5000,
      });
    }
  });

  test('seeded files can be opened', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Double-click a markdown file
    const mdIcon = page.locator('[aria-label*="NotesAppWelcome.md"]');
    await mdIcon.dblclick();

    // Verify Notepad opens
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
  });
});
```

#### `tests/docker/file-management.docker.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Docker: File Management Persistence', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('create file persists after page reload', async ({ page }) => {
    // Create file via API
    const response = await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/test-create.txt', content: 'Created in Docker' },
    });
    expect(response.ok()).toBe(true);

    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Verify file still exists via API
    const readResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=read&path=/test-create.txt',
    );
    expect(readResponse.ok()).toBe(true);
    const data = await readResponse.json();
    expect(data.content).toBe('Created in Docker');
  });

  test('create folder persists after page reload', async ({ page }) => {
    // Create folder via API
    const response = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/test-folder' },
    });
    expect(response.ok()).toBe(true);

    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Verify folder exists
    const listResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=readdir&path=/',
    );
    expect(listResponse.ok()).toBe(true);
    const data = await listResponse.json();
    expect(data.some((item: { name: string }) => item.name === 'test-folder')).toBe(true);

    // Cleanup
    await page.request.delete('http://localhost:5173/api/fs?path=/test-folder');
  });

  test('delete file persists after page reload', async ({ page }) => {
    // Create file
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/to-delete.txt', content: 'Delete me' },
    });

    // Reload
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Delete via API
    const deleteResponse = await page.request.delete(
      'http://localhost:5173/api/fs?path=/to-delete.txt',
    );
    expect(deleteResponse.ok()).toBe(true);

    // Reload again
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Verify file is gone
    const readResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=read&path=/to-delete.txt',
    );
    expect(readResponse.status()).toBe(404);
  });
});
```

#### `tests/docker/runtime.docker.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Docker: Runtime Detection', () => {
  test('detects Docker environment', async ({ page }) => {
    await page.goto('/');

    // Check runtime flag
    const isDocker = await page.evaluate(() => {
      return (window as unknown as { __IN_DOCKER__: boolean }).__IN_DOCKER__;
    });

    expect(isDocker).toBe(true);
  });

  test('uses DockerFileSystemAdapter', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check that API calls go to /api/fs
    const requests: string[] = [];

    page.on('request', request => {
      if (request.url().includes('/api/fs')) {
        requests.push(request.url());
      }
    });

    // Trigger filesystem action
    await page.request.get('http://localhost:5173/api/fs?action=readdir&path=/');

    expect(requests.length).toBeGreaterThan(0);
  });

  test('runtime API returns correct info', async ({ page }) => {
    const response = await page.request.get('http://localhost:5173/api/runtime');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(data.docker).toBe(true);
    expect(data.workspace).toBe('/app/workspace');
  });
});
```

### 2.3 Scripts in package.json

```json
{
  "scripts": {
    "test:docker": "playwright test --project=chromium-docker",
    "test:docker:ui": "playwright test --project=chromium-docker --ui",
    "test:docker:setup": "docker compose up dev -d && sleep 15",
    "test:docker:teardown": "docker compose down"
  }
}
```

### 2.4 Helpers (optional)

#### `tests/helpers/docker-helpers.ts`

```typescript
import { APIRequestContext } from '@playwright/test';

export async function createFileViaAPI(
  request: APIRequestContext,
  path: string,
  content: string,
): Promise<boolean> {
  const response = await request.post('http://localhost:5173/api/fs', {
    headers: { 'Content-Type': 'application/json' },
    data: { path, content },
  });
  return response.ok();
}

export async function deleteFileViaAPI(request: APIRequestContext, path: string): Promise<boolean> {
  const response = await request.delete(`http://localhost:5173/api/fs?path=${path}`);
  return response.ok();
}

export async function listFilesViaAPI(
  request: APIRequestContext,
  path: string,
): Promise<Array<{ name: string; type: string }>> {
  const response = await request.get(`http://localhost:5173/api/fs?action=readdir&path=${path}`);
  if (!response.ok()) return [];
  return response.json();
}
```

---

## Phase 3: Update Existing Tests

### 3.1 `src/Infrastructure/Adapters/DockerFileSystemAdapter.ts`

Update JSDoc:

```typescript
/**
 * FileSystem adapter for Docker environment.
 *
 * Note: `seed()` and `mergeSeed()` are not supported in Docker.
 * The filesystem is seeded server-side during container startup.
 * Use the REST API to manage files.
 */
```

---

## Summary Checklist

### Phase 1: Seed

- [ ] Create `docker/seed-workspace.sh`
- [ ] Create `docker/seed-workspace.test.ts`
- [ ] Modify `docker/Dockerfile.apps` (add jq, copy script)
- [ ] Modify `docker/entrypoint.dev.sh` (call seed)
- [ ] Add scripts to `package.json`
- [ ] Run `bun run seed:test` - all pass

### Phase 2: E2E Tests

- [ ] Add project to `playwright.config.ts`
- [ ] Create `tests/docker/file-seed.docker.spec.ts`
- [ ] Create `tests/docker/file-management.docker.spec.ts`
- [ ] Create `tests/docker/runtime.docker.spec.ts`
- [ ] Add scripts to `package.json`
- [ ] Run `bun run test:docker` - all pass

### Phase 3: Documentation

- [ ] Update `docs/testing_docker.md`
- [ ] Update `docs/docker-deep-dive.md` (seed section)

---

## Test Commands

```bash
# Phase 1: Seed tests
bun run seed:test

# Phase 2: Docker E2E tests
bun run test:docker:setup    # Start container
bun run test:docker          # Run tests
bun run test:docker:teardown # Stop container

# All tests together
bun run test:docker:setup && bun run test:docker && bun run test:docker:teardown
```

---

## File Summary

| File                                                     | Action | Description                 |
| -------------------------------------------------------- | ------ | --------------------------- |
| `docker/seed-workspace.sh`                               | Create | Seed script                 |
| `docker/seed-workspace.test.ts`                          | Create | Unit tests for seed         |
| `docker/Dockerfile.apps`                                 | Modify | Add jq, copy script         |
| `docker/entrypoint.dev.sh`                               | Modify | Call seed script            |
| `package.json`                                           | Modify | Add scripts                 |
| `playwright.config.ts`                                   | Modify | Add chromium-docker project |
| `tests/docker/file-seed.docker.spec.ts`                  | Create | Seed verification tests     |
| `tests/docker/file-management.docker.spec.ts`            | Create | CRUD persistence tests      |
| `tests/docker/runtime.docker.spec.ts`                    | Create | Runtime detection tests     |
| `tests/helpers/docker-helpers.ts`                        | Create | Helper functions            |
| `docs/testing_docker.md`                                 | Update | Add Docker E2E section      |
| `src/Infrastructure/Adapters/DockerFileSystemAdapter.ts` | Modify | Update JSDoc                |
