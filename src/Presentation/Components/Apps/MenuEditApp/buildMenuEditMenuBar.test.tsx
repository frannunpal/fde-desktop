import { describe, it, expect } from 'vitest';
import { buildMenuEditMenuBar } from './buildMenuEditMenuBar';
import type { AppMenuDropdown } from '@/Shared/Interfaces/IAppMenuElement';

describe('buildMenuEditMenuBar', () => {
  it('should return a menu with File menu', () => {
    const onClose = () => {};
    const menuBar = buildMenuEditMenuBar(onClose);

    expect(menuBar).toHaveLength(1);
    const fileMenu = menuBar[0] as AppMenuDropdown;
    expect(fileMenu.type).toBe('menu');
    expect(fileMenu.label).toBe('File');
  });

  it('should have correct icon for File menu', () => {
    const onClose = () => {};
    const menuBar = buildMenuEditMenuBar(onClose);

    const fileMenu = menuBar[0] as AppMenuDropdown;
    expect(fileMenu.icon).toBe('FcFile');
  });

  it('should have New Folder item', () => {
    const onClose = () => {};
    const menuBar = buildMenuEditMenuBar(onClose);

    const fileMenu = menuBar[0] as AppMenuDropdown;
    const newFolderItem = fileMenu.items.find(
      item => item.type === 'item' && item.label === 'New Folder',
    );

    expect(newFolderItem).toBeDefined();
    expect(newFolderItem?.type).toBe('item');
    if (newFolderItem?.type === 'item') {
      expect(newFolderItem.icon).toBe('FcPlus');
    }
  });

  it('should have Close item', () => {
    const onClose = () => {};
    const menuBar = buildMenuEditMenuBar(onClose);

    const fileMenu = menuBar[0] as AppMenuDropdown;
    const closeItem = fileMenu.items.find(item => item.type === 'item' && item.label === 'Close');

    expect(closeItem).toBeDefined();
    expect(closeItem?.type).toBe('item');
    if (closeItem?.type === 'item') {
      expect(closeItem.icon).toBe('FcClose');
    }
  });

  it('should call onClose when Close is clicked', () => {
    let called = false;
    const onClose = () => {
      called = true;
    };
    const menuBar = buildMenuEditMenuBar(onClose);

    const fileMenu = menuBar[0] as AppMenuDropdown;
    const closeItem = fileMenu.items.find(item => item.type === 'item' && item.label === 'Close');

    if (closeItem?.type === 'item' && closeItem.onClick) {
      closeItem.onClick();
      expect(called).toBe(true);
    }
  });

  it('should have divider between New Folder and Close', () => {
    const onClose = () => {};
    const menuBar = buildMenuEditMenuBar(onClose);

    const fileMenu = menuBar[0] as AppMenuDropdown;
    const dividerIndex = fileMenu.items.findIndex(item => item.type === 'divider');
    expect(dividerIndex).toBe(1);
  });
});
