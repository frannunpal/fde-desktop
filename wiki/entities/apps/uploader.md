---
title: Uploader
created: 2025-01-23
updated: 2026-07-06
type: entity
tags: [uploader, core-app]
sources:
  [
    packages/core/src/components/Apps/UploaderApp/UploaderApp.tsx,
    packages/core/src/components/Apps/UploaderApp/UploaderApp.module.css,
  ]
---

# Uploader

Upload assistant with 2-step wizard and hash-based deduplication.

## Steps

1. **Select files** — Choose files and destination folder
2. **Progress display** — Upload progress with status

The previous 4-step wizard (select → preview duplicates → confirm → progress) was simplified to 2 steps.

## Deduplication

Uses SHA-256 hash to detect existing files.

## Related

- [[files-app]] — Receives uploads
