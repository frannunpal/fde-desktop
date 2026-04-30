import { describe, it, expect } from 'vitest';
import { getAllSkins, getSkinById } from '../../src/skins';

// Skins that override --color-surface-subtle with a solid dark color
const SOLID_TITLEBAR_SKINS = ['win93', 'win93-dark', 'winxd', 'winxd-dark'];

// Light skins whose title bar background is semi-transparent over a light window
const LIGHT_SKINS = getAllSkins().filter(s => s.mode === 'light');
const DARK_SKINS = getAllSkins().filter(s => s.mode === 'dark');

describe('skins — --color-title-bar-text CSS var', () => {
  it('every skin with cssVars defines --color-title-bar-text', () => {
    for (const skin of getAllSkins()) {
      if (!skin.cssVars) continue;
      expect(
        skin.cssVars['--color-title-bar-text'],
        `${skin.id} missing --color-title-bar-text`,
      ).toBeDefined();
    }
  });

  it('dark skins set text to near-white', () => {
    for (const skin of DARK_SKINS) {
      if (!skin.cssVars?.['--color-title-bar-text']) continue;
      const val = skin.cssVars['--color-title-bar-text'];
      // Must contain 255 (white channel) or be #ffffff
      expect(
        val.includes('255') || val === '#ffffff',
        `${skin.id}: expected near-white text, got "${val}"`,
      ).toBe(true);
    }
  });

  it('light skins without solid title bar override set text to near-black', () => {
    const nonRetroLightSkins = LIGHT_SKINS.filter(s => !SOLID_TITLEBAR_SKINS.includes(s.id));
    for (const skin of nonRetroLightSkins) {
      if (!skin.cssVars?.['--color-title-bar-text']) continue;
      const val = skin.cssVars['--color-title-bar-text'];
      expect(
        val.includes('0, 0, 0') || val === '#000000',
        `${skin.id}: expected near-black text, got "${val}"`,
      ).toBe(true);
    }
  });

  it('retro skins with solid blue title bar always use #ffffff text', () => {
    for (const id of SOLID_TITLEBAR_SKINS) {
      const skin = getSkinById(id);
      expect(skin?.cssVars?.['--color-title-bar-text']).toBe('#ffffff');
    }
  });
});

describe('skins — --color-surface-subtle override', () => {
  it('win93 and win93-dark override --color-surface-subtle to #000080', () => {
    expect(getSkinById('win93')?.cssVars?.['--color-surface-subtle']).toBe('#000080');
    expect(getSkinById('win93-dark')?.cssVars?.['--color-surface-subtle']).toBe('#000080');
  });

  it('winxd overrides --color-surface-subtle to #0058e1', () => {
    expect(getSkinById('winxd')?.cssVars?.['--color-surface-subtle']).toBe('#0058e1');
  });

  it('winxd-dark overrides --color-surface-subtle to #0a246a', () => {
    expect(getSkinById('winxd-dark')?.cssVars?.['--color-surface-subtle']).toBe('#0a246a');
  });

  it('non-retro skins do not override --color-surface-subtle', () => {
    const nonRetro = getAllSkins().filter(s => !SOLID_TITLEBAR_SKINS.includes(s.id));
    for (const skin of nonRetro) {
      expect(
        skin.cssVars?.['--color-surface-subtle'],
        `${skin.id} should not override --color-surface-subtle`,
      ).toBeUndefined();
    }
  });
});

describe('skins — border radius', () => {
  it('win93 and win93-dark have 0px border radius', () => {
    for (const id of ['win93', 'win93-dark']) {
      const skin = getSkinById(id);
      expect(skin?.window?.borderRadius).toBe('0px');
      expect(skin?.cssVars?.['--mantine-radius-md']).toBe('0px');
    }
  });

  it('winxd and winxd-dark have 4px border radius', () => {
    for (const id of ['winxd', 'winxd-dark']) {
      const skin = getSkinById(id);
      expect(skin?.window?.borderRadius).toBe('4px');
      expect(skin?.cssVars?.['--mantine-radius-md']).toBe('4px');
    }
  });
});

describe('skins — mode consistency', () => {
  it('every skin has a valid mode', () => {
    for (const skin of getAllSkins()) {
      expect(['light', 'dark']).toContain(skin.mode);
    }
  });

  it('win93 pairs have matching light/dark variants', () => {
    expect(getSkinById('win93')?.mode).toBe('light');
    expect(getSkinById('win93-dark')?.mode).toBe('dark');
  });

  it('winxd pairs have matching light/dark variants', () => {
    expect(getSkinById('winxd')?.mode).toBe('light');
    expect(getSkinById('winxd-dark')?.mode).toBe('dark');
  });

  it('retro light skins have lighter desktop colors than their dark counterparts', () => {
    const win93Light = getSkinById('win93');
    const win93Dark = getSkinById('win93-dark');
    // #008080 vs #004040 — light has higher value
    expect(win93Light?.colors?.desktop).toBe('#008080');
    expect(win93Dark?.colors?.desktop).toBe('#004040');

    const winxdLight = getSkinById('winxd');
    const winxdDark = getSkinById('winxd-dark');
    expect(winxdLight?.colors?.window).toBe('#ece9d8');
    expect(winxdDark?.colors?.window).toBe('#2d2b24');
  });
});
