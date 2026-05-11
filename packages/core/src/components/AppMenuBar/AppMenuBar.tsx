import { type FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, Select, Switch, Slider, TextInput, Tooltip, NumberInput } from '@mantine/core';
import type { AppMenuElement, MenuItem } from '../../interfaces/IAppMenuElement';
import { useFcIconElement } from '../../hooks/useDynamicIcon';
import DirtyIndicator from '../Shared/DirtyIndicator/DirtyIndicator';
import classes from './AppMenuBar.module.css';

const ICON_PROPS = { size: 16, style: { display: 'block' } };

interface FcIconProps {
  name: string;
}
const FcIcon: FC<FcIconProps> = ({ name }) => useFcIconElement(name, ICON_PROPS);

interface MenuDropdownElementProps {
  label: string;
  icon?: string;
  items: MenuItem[];
  rightSection?: React.ReactNode;
}
const MenuDropdownElement: FC<MenuDropdownElementProps> = ({
  label,
  icon,
  items,
  rightSection,
}) => {
  const [opened, setOpened] = useState(false);
  const triggerIcon = useFcIconElement(icon ?? '', ICON_PROPS);
  return (
    <Menu
      opened={opened}
      onClose={() => setOpened(false)}
      withinPortal
      keepMounted
      closeOnItemClick
      closeOnEscape
      closeOnClickOutside
      position="bottom-start"
    >
      <Menu.Target>
        <button className={classes.menuTrigger} onClick={() => setOpened(o => !o)}>
          {icon && triggerIcon}
          <span>{label}</span>
          {rightSection && <span className={classes.rightSection}>{rightSection}</span>}
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {items.map((item, idx) => {
          if (item.type === 'divider') {
            return <Menu.Divider key={idx} />;
          }
          if (item.type === 'slider') {
            return (
              <Menu.Item key={idx} closeMenuOnClick={false}>
                <div className={classes.sliderContainer}>
                  {item.label && <div className={classes.sliderLabel}>{item.label}</div>}
                  <Slider
                    min={item.min}
                    max={item.max}
                    value={item.value}
                    onChange={item.onChange}
                    size="sm"
                  />
                </div>
              </Menu.Item>
            );
          }
          return (
            <Menu.Item
              key={idx}
              disabled={item.disabled}
              onClick={item.onClick}
              leftSection={item.icon ? <FcIcon name={item.icon} /> : undefined}
            >
              {item.label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
};

interface SliderState {
  isHovered: boolean;
  isDragging: boolean;
}

interface AppMenuBarProps {
  elements: AppMenuElement[];
}

const AppMenuBar: FC<AppMenuBarProps> = ({ elements }) => {
  const { t } = useTranslation('common');
  const [sliderStates, setSliderStates] = useState<Record<number, SliderState>>({});

  const setSliderState = (idx: number, state: Partial<SliderState>) => {
    setSliderStates(prev => ({
      ...prev,
      [idx]: { ...(prev[idx] ?? { isHovered: false, isDragging: false }), ...state },
    }));
  };

  return (
    <div className={classes.root} role="menubar" aria-label={t('common:appMenu.ariaLabel')}>
      {elements.map((el, idx) => {
        switch (el.type) {
          case 'menu':
            return (
              <MenuDropdownElement
                key={idx}
                label={el.label}
                icon={el.icon}
                items={el.items}
                rightSection={el.rightSection}
              />
            );
          case 'combobox':
            return (
              <div key={idx} className={classes.element}>
                <Select
                  data={el.options}
                  value={el.value}
                  onChange={v => v && el.onChange(v)}
                  placeholder={el.label}
                  size="sm"
                  className={classes.select}
                  comboboxProps={{ withinPortal: true }}
                />
              </div>
            );
          case 'switch':
            return (
              <div key={idx} className={classes.element}>
                <Switch
                  label={el.label}
                  checked={el.checked}
                  onChange={e => el.onChange(e.currentTarget.checked)}
                  size="sm"
                />
              </div>
            );
          case 'slider': {
            const sliderState = sliderStates[idx] ?? { isHovered: false, isDragging: false };
            const isTooltipOpen = sliderState.isHovered || sliderState.isDragging;
            const labelFormat = el.labelFormat ?? ((val: number) => String(val));

            return (
              <Tooltip
                key={idx}
                label={labelFormat(el.value)}
                position="bottom"
                withArrow
                opened={isTooltipOpen}
              >
                <div
                  className={classes.element}
                  onMouseEnter={() => setSliderState(idx, { isHovered: true })}
                  onMouseLeave={() => setSliderState(idx, { isHovered: false })}
                >
                  {el.label && <span className={classes.sliderLabel}>{el.label}</span>}
                  <Slider
                    min={el.min}
                    max={el.max}
                    value={el.value}
                    onChange={val => {
                      el.onChange(val);
                      setSliderState(idx, { isDragging: true });
                    }}
                    onChangeEnd={val => {
                      el.onChange(val);
                      setSliderState(idx, { isDragging: false });
                    }}
                    size="sm"
                    className={classes.slider}
                    marks={el.marks}
                  />
                </div>
              </Tooltip>
            );
          }
          case 'text-input':
            return (
              <div key={idx} className={classes.element}>
                <TextInput
                  placeholder={el.placeholder}
                  value={el.value}
                  onChange={e => el.onChange(e.currentTarget.value)}
                  size="sm"
                  className={classes.textInput}
                />
              </div>
            );
          case 'number-input':
            return (
              <div key={idx} className={classes.element}>
                <NumberInput
                  label={el.label}
                  value={el.value}
                  onChange={v => el.onChange(typeof v === 'number' ? v : 0)}
                  min={el.min}
                  max={el.max}
                  step={el.step ?? 1}
                  placeholder={el.placeholder}
                  size="sm"
                  className={classes.numberInput}
                />
              </div>
            );
          case 'select':
            return (
              <div key={idx} className={classes.element}>
                <Select
                  label={el.label}
                  data={el.options}
                  value={el.value}
                  onChange={v => v && el.onChange(v)}
                  size="sm"
                  className={classes.select}
                  comboboxProps={{ withinPortal: true }}
                />
              </div>
            );
          case 'dirty-indicator':
            return (
              <span key={idx} className={classes.rightSection}>
                <DirtyIndicator />
              </span>
            );
        }
      })}
    </div>
  );
};

export default AppMenuBar;
