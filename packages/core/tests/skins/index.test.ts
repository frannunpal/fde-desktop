import { describe, it, expect } from 'vitest';
import {
  defaultSkin,
  draculaSkin,
  nordSkin,
  win93Skin,
  win93DarkSkin,
  winXDSkin,
  winXDDarkSkin,
  getSkinById,
  getAllSkins,
} from '../../src/skins';

describe('Skins Registry', () => {
  describe('defaultSkin', () => {
    it('should have id "default"', () => {
      expect(defaultSkin.id).toBe('default');
    });

    it('should not override any colors', () => {
      expect(defaultSkin.colors).toBeUndefined();
      expect(defaultSkin.cssVars).toBeUndefined();
      expect(defaultSkin.windowControls).toBeUndefined();
    });
  });

  describe('draculaSkin', () => {
    it('should have correct colors', () => {
      expect(draculaSkin.id).toBe('dracula');
      expect(draculaSkin.colors?.desktop).toBe('#282a36');
      expect(draculaSkin.colors?.taskbar).toBe('#21222c');
      expect(draculaSkin.colors?.window).toBe('#44475a');
      expect(draculaSkin.colors?.accent).toBe('#bd93f9');
    });

    it('should have CSS vars for rounded corners', () => {
      expect(draculaSkin.cssVars).toBeDefined();
      expect(draculaSkin.cssVars?.['--mantine-radius-sm']).toBe('4px');
      expect(draculaSkin.cssVars?.['--mantine-radius-md']).toBe('6px');
    });

    it('should not have a windowControlStyle (controls are independent of color skins)', () => {
      expect(draculaSkin.windowControlStyle).toBeUndefined();
    });
  });

  describe('nordSkin', () => {
    it('should have correct colors', () => {
      expect(nordSkin.id).toBe('nord');
      expect(nordSkin.colors?.desktop).toBe('#2e3440');
      expect(nordSkin.colors?.taskbar).toBe('#242933');
      expect(nordSkin.colors?.window).toBe('#3b4252');
      expect(nordSkin.colors?.accent).toBe('#88c0d0');
    });

    it('should have softer CSS vars', () => {
      expect(nordSkin.cssVars).toBeDefined();
      expect(nordSkin.cssVars?.['--mantine-radius-sm']).toBe('8px');
      expect(nordSkin.cssVars?.['--mantine-radius-md']).toBe('12px');
    });
  });

  describe('getSkinById', () => {
    it('should return default skin for "default" id', () => {
      const skin = getSkinById('default');
      expect(skin).toBe(defaultSkin);
    });

    it('should return dracula skin for "dracula" id', () => {
      const skin = getSkinById('dracula');
      expect(skin).toBe(draculaSkin);
    });

    it('should return null for unknown id', () => {
      const skin = getSkinById('unknown-skin');
      expect(skin).toBeNull();
    });

    it('should return null for null id', () => {
      const skin = getSkinById(null);
      expect(skin).toBeNull();
    });
  });

  describe('getAllSkins', () => {
    it('should return all registered skins', () => {
      const skins = getAllSkins();
      expect(skins.length).toBe(13);
      expect(skins.map(s => s.id)).toContain('default');
      expect(skins.map(s => s.id)).toContain('dracula');
      expect(skins.map(s => s.id)).toContain('nord');
      expect(skins.map(s => s.id)).toContain('win93');
      expect(skins.map(s => s.id)).toContain('win93-dark');
      expect(skins.map(s => s.id)).toContain('winxd');
      expect(skins.map(s => s.id)).toContain('winxd-dark');
    });
  });

  describe('win93Skin', () => {
    it('should have Win95 teal desktop and silver palette', () => {
      expect(win93Skin.id).toBe('win93');
      expect(win93Skin.mode).toBe('light');
      expect(win93Skin.colors?.desktop).toBe('#008080');
      expect(win93Skin.colors?.taskbar).toBe('#c0c0c0');
      expect(win93Skin.colors?.window).toBe('#c0c0c0');
      expect(win93Skin.colors?.accent).toBe('#000080');
    });

    it('should have zero border radius', () => {
      expect(win93Skin.window?.borderRadius).toBe('0px');
      expect(win93Skin.cssVars?.['--mantine-radius-md']).toBe('0px');
    });
  });

  describe('win93DarkSkin', () => {
    it('should have darkened Win95 palette', () => {
      expect(win93DarkSkin.id).toBe('win93-dark');
      expect(win93DarkSkin.mode).toBe('dark');
      expect(win93DarkSkin.colors?.desktop).toBe('#004040');
      expect(win93DarkSkin.colors?.taskbar).toBe('#2a2a2a');
      expect(win93DarkSkin.colors?.window).toBe('#383838');
      expect(win93DarkSkin.colors?.accent).toBe('#4040a0');
    });

    it('should have zero border radius', () => {
      expect(win93DarkSkin.window?.borderRadius).toBe('0px');
    });
  });

  describe('winXDSkin', () => {
    it('should have XP Luna green/blue/beige palette', () => {
      expect(winXDSkin.id).toBe('winxd');
      expect(winXDSkin.mode).toBe('light');
      expect(winXDSkin.colors?.desktop).toBe('#3a6e41');
      expect(winXDSkin.colors?.taskbar).toBe('#1f3a8a');
      expect(winXDSkin.colors?.window).toBe('#ece9d8');
      expect(winXDSkin.colors?.accent).toBe('#e67822');
    });

    it('should have 4px border radius', () => {
      expect(winXDSkin.window?.borderRadius).toBe('4px');
      expect(winXDSkin.cssVars?.['--mantine-radius-md']).toBe('4px');
    });
  });

  describe('winXDDarkSkin', () => {
    it('should have dark XP Luna palette', () => {
      expect(winXDDarkSkin.id).toBe('winxd-dark');
      expect(winXDDarkSkin.mode).toBe('dark');
      expect(winXDDarkSkin.colors?.desktop).toBe('#1a3a1e');
      expect(winXDDarkSkin.colors?.taskbar).toBe('#0f1f4a');
      expect(winXDDarkSkin.colors?.window).toBe('#2d2b24');
      expect(winXDDarkSkin.colors?.accent).toBe('#c4591a');
    });

    it('should have 4px border radius', () => {
      expect(winXDDarkSkin.window?.borderRadius).toBe('4px');
    });
  });
});
