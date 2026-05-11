import { type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { NotSupportedPage } from '../NotSupportedPage';

export interface CustomAppNotSupportedProps {
  appId: string;
}

export const CustomAppNotSupported: FC<CustomAppNotSupportedProps> = ({ appId }) => {
  const { t } = useTranslation('common');
  return (
    <NotSupportedPage
      testId="custom-app-not-supported"
      title={t('common:customAppNotSupported.title')}
      messages={[
        `The app "${appId}" cannot be loaded because this environment does not currently allow creating your own apps.`,
        'Please refer to the "Documentation" folder to learn more about it.',
      ]}
    />
  );
};

export default CustomAppNotSupported;
