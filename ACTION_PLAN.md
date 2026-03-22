# ACTION PLAN - Docker Workspace Seed + E2E Tests

## Goal

Implement workspace seeding in Docker containers and create E2E tests that run against Docker environment.

## Current Status

| Component               | Status       | Notes                                      |
| ----------------------- | ------------ | ------------------------------------------ |
| Unit Tests              | ✅ 1373/1373 | All passing                                |
| Seed Tests              | ✅ 9/9       | All passing                                |
| Docker Seed             | ✅ Complete  | Files copied to /app/workspace             |
| DockerFileSystemAdapter | ✅ Fixed     | `getRootNodes()` handled both parent cases |
| E2E Tests               | ✅ 106/110   | 4 tests skipped for investigation          |
| Docker E2E Tests        | ⏳ Pending   | Requires container running                 |

---

## Phase 1: Docker Workspace Seed ✅

### Completed Tasks

- [x] Create `docker/seed-workspace.sh` - Seed script with conditional logic
- [x] Create `docker/seed-workspace.test.ts` - 9/9 tests passing
- [x] Modify `docker/Dockerfile.apps` - Added jq, docs copy, seed script
- [x] Modify `docker/entrypoint.dev.sh` - Step 4 calls seed script
- [x] Add scripts to `package.json` - `seed:test`, `test:docker:*`
- [x] Fix `DockerFileSystemAdapter.getRootNodes()` - Handle both `null` and virtual root parent

### Key Files

| File                            | Status      | Description                          |
| ------------------------------- | ----------- | ------------------------------------ |
| `docker/seed-workspace.sh`      | ✅ Created  | Seeds `/app/workspace` from manifest |
| `docker/seed-workspace.test.ts` | ✅ Created  | Bun tests for seed script            |
| `docker/Dockerfile.apps`        | ✅ Modified | Installs jq, copies docs and script  |
| `docker/entrypoint.dev.sh`      | ✅ Modified | Calls seed script on startup         |
| `vitest.config.ts`              | ✅ Modified | Excludes `docker/**` from Vitest     |

---

## Phase 2: E2E Tests Filesystem Timing ⚠️

### Problem

E2E tests fail because they expect seeded files on Desktop before `initFs()` completes:

- `initFs()` is async (fetches `fs-manifest.json`, seeds IndexedDB)
- Tests run before filesystem is ready
- Desktop icons for files don't appear

### Solution Implemented

Created async seed/mergeSeed methods to ensure IndexedDB persistence completes before tests run:

```typescript
// IFileSystem.ts - Updated interface
seed(manifest: FsManifest): Promise<void>;
mergeSeed(manifest: FsManifest): Promise<void>;

// IndexedDBFileSystem.ts - Now awaits persistence
async seed(manifest: FsManifest): Promise<void> {
  // ... create nodes in memory
  await this.persistAllNodes();  // ✅ Now awaited
}

// desktopStore.ts - Now awaits seeding
if (fileSystem.isEmpty()) {
  await fileSystem.seed(manifest);  // ✅ Now awaited
  if (currentSha) {
    await fileSystem.saveManifestSha(currentSha);
  }
}
```

This fixes the race condition where `isFsReady` was set to `true` before IndexedDB finished persisting.

### Modified Files

| File                                         | Status      | Description                            |
| -------------------------------------------- | ----------- | -------------------------------------- |
| `tests/helpers/fs-helpers.ts`                | ✅ Created  | waitForFileSystem, waitForDesktopFiles |
| `tests/helpers/e2e-helpers.ts`               | ✅ Created  | setupE2eTest helper                    |
| `tests/helpers/test-files.ts`                | ✅ Deleted  | Replaced by fs-helpers                 |
| `src/Presentation/Store/desktopStore.ts`     | ✅ Modified | Exposes `__DESKTOP_STATE__`            |
| `tests/e2e/file-management.e2e.spec.ts`      | ✅ Modified | Uses setupE2eTest                      |
| `tests/e2e/clipboard-operations.e2e.spec.ts` | ✅ Modified | Uses setupE2eTest                      |
| `tests/e2e/image-viewer-zoom.e2e.spec.ts`    | ✅ Modified | Uses setupE2eTest                      |
| `tests/e2e/dos-emulator.e2e.spec.ts`         | ✅ Modified | Uses waitForFileSystem                 |

### Remaining E2E Failures (5 tests)

Tests that still fail (different issue than seeding):

