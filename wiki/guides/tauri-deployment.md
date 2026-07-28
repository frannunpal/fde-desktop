---
title: Tauri Desktop Deployment
created: 2026-07-19
updated: 2026-07-19
type: guide
tags: [tauri, desktop, deployment, macos, windows, linux, release]
sources: [raw/../src-tauri/tauri.conf.json, raw/../src-tauri/Cargo.toml]
---

# Tauri Desktop Deployment

Guide for building native desktop installers of FDE Desktop with **Tauri 2** for macOS, Windows, and Linux.

FDE Desktop is a web app (Vite + React + TS) wrapped with Tauri, so the same codebase ships as a
native binary on every desktop OS. The browser/Docker runtime paths are documented separately in
[[docker-quickstart]] and [[runtime-detection]].

## Prerequisites

| Tool         | macOS                        | Windows                      | Linux                                |
| ------------ | ---------------------------- | ---------------------------- | ------------------------------------ |
| Node/Bun     | `bun` ≥ 1.1                  | `bun` ≥ 1.1                  | `bun` ≥ 1.1                          |
| Rust         | stable toolchain             | stable toolchain             | stable toolchain                     |
| System libs  | Xcode CLT                    | WebView2 (preinstalled 11+)  | `webkit2gtk-4.1`, `libayatana-appindicator3`, `librsvg` |
| Bundlers     | `create-dmg` (optional)      | Wix Toolset v3 (for `.msi`)  | `dpkg-deb`, `rpm-build` (optional)   |

Install Rust:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup default stable
```

Linux prerequisites (Debian/Ubuntu):

```bash
sudo apt update
sudo apt install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev \
  libssl-dev libgtk-3-dev dpkg rpm
```

Tauri CLI ships with the repo:

```bash
bun install
```

## Configuration

The canonical Tauri config is [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json):

- `productName`: `FDE Desktop`
- `identifier`: `com.fde.desktop`
- `beforeBuildCommand`: `bun run build` (builds the web frontend into `dist/`)
- `frontendDist`: `../dist`
- `bundle.targets`: `all` (produces every installer format the host OS supports)
- `bundle.icon`: png/icns/ico set under `src-tauri/icons/`

> The desktop app reuses the web `dist/` output. Build the web app first, then bundle with Tauri.

## Build commands

```bash
# Production installers for the host OS (builds web + Rust + bundles)
bun run tauri:build

