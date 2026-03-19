# Docker Integration Testing

This document provides a comprehensive testing guide for Docker functionality in fran-desktop.

## Prerequisites

Make sure Docker is running and ports 5173 and 3001 are available:

```bash
# Check Docker status
docker info | head -10

# Check ports are free
lsof -i :5173 || echo "Port 5173 available"
lsof -i :3001 || echo "Port 3001 available"
```

## Phase 1: Build and Start Container

### 1.1 Build Image

```bash
cd /home/francisque/repos/fran-desktop
docker compose build dev
```

**Expected output:**

```
>>> [dev] Installing dependencies...
>>> [build] Installing dependencies...
Image fran-desktop-dev Built
```

### 1.2 Start Container

```bash
docker compose up dev -d
```

**Expected output:**

```
Container fran-desktop-dev-1 Started
```

### 1.3 Check Logs

```bash
docker compose logs dev --tail 50
```

**Expected logs:**

```
[Dev] Injecting Docker runtime flag...
[Dev] Checking dependencies...
[Dev] Checking for dependency updates...
[Server] Starting fran-desktop server...
[Server] Docker mode: true
[Server] Workspace: /app/workspace
[Server] Port: 3001
[Server] Listening on http://localhost:3001
VITE v7.3.1 ready in xxx ms
➜ Local: http://localhost:5173/
```

## Phase 2: Test Runtime Detection

### 2.1 Verify Flag Injection

```bash
curl -s http://localhost:5173/ | grep -o '__IN_DOCKER__[^<]*'
```

**Expected:**

```
__IN_DOCKER__ = true;
```

### 2.2 Test Runtime API Endpoint

```bash
curl -s http://localhost:5173/api/runtime | jq
```

**Expected:**

```json
{
  "docker": true,
  "workspace": "/app/workspace",
  "version": "1.0.0"
}
```

## Phase 3: Test Filesystem API

### 3.1 List Empty Workspace

```bash
curl -s 'http://localhost:5173/api/fs?action=readdir&path=/'
```

**Expected:**

```json
[]
```

### 3.2 Create a File

```bash
curl -X POST 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"test.txt","content":"Hello from Docker!"}'
```

**Expected:**

```json
{
  "path": "test.txt",
  "content": "Hello from Docker!",
  "encoding": "utf-8"
}
```

### 3.3 Read the File

```bash
curl -s 'http://localhost:5173/api/fs?action=read&path=/test.txt'
```

**Expected:**

```json
{
  "path": "/test.txt",
  "content": "Hello from Docker!",
  "encoding": "utf-8"
}
```

### 3.4 Create a Directory

```bash
curl -X PUT 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"my-folder"}'
```

**Expected:**

```json
{
  "path": "my-folder",
  "created": true
}
```

### 3.5 List Files Again

```bash
curl -s 'http://localhost:5173/api/fs?action=readdir&path=/'
```

**Expected:**

```json
[
  {
    "name": "test.txt",
    "path": "/test.txt",
    "type": "file",
    "size": 18,
    "modifiedAt": "2026-03-19T...",
    "createdAt": "1970-01-01T..."
  },
  {
    "name": "my-folder",
    "path": "/my-folder",
    "type": "directory",
    ...
  }
]
```

### 3.6 Create File in Directory

```bash
curl -X POST 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"my-folder/nested.txt","content":"Nested file content"}'
```

### 3.7 Check File Stats

```bash
curl -s 'http://localhost:5173/api/fs?action=stat&path=/test.txt'
```

**Expected:**

```json
{
  "name": "test.txt",
  "path": "/test.txt",
  "type": "file",
  "size": 18,
  "modifiedAt": "...",
  "createdAt": "..."
}
```

### 3.8 Delete a File

```bash
curl -X DELETE 'http://localhost:5173/api/fs?path=/test.txt'
```

**Expected:**

```json
{
  "path": "/test.txt",
  "deleted": true
}
```

## Phase 4: Test Persistence

### 4.1 Restart Container

```bash
docker compose restart dev
sleep 10  # Wait for server to start
```

### 4.2 Verify Files Persist

```bash
curl -s 'http://localhost:5173/api/fs?action=readdir&path=/'
```

**Expected:**

```json
[
  {
    "name": "my-folder",
    "path": "/my-folder",
    "type": "directory",
    ...
  }
]
```

The `my-folder` directory should still exist after restart because workspace is a named volume.

### 4.3 Check Container Workspace

```bash
docker compose exec dev ls -la /app/workspace/
```

**Expected:**

```
total X
drwxr-xr-x X bun bun 4096 Mar 19 XX:XX .
drwxr-xr-x X bun bun 4096 Mar 19 XX:XX ..
drwxr-xr-x X bun bun 4096 Mar 19 XX:XX my-folder
```

## Phase 5: Test Browser Integration

### 5.1 Open Application

```bash
# Open in browser
xdg-open http://localhost:5173/ 2>/dev/null || open http://localhost:5173/
```

### 5.2 Test in Browser Console (F12)

Open DevTools and run these commands:

```javascript
// Test runtime detection
console.log('Runtime:', window.__IN_DOCKER__);
// Expected: true

// Test filesystem API available
console.log('FS API:', window.__FRAN_API__?.fs);
// Expected: DockerFileSystemAdapter {...}

// Test filesystem operations
window.__FRAN_API__.fs.getRootNodes().then(nodes => console.log('Root nodes:', nodes));
// Expected: [] initially, or files created via API

// Create a file via browser
window.__FRAN_API__.fs.createFile('browser-test.txt', 'Created from browser', null);
```

### 5.3 Verify File Created

```bash
curl -s 'http://localhost:5173/api/fs?action=readdir&path=/'
# Should show 'browser-test.txt' in the list
```

