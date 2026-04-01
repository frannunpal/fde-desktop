import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@presentation/Store/settingsStore';

export function useLanguageSync() {
  const { i18n } = useTranslation();
  const language = useSettingsStore(state => state.language);

  useEffect(() => {
    if (language && i18n.language !== language) {
      i18n.changeLanguage(language);
      localStorage.setItem('fde-desktop:language', language);
    }
  }, [language, i18n]);

  useEffect(() => {
    const storedLang = localStorage.getItem('fde-desktop:language');
    if (language && !storedLang) {
      localStorage.setItem('fde-desktop:language', language);
    }
  }, [language]);
}