# Debug build (faster compile, larger binary, with devtools)
bun run tauri:build:debug
```

`bun run tauri:build` is the script in `package.json`:

```json
{
  "tauri:build": "bun run build && tauri build",
  "tauri:build:debug": "bun run build && tauri build --debug"
}
```

You can scope output to one format:

```bash
bun run build && bunx tauri build --bundles dmg        # macOS .dmg
bun run build && bunx tauri build --bundles app       # macOS .app folder
bun run build && bunx tauri build --bundles msi       # Windows .msi
bun run build && bunx tauri build --bundles nsis      # Windows .exe installer
bun run build && bunx tauri build --bundles deb       # Linux .deb
bun run build && bunx tauri build --bundles rpm       # Linux .rpm
bun run build && bunx tauri build --bundles appimage  # Linux AppImage
```

Artifacts land in `src-tauri/target/release/bundle/`.

## macOS

Cross-arch builds (Apple Silicon + Intel) on one machine:

```bash
# On an Apple Silicon Mac — build both arches and merge into a universal .app
rustup target add aarch64-apple-darwin x86_64-apple-darwin
bun run build && bunx tauri build --target universal-apple-darwin
```

Output:

- `src-tauri/target/universal-apple-darwin/release/bundle/dmg/FDE Desktop_*.dmg`
- `src-tauri/target/universal-apple-darwin/release/bundle/macos/FDE Desktop.app`

**Signing & notarization** (required for distribution outside the App Store):

1. Obtain a Developer ID Application certificate from Apple.
2. Set environment variables before building:

   ```bash
   export APPLE_SIGNING_IDENTITY="Developer ID Application: Your Name (TEAMID)"
   export APPLE_ID="you@example.com"
   export APPLE_PASSWORD="<app-specific password>"   # https://appleid.apple.com > Sign-In & Security
   export APPLE_TEAM_ID="TEAMID"
   bunx tauri build --target universal-apple-darwin
   ```

3. Tauri signs the `.app` and `.dmg`, submits to Apple for notarization, and staples the ticket.

Without signing, the binary still runs on the dev machine but Gatekeeper blocks double-click
launch for other users. Distribute unsigned builds via direct download with documented
`xattr -d com.apple.quarantine "FDE Desktop.app"` workaround for testers.

## Windows

```bash
# Build a standalone .exe installer (NSIS) and .msi (WiX) on a Windows host
bun run tauri:build
```

Output:

- `src-tauri/target/release/bundle/nsis/FDE Desktop_*-setup.exe`
- `src-tauri/target/release/bundle/msi/FDE Desktop_*.msi`

WebView2 is preinstalled on Windows 11 and recent Windows 10 updates. For offline Windows 10
machines, bundle the [WebView2 Evergreen Bootstrapper](https://developer.microsoft.com/microsoft-edge/webview2/)
or use the Fixed Version runtime (`tauri.conf.json` → `bundle.windows.webviewInstallMode`).

**Code signing** (recommended):

```powershell
$env:TAURI_SIGNING_PRIVATE_KEY="<base64 pfx>"
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD="<password>"
bunx tauri build
```

For cross-building from macOS/Linux, use a Windows VM or GitHub Actions runner with `windows-latest`
(see [[cloud-deployment]] for CI examples). Tauri does not support cross-compiling to Windows
from a non-Windows host.

## Linux

```bash
# .deb, .rpm, and AppImage generated in one build
bun run tauri:build
```

Output:

- `src-tauri/target/release/bundle/deb/fde-desktop_*_amd64.deb`
- `src-tauri/target/release/bundle/appimage/FDE Desktop_*.AppImage`
- `src-tauri/target/release/bundle/rpm/fde-desktop-*.rpm` (if `rpm-build` installed)

Install on a Debian/Ubuntu host:

```bash
sudo apt install ./fde-desktop_*_amd64.deb
```

Run as a portable binary:

```bash
chmod +x "FDE Desktop_*.AppImage"
./"FDE Desktop_*.AppImage"
```

## Multi-arch builds with CI

Tauri cannot cross-compile between OSes; use GitHub Actions matrix runners:

```yaml
# .github/workflows/desktop-release.yml
name: Desktop release
on: { push: { tags: ['v*'] } }
jobs:
  build:
    strategy: { matrix: { os: [macos-latest, windows-latest, ubuntu-latest] } }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      - uses: dtolnay/rust-toolchain@stable
        with:
          targets: ${{ matrix.os == 'macos-latest' && 'aarch64-apple-darwin,x86_64-apple-darwin' || '' }}
      - if: matrix.os == 'ubuntu-latest'
        run: |
          sudo apt update
          sudo apt install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libssl-dev libgtk-3-dev
      - run: bun install
      - if: matrix.os == 'macos-latest'
        run: bun run build && bunx tauri build --target universal-apple-darwin
        env:
          APPLE_SIGNING_IDENTITY: ${{ secrets.APPLE_SIGNING_IDENTITY }}
          APPLE_ID: ${{ secrets.APPLE_ID }}
          APPLE_PASSWORD: ${{ secrets.APPLE_PASSWORD }}
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
      - if: matrix.os != 'macos-latest'
        run: bun run tauri:build
      - uses: softprops/action-gh-release@v2
        with:
          files: |
            src-tauri/target/**/bundle/dmg/*.dmg
            src-tauri/target/**/bundle/nsis/*-setup.exe
            src-tauri/target/**/bundle/msi/*.msi
            src-tauri/target/**/bundle/deb/*.deb
            src-tauri/target/**/bundle/rpm/*.rpm
            src-tauri/target/**/bundle/appimage/*.AppImage
```

## Release checklist

1. Bump version in `package.json` (Tauri reads it via `tauri.conf.json` → `version: "../package.json"`).
2. Run `bun run sync-version` to propagate the version to workspace packages.
3. Build locally on each target OS (or push a `v*` tag to trigger the matrix CI above).
4. Smoke-test the installer on a clean VM (no Bun/Node/Rust installed).
5. Upload signed artifacts to GitHub Release, website download, and the in-app updater manifest.
6. Update the in-app `Welcome` app changelog and the project `CHANGELOG` notes.

## Troubleshooting

| Symptom                                       | Cause / Fix                                                                                     |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `error: linking with cc failed` on Linux     |Missing `webkit2gtk-4.1`, `libayatana-appindicator3`, or `librsvg` dev packages                  |
| Blank window on first launch                   | `frontendDist` path not built — run `bun run build` before `tauri build`                       |
| macOS .dmg fails to open on other Macs         |Unsigned + quarantined. Sign + notarize, or instruct user to `xattr -d com.apple.quarantine`    |
| NSIS installer warning on Windows              | Unsigned binary. Configure `TAURI_SIGNING_PRIVATE_KEY` for Authenticode signature              |
| AppImage segfault on Wayland                   | Run with `--no-sandbox` or set `GTK_USE_PORTAL=1`                                              |
| `tauri build` rebuilds web app twice          | The `beforeBuildCommand` already runs `bun run build`; avoid chaining another `build` upfront   |

## See also

- [[runtime-detection]] — Detecting browser vs. Docker vs. Tauri at runtime
- [[runtime-flags]] — `__FDE_IN_DOCKER__`, `__IS_DEV__`, and Tauri detection
- [[cloud-deployment]] — Hosting the web app on Vercel, Railway, Fly.io
- [[docker-production]] — Docker deployment (alternative to native installers)
- [Tauri 2 docs](https://v2.tauri.app/distribute/)