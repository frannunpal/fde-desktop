import { describe, it, expect } from 'vitest';
import { defaultSkin, draculaSkin, nordSkin, getSkinById, getAllSkins } from '../../src/skins';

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

    it('should have macos window control style', () => {
      expect(draculaSkin.windowControlStyle).toBe('macos');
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
      expect(skins.length).toBe(9);
      expect(skins.map(s => s.id)).toContain('default');
      expect(skins.map(s => s.id)).toContain('dracula');
      expect(skins.map(s => s.id)).toContain('nord');
    });
  });
});
