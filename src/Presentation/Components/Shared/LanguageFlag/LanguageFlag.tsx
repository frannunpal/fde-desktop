import { type FC, type ReactNode } from 'react';
import type { SupportedLanguage } from '@/Infrastructure/i18n';
import classes from './LanguageFlag.module.css';

interface LanguageFlagProps {
  lang: SupportedLanguage;
  size?: number;
}

const FLAGS: Record<SupportedLanguage, ReactNode> = {
  en: (
    <svg viewBox="0 0 60 40" className={classes.flag}>
      <rect fill="#012169" width="60" height="40" />
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 V40 M0,20 H60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  ),
  es: (
    <svg viewBox="0 0 60 40" className={classes.flag}>
      <rect fill="#C60B1E" width="60" height="40" />
      <rect fill="#FFC400" y="10" width="60" height="20" />
    </svg>
  ),
};

export const LanguageFlag: FC<LanguageFlagProps> = ({ lang, size = 20 }) => (
  <div
    style={{ width: size * 1.5, height: size }}
    className={classes.container}
    aria-label={lang === 'en' ? 'English' : 'Español'}
    data-testid={`flag-${lang}`}
  >
    {FLAGS[lang]}
  </div>
);

export default LanguageFlag;
