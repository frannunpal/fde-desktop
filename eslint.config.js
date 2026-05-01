import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';
import storybook from 'eslint-plugin-storybook';

export default tseslint.config(
  // ========================================
  // Global ignores
  // ========================================
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'public/js-dos/**',
      'electron/dist/**',
      'storybook-static/**',
      'packages/*/dist/**',
      '**/*.stories.tsx',
      '**/*.stories.ts',
      '**/*.test.ts',
      '**/*.test.tsx',
      'packages/cities/src/test-utils/**',
    ],
  },

  // ========================================
  // Main App (src/) - React app with React Refresh
  // ========================================
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettierConfig,
    ],
    plugins: { prettier },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'prettier/prettier': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // ========================================
  // Core Library (packages/core/) - No React Refresh
  // ========================================
  {
    files: ['packages/core/**/*.ts', 'packages/core/**/*.tsx'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      prettierConfig,
    ],
    plugins: { prettier },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'prettier/prettier': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'react-refresh/only-export-components': 'off',
    },
  },

  // ========================================
  // Cities Package (packages/cities/) - Three.js library
  // ========================================
  {
    files: ['packages/cities/**/*.ts', 'packages/cities/**/*.tsx'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, prettierConfig],
    plugins: { prettier },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'prettier/prettier': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'react-refresh/only-export-components': 'off',
      // Allow `any` for Three.js interop
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  // ========================================
  // Chat Package (packages/chat/)
  // ========================================
  {
    files: ['packages/chat/**/*.ts', 'packages/chat/**/*.tsx'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      prettierConfig,
    ],
    plugins: { prettier },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'prettier/prettier': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'react-refresh/only-export-components': 'off',
    },
  },

  // ========================================
  // Config files (JS/MJS/Vite configs)
  // ========================================
  {
    files: ['packages/cities/**/*.ts', 'packages/cities/**/*.tsx'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, prettierConfig],
    plugins: { prettier },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'prettier/prettier': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'react-refresh/only-export-components': 'off',
      // Allow `any` for Three.js interop
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // ========================================
  // Config files (JS/MJS/Vite configs, Storybook)
  // ========================================
  {
    files: [
      '*.js',
      '*.mjs',
      '**/vite.config.ts',
      '**/vitest.config.ts',
      '.storybook/**/*.ts',
      'playwright.config.ts',
    ],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, prettierConfig],
    plugins: { prettier },
    rules: {
      'prettier/prettier': 'error',
    },
  },

  // ========================================
  // Tests, Stories, and Config files (no type checking)
  // ========================================
  {
    files: [
      '**/*.test.ts',
      '**/*.test.tsx',
      '**/*.spec.ts',
      '**/*.spec.tsx',
      '**/*.stories.ts',
      '**/*.stories.tsx',
      '**/test/**/*.ts',
      '**/test/**/*.tsx',
      '**/*.config.ts',
    ],
    extends: [...tseslint.configs.recommended, prettierConfig],
    plugins: { prettier },
    languageOptions: {
      parserOptions: {
        project: false,
        projectService: false,
      },
    },
    rules: {
      'prettier/prettier': 'error',
    },
  },

  // ========================================
  // Storybook
  // ========================================
  ...storybook.configs['flat/recommended'],
);
