import { type FC, useCallback } from 'react';
import { Stack, Text, UnstyledButton, Group } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import SettingsSection from '@presentation/Components/Shared/SettingsSection/SettingsSection';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/Infrastructure/i18n';

const LANGUAGE_FLAGS: Record<SupportedLanguage, string> = {
  en: '🇬🇧',
  es: '🇪🇸',
};

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  es: 'Español',
};

const LanguageSettings: FC = () => {
  const { t } = useTranslation('settings');
  const language = useSettingsStore(state => state.language);
  const setLanguage = useSettingsStore(state => state.setLanguage);

  const handleSelect = useCallback(
    (lang: SupportedLanguage) => {
      setLanguage(lang);
    },
    [setLanguage],
  );

  return (
    <SettingsSection title={t('language.title')} description={t('language.description')}>
      <Stack gap="xs">
        {SUPPORTED_LANGUAGES.map(lang => (
          <UnstyledButton
            key={lang}
            onClick={() => handleSelect(lang)}
            aria-label={LANGUAGE_NAMES[lang]}
            aria-pressed={lang === language}
            style={{
              padding: '12px 16px',
              borderRadius: 8,
              width: '100%',
              background: lang === language ? 'var(--mantine-primary-color-light)' : 'transparent',
              border:
                lang === language
                  ? '1px solid var(--mantine-primary-color-filled)'
                  : '1px solid transparent',
              transition: 'all 0.15s ease',
              cursor: 'pointer',
            }}
          >
            <Group gap="sm">
              <span style={{ fontSize: 24 }}>{LANGUAGE_FLAGS[lang]}</span>
              <Text fw={lang === language ? 600 : 400}>{LANGUAGE_NAMES[lang]}</Text>
            </Group>
          </UnstyledButton>
        ))}
      </Stack>
    </SettingsSection>
  );
};

export default LanguageSettings;
