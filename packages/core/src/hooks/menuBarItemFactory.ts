import type { MenuItem, AppMenuDropdown } from '../interfaces/IAppMenuElement';

type TranslateFn = (key: string) => string;

type MenuItemAction = {
  type: 'item';
  label: string;
  icon?: string;
  onClick: () => void;
  disabled?: boolean;
};

type MenuItemDivider = {
  type: 'divider';
};

type MenuItemOrDivider = MenuItemAction | MenuItemDivider;

export const createOpenMenuItem = (onClick: () => void, t: TranslateFn): MenuItemAction => ({
  type: 'item' as const,
  label: t('actions.open'),
  icon: 'FcOpenedFolder',
  onClick,
});

export const createSaveMenuItem = (
  onClick: () => void,
  t: TranslateFn,
  disabled?: boolean,
): MenuItemAction => ({
  type: 'item' as const,
  label: t('actions.save'),
  icon: 'FcInspection',
  onClick,
  disabled,
});

export const createSaveAsMenuItem = (onClick: () => void, t: TranslateFn): MenuItemAction => ({
  type: 'item' as const,
  label: t('actions.saveAs'),
  icon: 'FcDeployment',
  onClick,
});

export const createNewMenuItem = (onClick: () => void, t: TranslateFn): MenuItemAction => ({
  type: 'item' as const,
  label: t('actions.new'),
  icon: 'FcEditImage',
  onClick,
});

export const createExitMenuItem = (onClick: () => void, t: TranslateFn): MenuItemAction => ({
  type: 'item' as const,
  label: t('actions.exit'),
  icon: 'FcLeft',
  onClick,
});

export const createDivider = (): MenuItemDivider => ({
  type: 'divider' as const,
});

export const createFileMenu = (t: TranslateFn, items: MenuItemOrDivider[]): AppMenuDropdown => ({
  type: 'menu' as const,
  label: t('menu.file'),
  items: items as MenuItem[],
});

export const createEditMenu = (t: TranslateFn, items: MenuItemOrDivider[]): AppMenuDropdown => ({
  type: 'menu' as const,
  label: t('menu.edit'),
  items: items as MenuItem[],
});
