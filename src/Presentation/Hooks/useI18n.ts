import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import type { SupportedLanguage } from '@/Infrastructure/i18n';
import { useCallback } from 'react';

export function useI18n() {
  const { t, i18n } = useTranslation();
  const language = useSettingsStore(state => state.language);
  const setLanguage = useSettingsStore(state => state.setLanguage);

  const changeLanguage = useCallback(
    (lang: SupportedLanguage) => {
      i18n.changeLanguage(lang);
      setLanguage(lang);
    },
    [i18n, setLanguage],
  );

  return { t, language, changeLanguage };
}
