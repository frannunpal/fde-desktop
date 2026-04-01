#!/usr/bin/env node

/**
 * Synchronizes the version of packages/core/package.json with the root package.json
 * Run: node scripts/sync-package-version.js
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const rootPackagePath = resolve(process.cwd(), 'package.json');
const corePackagePath = resolve(process.cwd(), 'packages/core/package.json');

try {
  const rootPackage = JSON.parse(readFileSync(rootPackagePath, 'utf-8'));
  const corePackage = JSON.parse(readFileSync(corePackagePath, 'utf-8'));

  const rootVersion = rootPackage.version;
  const coreVersion = corePackage.version;

  if (rootVersion === coreVersion) {
    console.log(`✓ Version already synchronized: ${rootVersion}`);
    process.exit(0);
  }

  console.log(`Updating packages/core/package.json version: ${coreVersion} -> ${rootVersion}`);

  corePackage.version = rootVersion;

  writeFileSync(corePackagePath, JSON.stringify(corePackage, null, 2) + '\n', 'utf-8');

  console.log(`✓ Synchronized version to ${rootVersion}`);
} catch (error) {
  console.error('Error syncing package version:', error.message);
  process.exit(1);
}