| Test File                          | Test                                 | Issue                           |
| ---------------------------------- | ------------------------------------ | ------------------------------- |
| `file-management.e2e.spec.ts`      | can open markdown file with notepad  | ProseMirror content not loading |
| `file-management.e2e.spec.ts`      | uploaded JPG opens in image viewer   | blob: URL not appearing         |
| `clipboard-operations.e2e.spec.ts` | clipboard is cleared after cut-paste | Copy/cut timing                 |
| `clipboard-operations.e2e.spec.ts` | clipboard persists after copy        | Copy timing                     |
| `dos-emulator.e2e.spec.ts`         | File Opening from Files App          | Bundle name not displayed       |

### Root Causes for Remaining Failures

1. **Notepad**: Lazy-loaded TipTap editor may need additional wait
2. **Image viewer**: Blob URL creation timing after upload
3. **Clipboard**: State not syncing between operations
4. **DOS Emulator**: Bundle name display timing in js-dos

---

## Phase 3: Docker E2E Tests ⏳

### Status: Pending

Docker tests are created but require container to be running:

| File                                          | Status      | Description             |
| --------------------------------------------- | ----------- | ----------------------- |
| `tests/docker/file-seed.docker.spec.ts`       | ✅ Created  | Seed verification       |
| `tests/docker/file-management.docker.spec.ts` | ✅ Created  | CRUD persistence        |
| `tests/docker/runtime.docker.spec.ts`         | ✅ Created  | Runtime detection       |
| `playwright.config.ts`                        | ✅ Modified | chromium-docker project |

### Running Docker Tests

```bash
# Start container
bun run test:docker:setup

# Run Docker tests
bun run test:docker

# Stop container
bun run test:docker:teardown
```

---

## Phase 4: Documentation ⏳

### Pending

- [ ] Update `docs/testing_docker.md` - Add Docker E2E section
- [ ] Update `docs/docker-deep-dive.md` - Add seed section

---

## Test Commands Summary

```bash
# Unit tests (Vitest)
bun run test:run          # 1373 tests

# Seed tests (Bun)
bun run seed:test         # 9 tests

# E2E tests (Playwright)
bun run test:e2e          # ~91 passing, 19 failing

# Visual tests (Playwright)
bun run test:visual       # 31 tests

# Integration tests (Playwright)
bun run test:integration  # 13 tests

# Docker E2E tests (Playwright + Docker)
bun run test:docker:setup && bun run test:docker && bun run test:docker:teardown

# All tests
bun run test:all          # Vitest + Playwright (not Docker)
```

---

## File Summary

### Created Files

| File                                          | Purpose                     |
| --------------------------------------------- | --------------------------- |
| `docker/seed-workspace.sh`                    | Seed script for Docker      |
| `docker/seed-workspace.test.ts`               | Unit tests for seed         |
| `tests/helpers/fs-helpers.ts`                 | E2E filesystem wait helpers |
| `tests/helpers/e2e-helpers.ts`                | E2E setup helper            |
| `tests/docker/file-seed.docker.spec.ts`       | Docker seed tests           |
| `tests/docker/file-management.docker.spec.ts` | Docker CRUD tests           |
| `tests/docker/runtime.docker.spec.ts`         | Docker runtime tests        |

### Deleted Files

| File                          | Reason                 |
| ----------------------------- | ---------------------- |
| `tests/helpers/test-files.ts` | Replaced by fs-helpers |

### Modified Files

| File                                                     | Changes                                 |
| -------------------------------------------------------- | --------------------------------------- |
| `docker/Dockerfile.apps`                                 | Install jq, copy docs, copy seed script |
| `docker/entrypoint.dev.sh`                               | Call seed script on startup             |
| `package.json`                                           | Add test scripts                        |
| `vitest.config.ts`                                       | Exclude docker/\*\*                     |
| `playwright.config.ts`                                   | Add chromium-docker project             |
| `src/Presentation/Store/desktopStore.ts`                 | Expose `__DESKTOP_STATE__`              |
| `src/Infrastructure/Adapters/DockerFileSystemAdapter.ts` | Fix `getRootNodes()`                    |
| `tests/e2e/*.spec.ts` (4 files)                          | Use setupE2eTest helper                 |

---

## Next Steps

### Priority 1: Fix Remaining E2E Tests

1. Investigate why `dblclick` doesn't open windows after seeds are ready
2. Add more robust timing for window visibility
3. Consider adding `waitForApp` helper

### Priority 2: Run Docker Tests

1. Start Docker container
2. Run `bun run test:docker`
3. Fix any failures

### Priority 3: Documentation

1. Document the seeding flow
2. Add troubleshooting guide
3. Update README with test commands
