import { useTranslation } from 'react-i18next';
import { APP_ID_TO_TRANSLATION_KEY } from '@shared/Constants/appIds';

export function useAppName(appId: string | undefined): string {
  const { t } = useTranslation('apps');

  if (!appId) {
    return '';
  }

  const translationKey = APP_ID_TO_TRANSLATION_KEY[appId] ?? appId;

  return t(`names.${translationKey}`, appId);
}
