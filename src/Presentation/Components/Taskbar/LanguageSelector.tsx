import { type FC, useCallback, useState } from 'react';
import { Popover, UnstyledButton, Text, Group, Stack } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/Infrastructure/i18n';
import classes from './Taskbar.module.css';

const LANGUAGE_FLAGS: Record<SupportedLanguage, string> = {
  en: '🇬🇧',
  es: '🇪🇸',
};

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  es: 'Español',
};

const LanguageSelector: FC = () => {
  const { t, i18n } = useTranslation('settings');
  const language = useSettingsStore(state => state.language);
  const setLanguage = useSettingsStore(state => state.setLanguage);
  const [opened, setOpened] = useState(false);

  const handleSelect = useCallback(
    (lang: SupportedLanguage) => {
      setLanguage(lang);
      i18n.changeLanguage(lang);
      localStorage.setItem('fran-desktop:language', lang);
      setOpened(false);
    },
    [setLanguage, i18n],
  );

  return (
    <Popover opened={opened} onChange={setOpened} position="top-end" shadow="md" withArrow>
      <Popover.Target>
        <UnstyledButton
          className={classes.langButton}
          onClick={() => setOpened((o: boolean) => !o)}
          aria-label={t('language.selectPlaceholder')}
          aria-expanded={opened}
        >
          <span style={{ fontSize: 16 }}>{LANGUAGE_FLAGS[language]}</span>
        </UnstyledButton>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs">
          {SUPPORTED_LANGUAGES.map(lang => (
            <UnstyledButton
              key={lang}
              onClick={() => handleSelect(lang)}
              aria-label={LANGUAGE_NAMES[lang]}
              aria-pressed={lang === language}
              style={{
                padding: '8px 12px',
                borderRadius: 6,
                width: '100%',
                background:
                  lang === language ? 'var(--mantine-primary-color-light)' : 'transparent',
                cursor: 'pointer',
              }}
            >
              <Group gap="sm">
                <span style={{ fontSize: 20 }}>{LANGUAGE_FLAGS[lang]}</span>
                <Text size="sm" fw={lang === language ? 600 : 400}>
                  {LANGUAGE_NAMES[lang]}
                </Text>
              </Group>
            </UnstyledButton>
          ))}
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
};

export default LanguageSelector;
