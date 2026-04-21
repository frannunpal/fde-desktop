import { type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { NotSupportedPage } from '../../Shared';

export const CodeServerNotSupported: FC = () => {
  const { t } = useTranslation('apps');

  return (
    <NotSupportedPage
      testId="code-server-not-supported"
      title={t('codeServer.notAvailable')}
      messages={[t('codeServer.notAvailableMessage'), t('codeServer.dockerRequired')]}
    />
  );
};

export default CodeServerNotSupported;
