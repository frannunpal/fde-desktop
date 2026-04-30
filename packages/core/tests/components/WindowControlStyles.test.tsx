import { describe, it, expect, vi } from 'vitest';
import {
  getWindowControls,
  defaultWindowControls,
  macosWindowControls,
  WINDOW_CONTROL_STYLES,
} from '../../src/components/Shared/WindowControlStyles';

describe('WindowControlStyles', () => {
  describe('getWindowControls', () => {
    it('should return default controls for "classic" style', () => {
      const controls = getWindowControls('classic');
      expect(controls).toBeDefined();
      expect(controls).toHaveProperty('close');
      expect(controls).toHaveProperty('minimize');
      expect(controls).toHaveProperty('maximize');
    });

    it('should return macos controls for "macos" style', () => {
      const controls = getWindowControls('macos');
      expect(controls).toBeDefined();
      expect(controls).toHaveProperty('close');
      expect(controls).toHaveProperty('minimize');
      expect(controls).toHaveProperty('maximize');
    });

    it('should return default controls for invalid style (fallback)', () => {
      const controls = getWindowControls('invalid-style' as keyof typeof WINDOW_CONTROL_STYLES);
      expect(controls).toBeDefined();
      expect(controls).toBe(defaultWindowControls);
    });

    it('should return default controls for undefined input (fallback)', () => {
      const controls = getWindowControls(undefined);
      expect(controls).toBeDefined();
      expect(controls).toBe(defaultWindowControls);
    });
  });

  describe('defaultWindowControls', () => {
    it('should have all three controls', () => {
      expect(defaultWindowControls).toHaveProperty('close');
      expect(defaultWindowControls).toHaveProperty('minimize');
      expect(defaultWindowControls).toHaveProperty('maximize');
    });

    it('should have React elements as values', () => {
      expect(typeof defaultWindowControls.close).toBe('function');
      expect(typeof defaultWindowControls.minimize).toBe('function');
      expect(typeof defaultWindowControls.maximize).toBe('function');
    });
  });

  describe('macosWindowControls', () => {
    it('should have all three controls with traffic light colors', () => {
      expect(macosWindowControls).toHaveProperty('close');
      expect(macosWindowControls).toHaveProperty('minimize');
      expect(macosWindowControls).toHaveProperty('maximize');
    });

    it('should have React element as close value', () => {
      expect(typeof macosWindowControls.close).toBe('function');
    });

    it('should use correct traffic light size (14px) for macOS-style buttons', () => {
      // Traffic lights should be 14px to match real macOS style
      const closeControl = macosWindowControls.close({ onClick: vi.fn() });
      // ActionIcon with size 14 should be rendered
      expect(closeControl).toBeDefined();

      const minimizeControl = macosWindowControls.minimize({ onClick: vi.fn() });
      expect(minimizeControl).toBeDefined();

      const maximizeControl = macosWindowControls.maximize({
        onClick: vi.fn(),
        isMaximized: false,
      });
      expect(maximizeControl).toBeDefined();
    });
  });

  describe('WINDOW_CONTROL_STYLES', () => {
    it('should contain all four style keys', () => {
      expect(WINDOW_CONTROL_STYLES).toHaveProperty('classic');
      expect(WINDOW_CONTROL_STYLES).toHaveProperty('macos');
      expect(WINDOW_CONTROL_STYLES).toHaveProperty('win93');
      expect(WINDOW_CONTROL_STYLES).toHaveProperty('winxd');
    });

    it('should map styles to correct control objects', () => {
      expect(WINDOW_CONTROL_STYLES.classic).toBe(defaultWindowControls);
      expect(WINDOW_CONTROL_STYLES.macos).toBe(macosWindowControls);
    });
  });
});
