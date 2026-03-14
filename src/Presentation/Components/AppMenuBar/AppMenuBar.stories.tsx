import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import AppMenuBar from './AppMenuBar';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';

const meta: Meta<typeof AppMenuBar> = {
  title: 'Common components/AppMenuBar',
  component: AppMenuBar,
  parameters: { layout: 'padded' },
};

export default meta;
type Story = StoryObj<typeof AppMenuBar>;

export const WithMenus: Story = {
  render: () => {
    const elements: AppMenuElement[] = [
      {
        type: 'menu',
        label: 'File',
        icon: 'FcDocument',
        items: [
          { type: 'item', label: 'New', icon: 'FcPlus', onClick: () => {} },
          { type: 'item', label: 'Open...', icon: 'FcOpenedFolder', onClick: () => {} },
          { type: 'divider' },
          { type: 'item', label: 'Save', icon: 'FcCheckmark', onClick: () => {} },
          { type: 'item', label: 'Save As...', onClick: () => {} },
        ],
      },
      {
        type: 'menu',
        label: 'Edit',
        items: [
          { type: 'item', label: 'Undo', onClick: () => {} },
          { type: 'item', label: 'Redo', onClick: () => {}, disabled: true },
          { type: 'divider' },
          { type: 'item', label: 'Cut', onClick: () => {} },
          { type: 'item', label: 'Copy', onClick: () => {} },
          { type: 'item', label: 'Paste', onClick: () => {} },
        ],
      },
    ];
    return <AppMenuBar elements={elements} />;
  },
};

export const WithCombobox: Story = {
  render: () => {
    const Wrapper = () => {
      const [value, setValue] = useState('Arial');
      const elements: AppMenuElement[] = [
        {
          type: 'combobox',
          label: 'Font',
          options: ['Arial', 'Helvetica', 'Times New Roman', 'Courier New', 'Verdana'],
          value,
          onChange: setValue,
        },
      ];
      return <AppMenuBar elements={elements} />;
    };
    return <Wrapper />;
  },
};

export const WithSwitch: Story = {
  render: () => {
    const Wrapper = () => {
      const [checked, setChecked] = useState(false);
      const elements: AppMenuElement[] = [
        { type: 'switch', label: 'Dark mode', checked, onChange: setChecked },
      ];
      return <AppMenuBar elements={elements} />;
    };
    return <Wrapper />;
  },
};

export const AllTypes: Story = {
  render: () => {
    const Wrapper = () => {
      const [font, setFont] = useState('Arial');
      const [dark, setDark] = useState(false);
      const [zoom, setZoom] = useState(100);
      const [search, setSearch] = useState('');

      const elements: AppMenuElement[] = [
        {
          type: 'menu',
          label: 'File',
          items: [
            { type: 'item', label: 'New', onClick: () => {} },
            { type: 'item', label: 'Open', onClick: () => {} },
            { type: 'divider' },
            { type: 'item', label: 'Exit', onClick: () => {} },
          ],
        },
        {
          type: 'combobox',
          label: 'Font',
          options: ['Arial', 'Helvetica', 'Courier'],
          value: font,
          onChange: setFont,
        },
        { type: 'switch', label: 'Dark', checked: dark, onChange: setDark },
        { type: 'slider', label: 'Zoom', min: 50, max: 200, value: zoom, onChange: setZoom },
        { type: 'text-input', placeholder: 'Search...', value: search, onChange: setSearch },
      ];
      return <AppMenuBar elements={elements} />;
    };
    return <Wrapper />;
  },
};
