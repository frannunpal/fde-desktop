import { type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { NotSupportedPage } from '../../Shared';

export const TerminalNotSupported: FC = () => {
  const { t } = useTranslation('apps');

  return (
    <NotSupportedPage
      testId="terminal-not-supported"
      title={t('terminal.notAvailable')}
      messages={[t('terminal.notAvailableMessage'), t('terminal.dockerRequired')]}
    />
  );
};

export default TerminalNotSupported;
