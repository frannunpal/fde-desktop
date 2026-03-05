import type { Page } from '@playwright/test';

export interface TestFile {
  name: string;
  folder: string;
  mimeType: string;
  url: string;
}

export interface TestFolder {
  name: string;
  folder: string;
  type: 'folder';
}

export type TestItem = TestFile | TestFolder;

const DEFAULT_TEST_FILES: TestItem[] = [
  {
    name: 'test-readme.md',
    folder: 'Desktop',
    mimeType: 'text/markdown',
    url: 'Desktop/test-readme.md',
  },
  {
    name: 'test-document.pdf',
    folder: 'Desktop',
    mimeType: 'application/pdf',
    url: 'Desktop/test-document.pdf',
  },
  {
    name: 'test-image.jpg',
    folder: 'Desktop',
    mimeType: 'image/jpeg',
    url: 'Desktop/test-image.jpg',
  },
  {
    name: 'test-notes.txt',
    folder: 'Desktop',
    mimeType: 'text/plain',
    url: 'Desktop/test-notes.txt',
  },
  {
    name: 'Documents',
    folder: 'Desktop',
    type: 'folder',
  },
];

export async function setupTestFiles(
  page: Page,
  files: TestItem[] = DEFAULT_TEST_FILES,
): Promise<void> {
  await page.evaluate(testItems => {
    localStorage.setItem('fran-desktop:test-files', JSON.stringify(testItems));
  }, files);
}

export async function clearTestFiles(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem('fran-desktop:test-files');
  });
}

export function getTestFile(name: string): TestItem | undefined {
  return DEFAULT_TEST_FILES.find(f => f.name === name);
}
