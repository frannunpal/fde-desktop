import type { ReactNode } from 'react';

export interface MenuItemAction {
  type: 'item';
  label: string;
  icon?: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface MenuItemDivider {
  type: 'divider';
}

export interface MenuItemSlider {
  type: 'slider';
  label?: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  labelFormat?: (value: number) => string;
}

export type MenuItem = MenuItemAction | MenuItemDivider | MenuItemSlider;

export interface AppMenuDropdown {
  type: 'menu';
  label: string;
  icon?: string;
  items: MenuItem[];
  rightSection?: ReactNode;
}

export interface AppMenuCombobox {
  type: 'combobox';
  label?: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

export interface AppMenuSwitch {
  type: 'switch';
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

export interface AppMenuSlider {
  type: 'slider';
  label?: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  marks?: { value: number; label?: string }[];
  labelFormat?: (value: number) => string;
}

export interface AppMenuTextInput {
  type: 'text-input';
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}

export interface AppMenuNumberInput {
  type: 'number-input';
  label?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
}

export interface AppMenuSelect {
  type: 'select';
  label?: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

export interface AppMenuDirtyIndicator {
  type: 'dirty-indicator';
}

export type AppMenuElement =
  | AppMenuDropdown
  | AppMenuCombobox
  | AppMenuSwitch
  | AppMenuSlider
  | AppMenuTextInput
  | AppMenuNumberInput
  | AppMenuSelect
  | AppMenuDirtyIndicator;