## Phase 6: Test Hot Reload

### 6.1 Modify a Source File

```bash
# Add a comment to a file
echo "// Test hot reload" >> src/main.tsx
```

### 6.2 Check Vite Logs

```bash
docker compose logs dev --tail 10
```

**Expected:**

```
[vite] hmr update /src/main.tsx
```

### 6.3 Verify in Browser

The page should automatically reload/update without manual refresh.

### 6.4 Clean Up

```bash
# Remove the comment
git checkout src/main.tsx
```

## Phase 7: Verify All Tests Pass

### 7.1 Run Unit Tests

```bash
# Test getRuntime
bun run test:run src/Shared/Utils/getRuntime.test.ts

# Test DockerFileSystemAdapter
bun run test:run src/Infrastructure/Adapters/DockerFileSystemAdapter.test.ts

# All tests
bun run test:run
```

**Expected:**

```
✓ getRuntime (9 tests)
✓ DockerFileSystemAdapter (9 tests)
✓ desktopStore (13 tests)
...
Test Files  XX passed (XX)
Tests       XX passed (XX)
```

## Phase 8: Full Integration Test Script

Create a test script for quick verification:

```bash
#!/bin/bash
# test-docker-integration.sh

set -e

echo "=== Building Container ==="
docker compose build dev || exit 1

echo "=== Starting Container ==="
docker compose up dev -d || exit 1
sleep 10

echo "=== Testing Runtime Detection ==="
RESULT=$(curl -s http://localhost:5173/api/runtime)
echo "$RESULT"
if [[ ! "$RESULT" =~ '"docker":true' ]]; then
  echo "FAIL: Runtime detection not working"
  exit 1
fi

echo "=== Testing Filesystem API ==="
# Create file
curl -s -X POST 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"integration-test.txt","content":"test"}' > /dev/null

# Read file
RESULT=$(curl -s 'http://localhost:5173/api/fs?action=read&path=/integration-test.txt')
if [[ ! "$RESULT" =~ '"content":"test"' ]]; then
  echo "FAIL: Filesystem read not working"
  exit 1
fi

# Delete file
curl -X DELETE 'http://localhost:5173/api/fs?path=/integration-test.txt' > /dev/null

echo "=== All Tests Passed ==="
docker compose down
```

Make the script executable:

```bash
chmod +x test-docker-integration.sh
./test-docker-integration.sh
```

## Troubleshooting

### Container Won't Start

```bash
# Check logs for errors
docker compose logs dev

# Rebuild from scratch
docker compose down -v
docker compose build --no-cache dev
docker compose up dev
```

### API Returns 404

```bash
# Check if API server is running
docker compose exec dev ps aux | grep bun

# Check port 3001 directly
curl -v http://localhost:3001/api/runtime

# Check if Vite proxy is working
curl -v http://localhost:5173/api/runtime
```

### Files Not Persisting

```bash
# Check if workspace volume exists
docker volume ls | grep workspace

# Inspect volume
docker volume inspect fran-desktop_workspace

# List files in container
docker compose exec dev ls -la /app/workspace/
```

### Hot Reload Not Working

```bash
# Verify volumes are mounted correctly
docker compose exec dev ls -la /app/src/

# Check Vite config
docker compose exec dev cat vite.config.ts | grep proxy

# Restart container
docker compose restart dev
```

### Permission Denied on Files

```bash
# Check file ownership
docker compose exec dev ls -la /app/

# If files are root:root, fix ownership
docker compose exec dev sh -c "chown -R bun:bun /app/workspace"
```

## Test Summary Checklist

| Test                | Command                                  | Expected Result    |
| ------------------- | ---------------------------------------- | ------------------ |
| Runtime flag        | `curl localhost:5173/ \| grep IN_DOCKER` | `true`             |
| API runtime         | `curl localhost:5173/api/runtime`        | `{docker:true}`    |
| Filesystem read     | `curl '...?action=read&path=/test'`      | `{content:...}`    |
| Filesystem write    | `curl -X POST ...`                       | `{path,...}`       |
| Persistence         | `docker compose restart`                 | Files remain       |
| Browser integration | `window.__IN_DOCKER__`                   | `true`             |
| Hot reload          | Modify file                              | HMR update in logs |
| Unit tests          | `bun test:run`                           | All pass           |

## Debug Commands

```bash
# Full container inspection
docker compose exec dev sh
> cat /etc/os-release
> bun --version
> ls -la /app/
> env | grep -E "DOCKER|WORKSPACE"

# Volume inspection
docker volume ls
docker volume inspect fran-desktop_node_modules
docker volume inspect fran-desktop_workspace

# Network inspection
docker network ls
docker network inspect fran-desktop_default

# Complete reset
docker compose down -v           # Stop and remove volumes
docker compose build --no-cache   # Rebuild from scratch
docker compose up dev             # Start fresh
```

## Performance Verification

### Build Time

```bash
# Time the build
time docker compose build dev
# Expected: < 2 minutes with cached layers
```

### Startup Time

```bash
# Time startup
time docker compose up dev -d
# Wait for logs
docker compose logs dev -f
# Expected: < 15 seconds
```

### API Response Time

```bash
# Test API latency
for i in {1..10}; do
  time curl -s http://localhost:5173/api/runtime > /dev/null
done
# Expected: < 50ms per request
```

## Next Steps

After all tests pass:

1. **Integration with frontend**: Open http://localhost:5173 in browser and test file operations through the Files app
2. **Terminal PTY**: Test WebSocket connection for terminal support (Phase 2.4)
3. **Production build**: Test `docker compose build prod` and verify nginx serves correctly
4. **Full test suite**: Run `bun run test:all` to ensure no regressions
