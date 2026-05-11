import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import classes from './StorybookApp.module.css';

const STORYBOOK_URL = 'https://frannunpal.github.io/storybook/';

const StorybookApp: FC<WindowContentProps> = () => {
  const { t } = useTranslation('common');
  return (
    <iframe
      src={STORYBOOK_URL}
      className={classes.frame}
      title={t('common:storybook.title')}
      aria-label={t('common:storybook.ariaLabel')}
    />
  );
};

export default StorybookApp;
