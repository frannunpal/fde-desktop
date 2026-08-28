import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enCommon from './locales/en/common.json';
import enApps from './locales/en/apps.json';
import enSettings from './locales/en/settings.json';
import enWindow from './locales/en/window.json';
import enContextMenu from './locales/en/contextMenu.json';
import enNotifications from './locales/en/notifications.json';
import enNotes from './locales/en/notes.json';
import enWelcome from './locales/en/welcome.json';
import enMenuedit from './locales/en/menuedit.json';
import enCities from './locales/en/cities.json';
import enOnboarding from './locales/en/onboarding.json';
import enHvac from './locales/en/hvac.json';

import esCommon from './locales/es/common.json';
import esApps from './locales/es/apps.json';
import esSettings from './locales/es/settings.json';
import esWindow from './locales/es/window.json';
import esContextMenu from './locales/es/contextMenu.json';
import esNotifications from './locales/es/notifications.json';
import esNotes from './locales/es/notes.json';
import esWelcome from './locales/es/welcome.json';
import esMenuedit from './locales/es/menuedit.json';
import esCities from './locales/es/cities.json';
import esOnboarding from './locales/es/onboarding.json';
import esHvac from './locales/es/hvac.json';

export const SUPPORTED_LANGUAGES = ['en', 'es'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        common: enCommon,
        apps: enApps,
        settings: enSettings,
        window: enWindow,
        contextMenu: enContextMenu,
        notifications: enNotifications,
        notes: enNotes,
        welcome: enWelcome,
        menuedit: enMenuedit,
        cities: enCities,
        onboarding: enOnboarding,
        hvac: enHvac,
      },
      es: {
        common: esCommon,
        apps: esApps,
        settings: esSettings,
        window: esWindow,
        contextMenu: esContextMenu,
        notifications: esNotifications,
        notes: esNotes,
        welcome: esWelcome,
        menuedit: esMenuedit,
        cities: esCities,
        onboarding: esOnboarding,
        hvac: esHvac,
      },
    },
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,
    ns: [
      'common',
      'apps',
      'settings',
      'window',
      'contextMenu',
      'notifications',
      'notes',
      'welcome',
      'menuedit',
      'cities',
      'onboarding',
      'hvac',
    ],
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'fde-desktop:language',
      caches: ['localStorage'],
    },
  });

export default i18n;
