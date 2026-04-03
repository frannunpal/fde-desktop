import { describe, it, expect } from 'vitest';
import {
  WelcomeApp,
  StorybookApp,
  LinkedinApp,
  GithubApp,
  TerminalApp,
  CodeServerApp,
  DosEmulatorApp,
  DoomApp,
  EXTRA_APPS,
  EXTRA_APP_IDS,
} from '../../src/constants/extraApps';

describe.skip('extraApps exports', () => {
  describe('individual app exports', () => {
    it('should export WelcomeApp with correct id', () => {
      expect(WelcomeApp.id).toBe('welcome');
      expect(WelcomeApp.name).toBe('Welcome');
    });

    it('should export StorybookApp with correct id', () => {
      expect(StorybookApp.id).toBe('storybook');
      expect(StorybookApp.name).toBe('Storybook');
    });

    it('should export LinkedinApp with correct id', () => {
      expect(LinkedinApp.id).toBe('linkedin');
      expect(LinkedinApp.name).toBe('LinkedinApp');
    });

    it('should export GithubApp with correct id', () => {
      expect(GithubApp.id).toBe('github');
      expect(GithubApp.name).toBe('GithubApp');
    });

    it('should export TerminalApp with correct id', () => {
      expect(TerminalApp.id).toBe('terminal');
      expect(TerminalApp.name).toBe('Terminal');
    });

    it('should export CodeServerApp with correct id', () => {
      expect(CodeServerApp.id).toBe('code-server');
      expect(CodeServerApp.name).toBe('VS Code');
    });

    it('should export DosEmulatorApp with correct id', () => {
      expect(DosEmulatorApp.id).toBe('dos-emulator');
      expect(DosEmulatorApp.name).toBe('DOS Emulator');
    });

    it('should export DoomApp with correct id', () => {
      expect(DoomApp.id).toBe('doom');
      expect(DoomApp.name).toBe('DOOM');
      expect(DoomApp.autoLoad).toBeDefined();
      expect(DoomApp.autoLoad?.url).toBe('Games/doom.jsdos');
    });
  });

  describe('EXTRA_APPS array', () => {
    it('should contain all extra apps', () => {
      expect(EXTRA_APPS).toHaveLength(8);
      expect(EXTRA_APPS).toContain(WelcomeApp);
      expect(EXTRA_APPS).toContain(StorybookApp);
      expect(EXTRA_APPS).toContain(LinkedinApp);
      expect(EXTRA_APPS).toContain(GithubApp);
      expect(EXTRA_APPS).toContain(TerminalApp);
      expect(EXTRA_APPS).toContain(CodeServerApp);
      expect(EXTRA_APPS).toContain(DosEmulatorApp);
      expect(EXTRA_APPS).toContain(DoomApp);
    });

    it('EXTRA_APP_IDS should match EXTRA_APPS ids', () => {
      const ids = EXTRA_APPS.map(a => a.id);
      expect(EXTRA_APP_IDS).toEqual(ids);
    });
  });
});
